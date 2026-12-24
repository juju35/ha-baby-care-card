// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { VERSION } from "./core.js";
import { BabyCard } from "./full-card.js";
import { BabyMiniCard } from "./mini-card.js";
import { BabyCardEditor, BabyMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("baby-care-card", BabyCard);
define("baby-care-mini-card", BabyMiniCard);
define("baby-care-card-editor", BabyCardEditor);
define("baby-care-mini-card-editor", BabyMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "baby-care-card",
    name: "Baby Care Card",
    description: "The time since the last feeding, change and sleep beside the usual rhythm, one tap to add an entry, the last 24 hours and the growth, from Baby Buddy.",
  },
  {
    type: "baby-care-mini-card",
    name: "Baby Care Mini Card",
    description: "The time since the last feeding, change and sleep, with a detail button to the full card.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type))
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-baby-care-card" });
}

console.info(
  `%c BABY-CARE-CARD %c v${VERSION} `,
  "color: white; background: #8e44ad; font-weight: 700;",
  "color: #8e44ad; background: white; font-weight: 700;",
);
