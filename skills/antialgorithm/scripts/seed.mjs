#!/usr/bin/env node
// Draws a starting seed when the request is thin: the starting point comes from chance,
// not from the taste of the model. The values stay in English (raw material for the model);
// the text produced stays in the user's language.
//   node seed.mjs visual|text|idea [--only axis] [--keep "axis=value"]... [--no-log]
// Node port of scripts/seed.py (antialgorithm, MIT, mankidev).
import { randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { add, load } from './history.mjs';

const choice = (items) => items[randomInt(items.length)];
let RECENT = {};

export function loadRecent(seeds = 12) {
  RECENT = {};
  const valid = load('seed').map((e) => e.seed).filter((s) => s && typeof s === 'object');
  for (const seed of valid.slice(-seeds).reverse()) {
    for (const [axis, value] of Object.entries(seed)) {
      if (typeof value !== 'string') continue;
      RECENT[axis] ??= [];
      if (!RECENT[axis].includes(value)) RECENT[axis].push(value);
    }
  }
}

export function pick(axis, items) {
  const avoid = new Set((RECENT[axis] ?? []).slice(0, Math.floor(items.length / 2)));
  const fresh = items.filter((i) => !avoid.has(i));
  return choice(fresh.length ? fresh : items);
}

export const METHOD_FAMILIES = {
  'hand and print': [
    'woodcut', 'screen print', 'rubber stamp', 'spray stencil', 'cut paper collage', 'photocopy zine', 'gouache',
    'ink brush', 'ballpoint sketch', 'marker on cardboard', 'embroidery', 'hand painted shop sign',
    "children's crayon drawing", 'spray paint graffiti', 'chalk on pavement',
  ],
  'screen and machine': [
    'LED dot matrix', 'old CRT screen', 'thermal receipt printer', 'brutalist web page', 'early 3D video game',
    'phone screenshot', 'spreadsheet chart', 'vector icon set', 'glitched video frame', 'airport departure board',
    'arcade cabinet art', 'e-ink display', 'low poly render', 'CAD wireframe', 'pixel font on a car dashboard',
  ],
  'camera and science': [
    'flash film photo', 'long exposure photo', 'infrared photo', 'x-ray image', 'thermal camera image',
    'satellite image', 'microscope image', 'security camera still', 'night vision footage', 'macro photo',
    'drone photo from straight above', 'sonar scan', 'weather radar map', 'motion blur photo', 'underwater photo',
  ],
  'material and light': [
    'neon tubes', 'stained glass', 'mosaic tiles', 'glazed ceramic', 'glossy 3D render', 'chrome and glass render',
    'holographic foil', 'clay model photo', 'inflatable plastic', 'folded paper', 'string and pins',
    'carved wood relief', 'light painting', 'shadow puppets', 'frosted acrylic with backlight',
  ],
};

export const VISUAL = {
  color: [
    'one ink only', 'black and white with one accent', 'two colors that clash', "colors taken from the subject's material",
    'full color with one hue in charge', 'very pale and high key', 'very dark and low key', 'fluorescent',
    'only earth colors', 'metallic', 'colors of a place at a set hour', 'gray with one warm spot', 'cold colors only',
    'warm colors only', 'the colors of a machine screen', 'colors of food',
  ],
  layout: [
    'subject huge and cropped by the edges', 'subject tiny in a large empty field', 'seen from straight above',
    'seen from far below', 'one detail very close', 'one thing repeated many times', 'split into two halves',
    'the text is the image', 'strong diagonal', 'low and off center', 'deep layers from front to back',
    'a crowd of small parts', 'a single line across the frame', 'framed by something in front',
    'upside down or turned', 'one big shape and nothing else',
  ],
  type: [
    'hand lettered', 'cut out letters', 'stencil letters', 'tall condensed', 'very wide', 'old style serif',
    'typewriter', 'flowing script', 'stacked words', 'type on a curve', 'only small type', 'one giant word',
    'letters built from the subject', 'mixed found letters', 'no type at all if allowed', 'type set vertically',
  ],
};

export const TEXT = {
  voice: [
    'a witness in first person', 'instructions in second person', 'a plain list', 'a short letter', 'overheard dialogue',
    'one long sentence', 'short fragments', 'question and answer', 'a note left for someone', 'a review by someone tired',
    'a child explaining it', 'someone who disagrees', 'a voice from the future looking back', 'a rumor passed on',
  ],
  entry: [
    'a sound', 'a smell', 'a single object', 'a mistake', 'a rule', 'a place', 'the ending', 'a body feeling',
    'a thing that is missing', 'a complaint', 'a habit', 'a misunderstanding', 'a gesture', 'a question nobody answers',
  ],
  register: ['plain', 'formal', 'dry', 'warm', 'blunt', 'playful', 'terse', 'careful', 'nervous', 'proud'],
};

export const IDEA = {
  verb: [
    'trade', 'hide', 'build', 'repair', 'sort', 'follow', 'trap', 'grow', 'deliver', 'swap', 'borrow', 'steal', 'listen',
    'stack', 'balance', 'burn', 'wash', 'guess', 'herd', 'queue', 'bargain', 'cook', 'dig', 'signal', 'wait', 'measure',
    'lose', 'rescue', 'copy', 'share',
  ],
  constraint: [
    'only one try', 'it gets worse when you wait', 'you cannot see it directly', 'someone else controls half of it',
    'all of it is borrowed and must go back', 'it only works in one place', 'two rules that fight',
    'the tool wears out with use', 'the crowd decides', 'you are too small for it', 'nobody speaks the same language',
    'the reward is also the cost', 'it must be done in silence', 'it happens to many at once',
  ],
  scale: [
    'one person', 'a family', 'a street', 'a whole town', 'a crowd of strangers', 'a machine', 'an animal',
    'a single room', 'two rivals', 'a team that does not get along',
  ],
  pressure: [
    'a deadline', 'a rival', 'a debt', 'weather', 'a rule that changes', 'noise', 'hunger', 'a promise', 'a rumor',
    'running out of space', 'a guest who will not leave', 'fatigue',
  ],
};

export const ANCHOR = [
  'ladder', 'bicycle', 'glove', 'mirror', 'bread', 'magnet', 'compass', 'hinge', 'fog', 'bee', 'copper', 'thread', 'lamp',
  'drum', 'sponge', 'scissors', 'ice', 'cactus', 'radio', 'bridge', 'key', 'feather', 'brick', 'orange', 'train', 'coin',
  'bone', 'cloud', 'button', 'mushroom', 'wire', 'fan', 'tooth', 'bell', 'window', 'kite', 'ash', 'honey', 'nail', 'moth',
  'paint', 'tent', 'elevator', 'umbrella', 'cassette', 'dice', 'spoon', 'candle', 'lock', 'stairs', 'battery',
  'garden hose', 'skateboard', 'laundry', 'traffic cone', 'ticket', 'alarm clock', 'snail', 'cable', 'balloon', 'ring',
  'knot', 'crane', 'pump', 'mask', 'barcode', 'tire', 'zip', 'comb', 'fork', 'parachute', 'chair', 'puddle', 'smoke',
  'chili', 'rice', 'sand', 'escalator', 'satellite dish', 'lemon', 'goat', 'camel', 'bamboo', 'lantern', 'scooter',
  'vending machine', 'pigeon', 'ceiling fan', 'water tank', 'mango', 'plastic chair', 'antenna', 'glass bottle',
  'sunflower', 'cardboard box', 'headphones', 'rug', 'tea glass', 'bus',
];

export const SETTING = [
  'a rooftop', 'a parking lot after closing', 'a highway service station', 'a night bus', 'a housing block courtyard',
  "a shopping mall basement", 'the industrial edge of town', 'a stadium after the match', 'a train station',
  'a border crossing', 'a student dorm', 'a market in the rain', 'a neighborhood still being built', 'an airport at night',
  'a car wash', 'a laundromat', 'a wedding', 'a server room', 'a hospital corridor', 'a school gym',
  'a gas station far from town', 'a food court', 'a construction crane cab', 'a bus depot', 'a hotel kitchen',
  'a police station waiting room', 'a hair salon', 'a local radio station', 'a cemetery on a holiday', 'a car repair shop',
  'a back yard', 'a supermarket at closing time', 'an apartment stairwell', 'a power plant', 'a funeral',
  'a playground at dusk', 'a public pool', 'a post office', 'a phone repair stall', 'the open land outside town',
  'the highest place nearby', 'the water nearest the town',
];

export const REGION = [
  'Georgia (the country)', 'northern Chile', 'Kerala', 'Hokkaido', 'the Scottish Highlands', 'Anatolia', 'Sicily', 'Ghana',
  'Mongolia', 'Quebec', 'Java', 'the Faroe Islands', 'Oaxaca', 'Morocco', 'Finnish Lapland', 'the Philippines',
  'Patagonia', 'Kenya', 'Vietnam', 'Iceland', 'Bavaria', 'Poland', 'Sri Lanka', 'the Andes of Peru', 'Portugal', 'Nigeria',
  'Korea', "Brazil's northeast", 'Ukraine', 'Ethiopia', 'Wales', 'Nepal', 'Senegal', 'Sardinia', 'Kazakhstan',
  'the Basque Country', 'Tasmania', 'Cuba', 'Bangladesh', 'the American Midwest', 'Iran', 'Croatia', 'Colombia', 'Taiwan',
  'Egypt', 'Norway', 'Bolivia', 'Uzbekistan',
];

export const NO_ANCHOR = [
  'no single object, build it from a pattern of the place', 'no single object, only type',
  'no single object, a crowd of people', 'no single object, numbers or data from the subject',
  'no single object, a field of light or color', 'no single object, the surface of the place up close',
];

const OWN_COLORS = "the method's own colors";
const FIXED_COLOR = new Set([
  'x-ray image', 'thermal camera image', 'night vision footage', 'infrared photo', 'sonar scan', 'weather radar map',
  'e-ink display', 'thermal receipt printer', 'photocopy zine', 'LED dot matrix', 'airport departure board',
  'security camera still',
]);
const CLASH = [
  [{ layout: 'the text is the image' }, { type: 'no type at all if allowed' }],
  [{ layout: 'the text is the image' }, { type: 'only small type' }],
  [{ anchor: 'no single object, only type' }, { type: 'no type at all if allowed' }],
  [{ type: 'one giant word' }, { layout: 'subject tiny in a large empty field' }],
];

const familyOf = (m) => Object.entries(METHOD_FAMILIES).find(([, items]) => items.includes(m))?.[0] ?? null;
const matches = (seed, cond) => Object.entries(cond).every(([k, v]) => seed[k] === v);

function method() {
  const family = choice(Object.keys(METHOD_FAMILIES));
  return pick('method', METHOD_FAMILIES[family]);
}

export function clashes(seed) {
  if (CLASH.some(([a, b]) => matches(seed, a) && matches(seed, b))) return true;
  const m = seed.method;
  if (m === undefined) return false;
  if (FIXED_COLOR.has(m)) return seed.color !== OWN_COLORS;
  if (seed.color === OWN_COLORS) return true;
  return seed.color === 'the colors of a machine screen' && familyOf(m) !== 'screen and machine';
}

const pools = (kind) => (kind === 'visual' ? { method: null, ...VISUAL } : kind === 'text' ? { ...TEXT } : { ...IDEA });
const rolledAxes = (only, keep) => (only === 'method' && !('color' in keep) ? ['method', 'color'] : [only]);

function rollOnce(kind, keep, only) {
  let out = {};
  for (const [name, items] of Object.entries(pools(kind))) out[name] = items === null ? method() : pick(name, items);
  if (kind === 'visual') {
    out.verb = pick('verb', IDEA.verb);
    out.scale = pick('scale', IDEA.scale);
  }
  out.setting = pick('setting', SETTING);
  out.region = pick('region', REGION);
  out.anchor = kind === 'visual' && Math.random() < 0.5 ? pick('anchor', NO_ANCHOR) : pick('anchor', ANCHOR);
  Object.assign(out, keep);
  if (only) {
    const axes = rolledAxes(only, keep);
    out = Object.fromEntries(Object.entries(out).filter(([k]) => k in keep || axes.includes(k)));
  }
  if (FIXED_COLOR.has(out.method) && 'color' in out && !('color' in keep)) out.color = OWN_COLORS;
  return out;
}

function knownValues(axis) {
  const values = { ...VISUAL, ...TEXT, ...IDEA, setting: SETTING, region: REGION, anchor: [...ANCHOR, ...NO_ANCHOR] };
  values.method = Object.values(METHOD_FAMILIES).flat();
  values.color = [...VISUAL.color, OWN_COLORS];
  return values[axis] ?? [];
}

export const canonical = (axis, value) => knownValues(axis).find((k) => k.toLowerCase() === value.toLowerCase()) ?? value;
export const axesOf = (kind) => Object.keys(rollOnce(kind, {}));

export function roll(kind, keep = {}, only = null) {
  for (let i = 0; i < 200; i++) {
    const seed = rollOnce(kind, keep, only);
    if (!clashes(seed)) return seed;
  }
  throw new Error('the kept axes contradict each other; keep fewer');
}

export async function main(argv) {
  const args = [...argv];
  const take = (name) => {
    const out = [];
    for (let i = args.indexOf(name); i !== -1; i = args.indexOf(name)) out.push(...args.splice(i, 2).slice(1));
    return out;
  };
  const only = take('--only')[0];
  const keepArgs = take('--keep');
  const noLog = args.includes('--no-log');
  const kind = args.find((a) => !a.startsWith('--')) ?? 'visual';
  if (!['visual', 'text', 'idea'].includes(kind)) {
    console.error('expected type: visual, text or idea');
    return 2;
  }
  loadRecent();
  const keep = {};
  for (const item of keepArgs) {
    const at = item.indexOf('=');
    if (at === -1 || !item.slice(at + 1).trim()) {
      console.error(`--keep needs axis=value, got "${item}"`);
      return 2;
    }
    const k = item.slice(0, at).trim();
    keep[k] = canonical(k, item.slice(at + 1).trim());
  }
  const axes = axesOf(kind);
  for (const name of [...Object.keys(keep), ...(only ? [only] : [])]) {
    if (!axes.includes(name)) {
      console.error(`no axis "${name}" for ${kind}; axes: ${axes.join(', ')}`);
      return 2;
    }
  }
  if (only) delete keep[only];
  let seed;
  try {
    seed = roll(kind, keep, only);
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  if (only) seed = Object.fromEntries(rolledAxes(only, keep).map((k) => [k, seed[k]]));
  for (const [k, v] of Object.entries(seed)) console.log(`${k}: ${v}`);
  if (!noLog) {
    try {
      await add({ type: 'seed', kind, seed });
    } catch (e) {
      console.error(`cannot record the seed: ${e.message}`);
    }
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await main(process.argv.slice(2)));
