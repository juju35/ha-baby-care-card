// Every capture of screenshots/: the stills (stills.mjs) and the GIFs (animations.mjs), each with its dark twin. The
// screenshots test reads it to flag a file of screenshots/ that no script produces any more.
// A light shot and its dark twin, both in English.
const pair = (file, extra = {}) => [
  { file, theme: "light", ...extra },
  { file: `${file}-dark`, theme: "dark", ...extra },
];

export const FULL = 480;
export const MINI = 400;
export const SHOTS = [
  // The full card, the baby awake.
  ...pair("card", { tag: "baby-care-card", config: {} }),
  // A nap running, a change just added.
  ...pair("card-nap", { tag: "baby-care-card", config: {}, hass: { state: "nap" }, clicks: ['[data-arg="change"]', '[data-action="save"]'], after: { added: true } }),
  // The feeding form, filled in from the last one.
  ...pair("card-feeding", { tag: "baby-care-card", config: {}, clicks: ['[data-arg="feeding"]'] }),
  // The growth, unfolded.
  ...pair("card-growth", { tag: "baby-care-card", config: {}, clicks: ['[data-arg="growth"]'] }),
  // Without the illustration.
  ...pair("card-classic", { tag: "baby-care-card", config: { illustration: false } }),
  // The mini card: awake, a nap running, and unfolded by its detail button.
  ...pair("mini-card", { tag: "baby-care-mini-card", config: {}, width: MINI }),
  ...pair("mini-card-nap", { tag: "baby-care-mini-card", config: {}, hass: { state: "nap" }, width: MINI }),
  ...pair("mini-card-zoom", { tag: "baby-care-mini-card", config: {}, clicks: ['[data-action="zoom"]'] }),
];

export const GIFS = [
  // The baby awake: the mobile turns, a cloud goes by.
  { name: "banner", tag: "baby-care-card", width: 480, banner: true, config: {} },
  // Asleep in its basket.
  { name: "banner-nap", tag: "baby-care-card", width: 480, banner: true, config: {}, hass: { state: "nap" } },
];
