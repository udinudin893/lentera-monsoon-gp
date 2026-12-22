// Lentera Monsoon GP — shared tuning, racers and items.
// Original theme: a lantern-lit archipelago night market after monsoon rain,
// where food-stall crews race karts between the stalls at closing time.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SEG_LEN = 200;          // world units per track segment
export const ROAD_W = 2150;          // half-width of the road in world units
export const CAM_H = 1180;           // camera height above the road
export const CAM_DEPTH = 0.86;       // focal depth for projection
export const DRAW_DIST = 150;        // segments drawn ahead
export const FOG_DENSITY = 4.6;
export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEG_LEN * 62;      // ~12400 units/s
export const BOOST_SPEED = SEG_LEN * 80;
export const OFFROAD_LIMIT = SEG_LEN * 17;
export const ACCEL = MAX_SPEED / 3.4;
export const BRAKE = -MAX_SPEED / 1.15;
export const DECEL = -MAX_SPEED / 6;
export const CENTRIFUGAL = 0.31;

export const RACERS = [
  { name: 'YOU',   crew: 'Sate Smoke Co.',   body: '#ffcf3f', trim: '#ff4d6d', helmet: '#fff3d6', skill: 1.0 },
  { name: 'SARI',  crew: 'Kopi Senja',       body: '#ff4d6d', trim: '#ffe45e', helmet: '#2b1055', skill: 0.985 },
  { name: 'BIMO',  crew: 'Bakso Rocket',     body: '#00c2ff', trim: '#ffffff', helmet: '#062a4d', skill: 0.972 },
  { name: 'DEWI',  crew: 'Melati Motors',    body: '#b388ff', trim: '#00ffd0', helmet: '#ffffff', skill: 0.961 },
  { name: 'RAKA',  crew: 'Sambal Works',     body: '#ff7a1a', trim: '#231942', helmet: '#ffe45e', skill: 0.949 },
  { name: 'INTAN', crew: 'Perahu Paddock',   body: '#00e5a0', trim: '#ff4d6d', helmet: '#063d2e', skill: 0.938 },
  { name: 'JOKO',  crew: 'Gerobak GP',       body: '#4d7cff', trim: '#ffcf3f', helmet: '#ffffff', skill: 0.926 },
  { name: 'MAYA',  crew: 'Batik Bandits',    body: '#ff3df2', trim: '#00c2ff', helmet: '#2b1055', skill: 0.914 },
];

export const ITEMS = {
  boost:  { label: 'MONSOON BOOST', short: 'BOOST',  color: '#00e5ff', glyph: '»' },
  shield: { label: 'LANTERN SHIELD', short: 'SHIELD', color: '#ffe45e', glyph: '◉' },
  slick:  { label: 'CHILI-OIL SLICK', short: 'SLICK', color: '#ff4d3d', glyph: '●' },
  surge:  { label: 'TIDE SURGE', short: 'SURGE', color: '#b388ff', glyph: '★' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

export const KEYS_HELP = [
  ['W / ↑', 'accelerate'], ['S / ↓', 'brake'], ['A D / ← →', 'steer'],
  ['SHIFT', 'drift (release for mini-turbo)'], ['SPACE / E', 'use item'],
  ['P / ESC', 'pause'], ['M', 'mute'], ['Mouse', 'click buttons · hold & move to steer'],
];
