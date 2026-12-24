// ---------------------------------------------------------------------------
// The header's scene: a nursery, the baby on its rug or asleep in its basket between a giraffe and the changing
// table, under a mobile; the window shows the day or the moon
// ---------------------------------------------------------------------------
import { BASKET, BLANKET, CLOUD, GRADIENTS, GROUND_TILE, MOBILE, OBJECTS, WALL_TILE } from "./scene-art.js";

// Drawn by day in a 520 × 90 box, whose right half holds the scene and whose 10 px ground is at its bottom. What never
// moves (scene-art.js) ships as images set in the style sheet: the wall and the ground repeat over any width, the
// objects are anchored to the right edge. What moves or tells the state is drawn over them in a light inline SVG, without
// ids: several cards share a page safely. Every animation lasts a divisor of 6 s, so that a 6 s recording loops.
export const SCENE_W = 520;

// A colour by night: the wall (`back`) and the skies go deep blue, the objects are only dimmed, their whites a bit more.
export const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back = false) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);

// The text and line settings every drawing shares.
const PEN = 'stroke-linecap="round" stroke-linejoin="round" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle"';
const image = (width, height, body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g ${PEN}>${body}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}")`;
};
const tile = ({ width, back, front }, height, night) => `${image(width, height, tone(back, night, true) + tone(front, night))} right 0 top 0 / ${width}px ${height}px repeat-x`;

const sheets = new Map();
// The style rules of the images, set apart from the header: they are long and change only with the state and the night.
export const sceneStyle = (state, night) => {
  const key = `${state} ${night}`;
  if (!sheets.has(key)) {
    const objects = `<defs>${GRADIENTS}</defs>${OBJECTS.map((part) => part[state] ?? part).join("")}`;
    sheets.set(
      key,
      `  .banner { background: ${tile(WALL_TILE, 80, night)}; }
  .scene-art { background: ${image(SCENE_W, 80, tone(objects, night))} 0 0 / ${SCENE_W}px 80px no-repeat; }
  .strip { background: ${tile(GROUND_TILE, 10, night)}; }`,
    );
  }
  return sheets.get(key);
};

const STARS = [[278, 11], [285, 16], [276, 24], [298, 28], [306, 30], [288, 26]].map(([x, y], i) => `<circle class="star s${i % 2}" cx="${x}" cy="${y}" r=".6" fill="#ffffff"/>`).join("");
const MOON = '<circle cx="302" cy="16" r="4.4" fill="#f1ecd2"/><circle cx="300.5" cy="15" r="1.1" fill="#cfc8a6"/><circle cx="303.5" cy="17.5" r="1.3" fill="#cfc8a6"/>';
// The night light beside the wipes.
const NIGHT_LIGHT = '<path class="glow" d="M496 45Q495 38 500 36.5T504 45Z" fill="#ffd98a"/>';

// `state`: "sleep" or "awake".
export const sceneSvg = (state, night) => {
  const violet = night ? "#dcb0f5" : "#8e44ad";
  const zzz = [[408, 40, 8, "z"], [415, 33, 10.5, "z"], [423.5, 25, 13, "Z"]].map(([x, y, size, z]) => `<text x="${x}" y="${y}" font-size="${size}">${z}</text>`).join("");
  const asleep = `${tone(`<g class="breath">${BLANKET}</g>${BASKET}`, night)}<g class="zzz" fill="${violet}">${zzz}</g>`;
  const body = `${night ? STARS + MOON : `<g class="cloud">${CLOUD}</g>`}<g class="mobile">${tone(MOBILE, night)}</g>${state === "sleep" ? asleep : ""}${night ? NIGHT_LIGHT : ""}`;
  return `<svg class="scene" viewBox="0 0 ${SCENE_W} 80" aria-hidden="true" focusable="false"><g ${PEN}>${body}</g></svg>`;
};
