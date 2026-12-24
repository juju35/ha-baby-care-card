// ---------------------------------------------------------------------------
// The full card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { IllustratedCard } from "./base-card.js";
import { childrenOf, dayOf, growthOf, last24, minutes, monthGain, sameChild } from "./baby-data.js";
import { esc, num, svgIcon } from "./helpers.js";
import { DAY, ensureGrowth, ensureHistory, HOUR, store } from "./store.js";

// Baby Buddy's own words, as its actions want them.
export const METHODS = { bottle: "Bottle", "left breast": "Left breast", "right breast": "Right breast", "both breasts": "Both breasts", "parent fed": "Parent fed", "self fed": "Self fed" };
export const TYPES = { "breast milk": "Breast milk", formula: "Formula", "fortified breast milk": "Fortified breast milk", "solid food": "Solid food" };
export const DIAPERS = { wet: "Wet", dirty: "Solid", both: "Wet and Solid" };
// The choices of the feeding form: [key of its text, method].
const FEEDINGS = [["bottle", "bottle"], ["left_breast", "left breast"], ["right_breast", "right breast"], ["solid", "parent fed"]];
const BREAST = [5, 10, 15, 20];
const AGO = [0, 15, 30, 60];
// Baby Buddy's integration may take a while to read the new entry back.
export const CONFIRM_MS = 45000;
// How long an entry can be undone from the card.
export const UNDO_MS = 5 * 60000;

export class BabyCard extends IllustratedCard {
  constructor() {
    super();
    // The form open in the card ({ kind, … }), and what the card added last ({ kind, state, … }).
    this._form = null;
    this._added = null;
    this._child = null;
    // The entities of Baby Buddy, looked for again only when the registry changes.
    this._known = null;
  }

  static getConfigElement() {
    return document.createElement("baby-care-card-editor");
  }

  getCardSize() {
    return this._isFolded() ? 3 : 9;
  }

  _title() {
    return this._kid?.name || this._t("baby");
  }

  // What the render depends on: language, theme, the registries, the states of Baby Buddy's entities, the minute.
  _signature() {
    const h = this._hass;
    if (this._known?.entities !== h.entities) {
      const mine = Object.values(h.entities || {}).filter((e) => e.platform === "babybuddy");
      this._known = { entities: h.entities, ids: mine.map((e) => e.entity_id) };
    }
    const states = this._known.ids.map((id) => h.states?.[id]);
    return [h.language, h.locale, h.themes?.darkMode, h.devices, h.entities, store.rev, Math.floor(this._now() / 60000), ...states];
  }

  _collect() {
    const h = this._hass;
    const now = this._now();
    const all = childrenOf(h);
    const wanted = this._config.child;
    this._kids = wanted ? all.filter((c) => sameChild(c, wanted)) : all;
    this._kid = this._kids.find((c) => c.id === this._child) || this._kids[0] || null;
    this._day = this._kid ? dayOf(h, this._kid, now) : null;
    this._confirm(now);
  }

  _loadData() {
    const c = this._kid;
    if (!c || !this._hass || !this._onScreen()) return;
    const now = this._now();
    ensureHistory(this._hass, [c.feeding, c.sleep, c.change].filter(Boolean), now);
    if (this._open === "growth" && c.birth) ensureGrowth(this._hass, [c.weight, c.height].filter(Boolean), c.birth, now);
  }

  _emptyText() {
    if (!this._kid) return this._t("no_child");
    return this._kid.away ? this._t("away") : null;
  }

  // "41 min", "2 h 50", "3 d".
  _duration(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 60) return this._t("dur_min", { n: this._num(m) });
    const h = Math.floor(m / 60);
    if (h < 48) return `${this._t("dur_h", { n: this._num(h) })}${m % 60 && h < 24 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
    return this._t("dur_d", { n: this._num(Math.floor(h / 24)) });
  }

  // "6 weeks", "4 months", "2 years".
  _age() {
    const { birth } = this._kid;
    if (!birth) return "";
    const days = (this._now() - birth) / DAY;
    const [n, unit] = days < 14 ? [days, "day"] : days < 60 ? [days / 7, "week"] : days < 730 ? [days / 30.44, "month"] : [days / 365.25, "year"];
    return days < 0 ? "" : this._num(Math.floor(n), { style: "unit", unit, unitDisplay: "long" });
  }

  // The unit of an amount or a measure: the one set in the integration's options, else the card's.
  _unit(kind) {
    const id = this._kid[kind];
    return this._hass.states[id]?.attributes?.unit_of_measurement || this._config[`${kind}_unit`] || "";
  }

  _amount(v) {
    return [this._num(v, { maximumFractionDigits: 1 }), this._unit("feeding")].filter(Boolean).join(" ");
  }

  _level() {
    return this._day.nap ? "sleep" : this._day.feeding.next !== null ? "warn" : "ok";
  }

  _pillText() {
    const d = this._day;
    if (d.nap) return this._t("nap_running");
    const { next, usual } = d.feeding;
    if (next === null) return this._t("awake");
    return next > this._now() ? this._t("feeding_around", { t: this._hour(next) }) : `${this._t("added_feeding")} · ${this._t("usually", { d: this._duration(usual) })}`;
  }

  _statsText() {
    const d = this._day;
    const what = d.nap ? this._t("asleep_since", { t: this._hour(d.nap.last.start) }) : d.feeding.last ? this._t("fed_ago", { d: this._duration(d.feeding.elapsed) }) : "";
    return [this._age(), what].filter(Boolean);
  }

  _scene() {
    return this._day.nap ? "sleep" : "awake";
  }

  // Several children: their names, the one shown underlined.
  _tabs() {
    if (this._kids.length < 2) return "";
    return `<div class="tabs" role="tablist">${this._kids
      .map((c) => `<button class="tab" role="tab" data-action="child" data-arg="${esc(c.id)}" aria-selected="${c.id === this._kid.id}">${esc(c.name)}</button>`)
      .join("")}</div>`;
  }

  _ring(level, icon, value, label, share, line, sub, button, hot = false) {
    const length = 2 * Math.PI * 56;
    const arc = share === null ? "" : `<circle class="arc" cx="64" cy="64" r="56" stroke-dasharray="${(length * Math.min(1, share)).toFixed(1)} ${length.toFixed(1)}"/>`;
    return `<div class="tile ring s-${level}${hot ? " hot" : ""}">
      <div class="dial"><svg viewBox="0 0 128 128" aria-hidden="true"><circle class="track" cx="64" cy="64" r="56"/>${arc}</svg>
        <div class="in">${svgIcon(icon)}<span class="big">${esc(value)}</span><span class="sm">${esc(label)}</span></div></div>
      <div class="under"><span class="nm">${esc(line)}</span><span class="sm">${esc(sub)}</span></div>${button}</div>`;
  }

  _feedingText(f) {
    if (f.type === "solid food") return this._t("solid");
    const how = { bottle: "bottle", "left breast": "left_breast", "right breast": "right_breast", "both breasts": "both_breasts" }[f.method];
    const amount = f.amount ? this._amount(f.amount) : how !== "bottle" && f.end > f.start ? this._duration(f.end - f.start) : "";
    return [how ? this._t(how) : "", amount].filter(Boolean).join(" · ");
  }

  _changeText(c) {
    return c.wet || c.solid ? this._t(c.wet && c.solid ? "wet_dirty" : c.wet ? "wet" : "dirty") : "";
  }

  _rings() {
    const { feeding, change, awake, nap } = this._day;
    const c = this._kid;
    const share = (x) => (x.usual ? x.elapsed / x.usual : null);
    // What comes next, while it is ahead; past it, the usual duration alone.
    const next = (x, key) => (x.next === null ? this._t("learning") : x.next > this._now() ? this._t(key, { t: this._hour(x.next) }) : this._t("usually", { d: this._duration(x.usual) }));
    const value = (x) => (x.elapsed === null ? "—" : this._duration(x.elapsed));
    const add = (key, action, arg, icon, attr) => (this._config.show_buttons === false || !attr ? "" : this._button(action, this._t(key), { icon, primary: true, attr: `data-action="${action}" data-arg="${arg}" title="${esc(this._t(key))}" aria-label="${esc(this._t(key))}"` }));
    const third = nap
      ? this._ring("sleep", ICONS.timer, this._duration(nap.elapsed), this._t("of_nap"), share(nap), next(nap, "wake_around"), this._t("asleep_since", { t: this._hour(nap.last.start) }), add("woke_up", "wake", "", ICONS.stop, c.timer), true)
      : this._ring("sleep", ICONS.sleep, value(awake), this._t("awake_label"), share(awake), next(awake, "nap_around"), awake.last ? this._t("last_nap", { d: this._duration(awake.last.end - awake.last.start) }) : "", add("falls_asleep", "nap", "", ICONS.sleep, c.timer));
    return `<div class="g3">
      ${this._ring("warn", ICONS.bottle, value(feeding), this._t("since_feeding"), share(feeding), next(feeding, "next_around"), feeding.last ? this._feedingText(feeding.last) : "", add("add_feeding", "form", "feeding", ICONS.plus, c.child))}
      ${this._ring("info", ICONS.diaper, value(change), this._t("since_change"), share(change), change.usual ? this._t("usually", { d: this._duration(change.usual) }) : this._t("learning"), change.last ? this._changeText(change.last) : "", add("add_diaper", "form", "change", ICONS.plus, c.child))}
      ${third}
    </div>`;
  }

  // The last 24 hours: the sleep as a ribbon, a bar per feeding as tall as its amount, a dot per change.
  _ribbon() {
    if (this._config.show_day === false) return "";
    const now = this._now();
    const d = last24(this._day, now);
    if (!d.sleeps.length && !d.feedings.length && !d.changes.length) return "";
    const x = (t) => (((t - d.from) / DAY) * 100).toFixed(2);
    const most = Math.max(1, ...d.feedings.map((f) => f.amount ?? 0));
    // The round hours under it: noon, 6 pm, midnight, 6 am, in Home Assistant's time zone.
    const marks = [];
    for (let t = Math.ceil(d.from / HOUR) * HOUR; t < now; t += HOUR) {
      const h = Number(this._date(t, { hour: "numeric" }).replace(/\D/g, "")) % 12;
      const at = Number(x(t));
      if (h % 6 === 0 && at > 17 && at < 83) marks.push([at, this._date(t, { hour: "numeric" })]);
    }
    const sums = [
      d.sleeps.length ? ["sleep", this._duration(d.slept)] : null,
      d.feedings.length ? ["warn", d.drunk ? this._amount(d.drunk) : this._p("feedings", d.feedings.length)] : null,
      d.changes.length ? ["info", this._p("diapers", d.changes.length)] : null,
    ].filter(Boolean);
    return `<div class="tile day"><div class="dayhd"><span class="nm">${esc(this._t("last_24h"))}</span><span class="sums">${sums.map(([k, txt]) => `<span class="sm s-${k}"><i></i>${esc(txt)}</span>`).join("")}</span></div>
      <div class="rib" role="img" aria-label="${esc(`${this._t("last_24h")}: ${sums.map(([, txt]) => txt).join(", ")}`)}">
        ${marks.map(([at]) => `<i class="mk" style="left:${at}%"></i>`).join("")}
        <div class="sl">${d.sleeps.map((s) => `<i style="left:${x(s.start)}%;width:${(((s.end - s.start) / DAY) * 100).toFixed(2)}%"></i>`).join("")}</div>
        <div class="fd">${d.feedings.map((f) => `<i style="left:${x(f.start)}%;height:${f.amount ? Math.round(8 + (22 * f.amount) / most) : 14}px">${f.amount ? `<em>${esc(this._num(f.amount, { maximumFractionDigits: 1 }))}</em>` : ""}</i>`).join("")}</div>
        <div class="ch">${d.changes.map((c) => `<i style="left:${x(c.start)}%"></i>`).join("")}</div>
      </div>
      <div class="axis"><span>${esc(this._hour(d.from))}</span>${marks.map(([at, txt]) => `<span class="at" style="left:${at}%">${esc(txt)}</span>`).join("")}<span>${esc(this._t("now"))}</span></div></div>`;
  }

  _measure(kind, v) {
    return [this._num(v, { maximumFractionDigits: 2 }), this._unit(kind)].filter(Boolean).join(" ");
  }

  _growthCurve(kind, level) {
    const id = this._kid[kind];
    const points = id ? growthOf(this._hass, id) : [];
    if (!points.length) return "";
    const gain = monthGain(points);
    const lo = Math.min(...points.map((p) => p.v));
    const hi = Math.max(...points.map((p) => p.v));
    const t0 = this._kid.birth ?? points[0].t;
    const t1 = Math.max(points.at(-1).t, t0 + 1);
    const x = (t) => Math.max(0, ((t - t0) / (t1 - t0)) * 200);
    const y = (v) => (hi === lo ? 31 : 62 - ((v - lo) / (hi - lo)) * 56);
    const line = points.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
    const svg =
      points.length < 2
        ? ""
        : `<svg viewBox="0 0 200 66" preserveAspectRatio="none" aria-hidden="true"><polygon points="${x(points[0].t).toFixed(1)},66 ${line} 200,66"/><polyline points="${line}"/></svg><div class="axis"><span>${esc(this._t("birth"))}</span><span>${esc(this._date(points.at(-1).t, { day: "numeric", month: "short" }))}</span></div>`;
    return `<div class="tile gr s-${level}"><span class="sm">${esc(this._t(kind))}</span><div class="grv"><span class="big">${esc(this._measure(kind, points.at(-1).v))}</span>${
      gain !== null ? `<span class="sm">${esc(this._t("in_month", { d: `${gain > 0 ? "+" : ""}${this._measure(kind, gain)}` }))}</span>` : ""
    }</div>${svg}</div>`;
  }

  _growth() {
    const c = this._kid;
    if (this._config.show_growth === false || (!c.weight && !c.height)) return "";
    const now = (kind) => {
      const v = num(this._hass.states[c[kind]]?.state);
      return v === null ? "" : this._measure(kind, v);
    };
    const summary = [now("weight"), now("height")].filter(Boolean).join(" · ");
    if (!summary) return "";
    return this._fold("growth", this._t("growth"), summary, `<div class="g2">${this._growthCurve("weight", "ok")}${this._growthCurve("height", "info")}</div>`);
  }

  // ── Forms ──

  _choices(name, options, value) {
    return `<div class="choices" role="group">${options.map(([v, text]) => `<button class="btn pick${v === value ? " on" : ""}" data-action="set" data-arg="${name}:${esc(v)}" aria-pressed="${v === value}">${esc(text)}</button>`).join("")}</div>`;
  }

  _formTile() {
    const f = this._form;
    if (!f) return "";
    const feeding = f.kind === "feeding";
    const at = this._now() - minutes(f.ago);
    const agos = AGO.map((m) => [m, m ? `−${this._duration(minutes(m))}` : this._t("now")]);
    const unit = this._unit("feeding");
    let fields = "";
    if (!feeding) fields = this._choices("diaper", [["wet", this._t("wet")], ["dirty", this._t("dirty")], ["both", this._t("wet_dirty")]], f.diaper);
    else {
      fields = this._choices("method", FEEDINGS.map(([key, m]) => [m, this._t(key)]), f.method);
      if (f.method === "bottle") {
        fields += this._choices("amount", [...f.amounts.map((a) => [a, this._amount(a)]), ["other", this._t("other")]], f.other ? "other" : f.amount);
        if (f.other) fields += `<label class="row other"><input type="number" inputmode="decimal" min="0" step="any" data-field="amount" value="${esc(f.amount ?? "")}" aria-label="${esc(this._t("other"))}"><span class="sm">${esc(unit)}</span></label>`;
      } else if (f.method !== "parent fed") fields += this._choices("minutes", BREAST.map((m) => [m, this._duration(minutes(m))]), f.minutes);
    }
    const level = feeding ? "warn" : "info";
    return `<div class="tile hot form s-${level}" data-key="form"><div class="row"><span class="ci">${svgIcon(feeding ? ICONS.bottle : ICONS.diaper)}</span>
        <span class="col"><span class="nm">${esc(this._t(feeding ? "title_feeding" : "title_change"))}</span><span class="sm">${esc(this._hour(at))}</span></span>
        <button class="close" data-action="cancel" title="${esc(this._t("cancel"))}" aria-label="${esc(this._t("cancel"))}">${svgIcon(ICONS.close)}</button></div>
      ${fields}${this._choices("ago", agos, f.ago)}
      <div class="row s-ok">${this._button("save", this._t("save"), { icon: ICONS.check, primary: true, cls: "large" })}${feeding && this._day.feeding.last ? `<span class="sm">${esc(this._t("prefilled"))}</span>` : ""}</div></div>`;
  }

  // The form opens filled in from the last entry, so that the same again takes one tap.
  _openForm(kind) {
    const last = this._day.feeding.last;
    if (kind !== "feeding") {
      this._form = { kind, diaper: "wet", ago: 0 };
      return;
    }
    const step = /oz/i.test(this._unit("feeding")) ? 1 : 30;
    const bottle = this._day.feedings.filter((f) => f.amount && f.type !== "solid food").at(-1);
    const amount = bottle?.amount ?? step * 4;
    const method = !last ? "bottle" : last.type === "solid food" ? "parent fed" : last.method in METHODS && FEEDINGS.some(([, m]) => m === last.method) ? last.method : "bottle";
    const spent = last ? Math.round((last.end - last.start) / 60000) : 0;
    this._form = { kind, method, type: last?.type || "", amount, amounts: [amount - step, amount, amount + step].filter((a) => a > 0), minutes: BREAST.reduce((a, b) => (Math.abs(b - spent) < Math.abs(a - spent) ? b : a)), ago: 0 };
  }

  _set(name, raw) {
    const f = this._form;
    const value = ["amount", "minutes", "ago"].includes(name) && raw !== "other" ? Number(raw) : raw;
    if (raw === "other") f.other = true;
    else {
      f[name] = value;
      if (name === "amount") f.other = false;
    }
  }

  _input(ev) {
    if (ev.target.dataset?.field === "amount" && this._form) this._form.amount = num(ev.target.value);
  }

  // ── Adding an entry, then checking that Baby Buddy has it ──

  // Local time without a zone: the integration reads it in Home Assistant's own time zone.
  _local(ms) {
    const p = {};
    const tz = this._hass.config?.time_zone;
    for (const { type, value } of new Intl.DateTimeFormat("en-US", {
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", ...(tz ? { timeZone: tz } : {}),
    }).formatToParts(new Date(ms)))
      p[type] = value;
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
  }

  _save() {
    const f = this._form;
    const c = this._kid;
    const end = this._now() - minutes(f.ago);
    this._form = null;
    if (f.kind === "change") {
      this._add("change", "add_diaper_change", { child: c.child, type: DIAPERS[f.diaper], ...(f.ago ? { time: this._local(end) } : {}) }, f);
    } else {
      const solid = f.method === "parent fed";
      const breast = !solid && f.method !== "bottle";
      const type = solid ? "Solid food" : breast ? "Breast milk" : TYPES[f.type] && f.type !== "solid food" ? TYPES[f.type] : (TYPES[this._config.feeding_type] ?? "Formula");
      const spent = breast ? minutes(f.minutes) : 0;
      this._add("feeding", "add_feeding", {
        child: c.child,
        type,
        method: METHODS[f.method],
        ...(f.ago || spent ? { start: this._local(end - spent), end: this._local(end) } : {}),
        ...(f.method === "bottle" && f.amount ? { amount: f.amount } : {}),
      }, f);
    }
  }

  // Baby Buddy's integration tells an error in its log only: the card waits for the new entry to come back in the sensor.
  async _add(kind, action, data, form = null) {
    const c = this._kid;
    const before = kind === "nap" ? null : (this._hass.states[c[kind]]?.attributes?.id ?? null);
    const added = { kind, child: c.id, entity: kind === "nap" ? c.timer : c[kind], before, at: this._now(), state: "saving" };
    this._added = added;
    this._redraw();
    const ok = await this._call("babybuddy", action, data);
    if (!ok && this._added === added) this._added = null;
    // Refused by Home Assistant: the form comes back as it was filled in.
    if (!ok && form && !this._form && this._kid?.id === c.id) this._form = form;
    setTimeout(() => this._added === added && this._hass && this._update(), CONFIRM_MS + 100);
    setTimeout(() => this._added === added && this._hass && this._update(), UNDO_MS + 100);
    this._redraw();
  }

  _confirm(now) {
    const a = this._added;
    if (!a) return;
    // The first entry of its kind creates its sensor.
    a.entity ??= this._kids.find((c) => c.id === a.child)?.[a.kind] ?? null;
    const st = a.entity && this._hass.states[a.entity];
    if (a.state !== "saved") {
      const id = st?.attributes?.id;
      if (a.kind === "nap" ? st?.state === "on" : id !== undefined && id !== a.before) Object.assign(a, { state: "saved", id });
      else if (now - a.at >= CONFIRM_MS) a.state = "lost";
    } else if (a.kind === "nap" ? st?.state !== "on" : st?.attributes?.id !== a.id) this._added = null;
    if (now - a.at >= UNDO_MS) this._added = null;
  }

  _addedTile() {
    const a = this._added;
    if (!a || a.child !== this._kid.id) return "";
    const level = a.state === "lost" ? "alert" : "ok";
    const icon = { feeding: ICONS.bottle, change: ICONS.diaper, sleep: ICONS.sleep, nap: ICONS.timer }[a.kind];
    return `<div class="tile added s-${level}" data-key="added" role="status"><div class="row"><span class="ci">${svgIcon(a.state === "saved" ? ICONS.check : icon)}</span>
      <span class="col"><span class="nm">${esc(this._t(`added_${a.kind}`))}</span><span class="sm">${esc(this._t(a.state))}</span></span>
      ${a.state === "saved" ? this._button("undo", this._t("undo"), { icon: ICONS.undo }) : a.state === "lost" ? this._button("forget", this._t("close")) : ""}</div></div>`;
  }

  // Undoes what the card added, and only that: the sensor still holds the very entry the card has seen come in.
  _undo() {
    const a = this._added;
    const st = this._hass.states[a.entity];
    this._added = null;
    if (a.kind === "nap") this._call("switch", "turn_off", { entity_id: a.entity });
    else if (st?.attributes?.id === a.id) this._call("babybuddy", "delete_last_entry", { entity_id: a.entity });
    this._redraw();
  }

  _action(name, arg) {
    const c = this._kid;
    if (name === "child") {
      this._child = arg;
      this._form = null;
    } else if (name === "form") {
      this._openForm(arg);
      if (this._isFolded()) this._zoomed = true;
    } else if (name === "cancel") this._form = null;
    else if (name === "set") this._set(arg.slice(0, arg.indexOf(":")), arg.slice(arg.indexOf(":") + 1));
    else if (name === "save") this._save();
    else if (name === "nap") this._add("nap", "start_timer", { child: c.timer, name: "Sleep" });
    else if (name === "wake") this._add("sleep", "add_sleep", { child: c.timer, timer: true });
    else if (name === "undo") this._undo();
    else if (name === "forget") this._added = null;
    this._redraw();
  }

  _setZoom(zoomed) {
    if (!zoomed) this._form = null;
    super._setZoom(zoomed);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._form = null;
  }

  _body() {
    return `${this._tabs()}${this._form ? this._formTile() : this._rings()}${this._addedTile()}${this._form ? "" : this._ribbon()}${this._growth()}`;
  }
}
