// ---------------------------------------------------------------------------
// The mini card: the header and three buttons, each one the time since; its detail button unfolds the full card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { BabyCard } from "./full-card.js";
import { esc, svgIcon } from "./helpers.js";

export class BabyMiniCard extends BabyCard {
  static get mini() {
    return true;
  }

  static getConfigElement() {
    return document.createElement("baby-care-mini-card-editor");
  }

  _miniLine() {
    const { feeding, change, awake, nap } = this._day;
    const c = this._kid;
    const show = this._config.show_buttons !== false;
    const item = (level, icon, text, label, action, arg = "") =>
      show && action
        ? `<button class="btn primary s-${level}" data-action="${action}" data-arg="${arg}" title="${esc(label)}" aria-label="${esc(`${text}, ${label}`)}">${svgIcon(icon)}<span>${esc(text)}</span></button>`
        : `<span class="btn plain s-${level}">${svgIcon(icon)}<span>${esc(text)}</span></span>`;
    const value = (x) => (x.elapsed === null ? "—" : this._duration(x.elapsed));
    const note = this._error ? this._errorNote() : this._added ? this._addedTile() : "";
    return `<div class="one three">${item("warn", ICONS.bottle, value(feeding), this._t("title_feeding"), c.child && "form", "feeding")}${item("info", ICONS.diaper, value(change), this._t("title_change"), c.child && "form", "change")}${
      nap ? item("sleep", ICONS.stop, this._duration(nap.elapsed), this._t("woke_up"), c.timer && "wake") : item("sleep", ICONS.sleep, value(awake), this._t("falls_asleep"), c.timer && "nap")
    }</div>${note ? `<div class="one after">${note}</div>` : ""}`;
  }
}
