// The run's constants: the logical field, the ferry timetable, the campaign targets, and the
// numbers the walk-away loss is built from. Nothing here touches the DOM, so the same rules
// run in the browser and in the headless playtest.

export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;

// The one strip along the top, and the scene's floor lines. Every other module positions
// against these, so the pier keeps its proportions at any window size.
export const STRIP = { height: 58 };
export const SCENE = {
  skyTop: 58,
  seaTop: 236,
  deckTop: 392,
  stallTop: 500,
  stallBottom: 652,
  queueFeet: 716,
  barTop: 724,
  slotLeft: 18,
  slotWidth: 141,
  slotPitch: 150,
};

// Where the till chip sits in the strip: money leaving a counter arcs to this point.
export const HUD = { tillX: 262, tillY: 31 };

export const CAMPAIGN = {
  days: 60,
  licenceDay: 30,
  licenceGoal: 5000,
  seasonGoal: 20000,
};

// The canonical save: day 9, $3,214 in the till, reputation 50 (the neutral mark the crowd
// size is measured against). Every screenshot is staged from this state.
export const SAVE = { day: 9, cash: 3214, reputation: 50 };

export const DAY = {
  waves: 4,
  windowSeconds: 10,
  rushSeconds: 26,
  dockSeconds: 2.4,
  clearingSeconds: 7,
  ferryFee: 45,
  rent: 80,
};

// A pier with reputation 50 draws 19 + day + 2 per wave visitors: day 9 gives
// 28 + 30 + 32 + 34 = 124 heads. Reputation shifts that by one head per four points.
export const CROWD = {
  base: 19,
  perDay: 1,
  perWave: 2,
  reputationDivisor: 4,
  patience: 16,
  patienceSpread: 3,
  walkAwayExtra: 2,
  walkBasket: 8,
  queueRows: 3,
  maxVisible: 46,
};

// Serving: a head takes the stall's own faffing time plus a fixed browse-and-pay, cut by the
// tier, by each vendor behind the counter, and by the rush chain.
export const SERVING = { browse: 2.2, tierSpeed: [1, 1.25, 1.5, 1.85] };

// The rush chain is the pier's compounding lever: three clean waves in a row serve at triple
// speed, and one walk-away drops it back to single. Loss under the clean line keeps the chain.
export const RUSH = { speed: [1, 1, 2, 3], cleanLoss: 24, maxChain: 3 };

export const STOCK = { unitCost: 1, baseCap: 60, capPerTier: 20, restockUnits: 40, runnerUnits: 18 };

export const REPUTATION = { neutral: 50, min: 0, max: 100 };

// The critic ferry: a scheduled, double-size wave that scores the pier on what it actually
// ate, waited and paid, then moves reputation for the following days.
export const CRITIC = { days: [11, 23, 37, 51], crowdBonus: 0.6, scoreFloor: 0, scoreCeiling: 100 };
