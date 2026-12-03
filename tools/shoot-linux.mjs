// Screenshot pass (Linux): serve game/, open each staged scene in Playwright's Chromium,
// and pull the canvas bitmap out as JPEG. Nothing here draws — the game draws, and we keep
// what the canvas already has. Adapted from tools/shoot.mjs (Windows Chrome) for this VM.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const PORT = 8813;
const DEBUG = 9333;
const SHOTS = [
  ['cover', '1-market.jpg'],
  ['title', '2-title.jpg'],
  ['plot', '3-plot.jpg'],
  ['ledger', '4-ledger.jpg'],
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };

const server = createServer(async (request, response) => {
  const url = decodeURIComponent(request.url.split('?')[0]);
  const path = join(ROOT, url.endsWith('/') ? `${url}index.html` : url);
  try {
    const body = await readFile(path);
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('no');
  }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const profile = await mkdtemp(join(tmpdir(), 'ferry-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${DEBUG}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-gpu',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests',
  '--force-device-scale-factor=1',
  '--window-size=1300,900',
  'about:blank',
], { stdio: 'ignore' });

async function json(path, method = 'GET') {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG}${path}`, { method });
      if (response.ok) return await response.json();
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`chrome never answered ${path}`);
}

await json('/json/version');
const target = await json('/json/new?about:blank', 'PUT');

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener('open', resolve));

let next = 0;
const waiting = new Map();
const problems = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    problems.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
  } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    problems.push(message.params.entry.text);
  }
});

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = (next += 1);
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });

const evaluate = async (expression, awaitPromise = false) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, allowUnsafeEvalBlockedByCSP: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed');
  return result.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

for (const [shot, file] of SHOTS) {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/game/?shot=${shot}` });
  await new Promise((resolve) => setTimeout(resolve, 400));
  const ready = await evaluate(
    `new Promise((resolve) => { const start = Date.now(); const tick = () => { if (document.body.dataset.ready) return resolve('ready'); if (Date.now() - start > 8000) return resolve(document.body.innerHTML.slice(0, 400)); setTimeout(tick, 60); }; tick(); })`,
    true,
  );
  if (ready !== 'ready') throw new Error(`${shot}: canvas never painted — ${ready}`);
  // the kit caps each shot at 256 KiB, so trade a little quality rather than fail the gate
  let bytes;
  for (const quality of [0.92, 0.9, 0.87, 0.84]) {
    const data = await evaluate(`document.getElementById('pier').toDataURL('image/jpeg', ${quality})`);
    bytes = Buffer.from(String(data).split(',')[1], 'base64');
    if (bytes.length <= 256 * 1024) break;
  }
  await writeFile(join(ROOT, 'screenshots', file), bytes);
  console.log(`${file}  ${(bytes.length / 1024).toFixed(1)} KiB`);
}

if (problems.length > 0) {
  console.log(`\n${problems.length} console problem(s):`);
  for (const problem of problems) console.log(' -', problem);
}

socket.close();
chrome.kill();
server.close();
