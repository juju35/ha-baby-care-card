import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { mockHass, NOW } from "../scripts/screenshots/mock.mjs";
import { load } from "./load.mjs";

const mc = load(["childrenOf", "entriesOf", "dayOf", "last24", "growthOf", "monthGain", "usual", "napOf", "ensureHistory", "ensureGrowth", "store", "STRINGS", "sceneSvg", "sceneStyle", "nightColour", "CONFIRM_MS", "UNDO_MS", "BabyCard", "BabyMiniCard", "BabyMiniCardEditor"]);
const HOUR = 3600000;
const MIN = 60000;
const plain = (x) => JSON.parse(JSON.stringify(x));
beforeEach(() => mc.store.data.clear());

const SENSORS = ["sensor.baby_last_feeding", "sensor.baby_last_sleep", "sensor.baby_last_change"];
const withHistory = async (hass) => {
  await mc.ensureHistory(hass, SENSORS, NOW);
  return hass;
};
const card = (Cls, config = {}, hass = mockHass()) => {
  const el = new Cls();
  el.now = NOW;
  el._now = () => el.now;
  el._config = { type: "custom:x", ...config };
  el._hass = hass;
  el._update = () => {};
  return el;
};
const render = (el) => {
  el._collect();
  return el._render();
};
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ");
const click = (el, action, arg = "") => {
  const node = { dataset: { action, arg } };
  el._click({ composedPath: () => [node], detail: 1 });
};
const settle = () => new Promise((r) => setTimeout(r, 0));

test("the registry is looked through again only when it changes", () => {
  const el = card(mc.BabyCard);
  const { entities } = el._hass;
  let read = 0;
  const watched = () => new Proxy(entities, { ownKeys: (t) => {
        read++;
        return Reflect.ownKeys(t);
      } });
  el._hass = { ...el._hass, entities: watched() };
  const first = el._signature();
  el._hass = { ...el._hass, states: { ...el._hass.states, "light.x": { state: "on" } } };
  assert.deepEqual(el._signature(), first);
  assert.equal(read, 1);
  const [id] = el._known.ids;
  el._hass = { ...el._hass, states: { ...el._hass.states, [id]: { state: "new" } } };
  assert.notDeepEqual(el._signature(), first);
  el._hass = { ...el._hass, entities: watched() };
  el._signature();
  assert.equal(read, 2);
});

test("the children, the youngest first, whatever the names of their entities", () => {
  const hass = mockHass({ second: true });
  assert.deepEqual(plain(mc.childrenOf(hass).map((c) => c.name)), ["Baby", "Brother"]);
  const renamed = mockHass();
  const move = (from, to) => {
    renamed.states[to] = { ...renamed.states[from], entity_id: to };
    renamed.entities[to] = { ...renamed.entities[from], entity_id: to };
    delete renamed.states[from];
    delete renamed.entities[from];
  };
  move("sensor.baby_last_feeding", "sensor.repas");
  move("sensor.baby_last_change", "sensor.couche");
  const [c] = mc.childrenOf(renamed);
  assert.deepEqual([c.feeding, c.change, c.timer], ["sensor.repas", "sensor.couche", "switch.baby_timer"]);
});

test("the entries come from the history, once each; a deleted one goes with it", async () => {
  const hass = await withHistory(mockHass());
  const id = "sensor.baby_last_feeding";
  assert.equal(mc.entriesOf(hass, "feeding", id).length, 18);
  // The last one deleted: the sensor goes back to the entry before it.
  const rows = mc.store.data.get(`h:${id}`).rows;
  hass.states[id] = { ...hass.states[id], attributes: rows.at(-2).a };
  const list = mc.entriesOf(hass, "feeding", id);
  assert.equal(list.length, 17);
  assert.equal(list.at(-1).id, rows.at(-2).a.id);
  // Without a history, the last entry alone.
  mc.store.data.clear();
  assert.equal(mc.entriesOf(hass, "feeding", id).length, 1);
});

test("the usual rhythm: the median at this time of the day, nothing under three entries", () => {
  const at = NOW;
  const night = [1, 2, 3].map((d) => [at - d * 24 * HOUR, 6 * HOUR]);
  const noon = [1, 2, 3, 4, 5].map((d) => [at - d * 24 * HOUR + 9 * HOUR, 2 * HOUR]);
  assert.equal(mc.usual([...night, ...noon], at), 6 * HOUR);
  assert.equal(mc.usual([...night.slice(1), ...noon], at), 2 * HOUR);
  assert.equal(mc.usual(night.slice(1), at), null);
});

test("the day: elapsed, next, and the last 24 hours cut to their window", async () => {
  const hass = await withHistory(mockHass());
  const day = mc.dayOf(hass, mc.childrenOf(hass)[0], NOW);
  assert.equal(Math.round(day.feeding.elapsed / MIN), 170);
  assert.equal(Math.round(day.awake.elapsed / MIN), 100);
  assert.ok(day.feeding.next > NOW);
  assert.equal(day.nap, null);
  const d = mc.last24(day, NOW);
  assert.deepEqual([d.feedings.length, d.changes.length, d.drunk], [6, 7, 900]);
  assert.ok(d.sleeps.every((s) => s.start >= NOW - 24 * HOUR && s.end <= NOW));
  const nap = mc.last24(mc.dayOf(await withHistory(mockHass({ state: "nap" })), mc.childrenOf(hass)[0], NOW), NOW);
  assert.equal(Math.round((nap.slept - d.slept) / MIN), 41);
});

test("a running timer is a nap, unless its name says something else", () => {
  const hass = mockHass({ state: "nap" });
  const [c] = mc.childrenOf(hass);
  assert.equal(Math.round((NOW - mc.napOf(hass, c).start) / MIN), 41);
  const name = (n) => {
    hass.states["switch.baby_timer"].attributes.name = n;
    return !!mc.napOf(hass, c);
  };
  assert.deepEqual([name(null), name("Sieste"), name("Feeding")], [true, true, false]);
});

test("the growth: the days when the measure changed, and the month's gain", async () => {
  const hass = mockHass();
  await mc.ensureGrowth(hass, ["sensor.baby_last_weight"], Date.parse("2026-02-08"), NOW);
  const points = mc.growthOf(hass, "sensor.baby_last_weight");
  assert.deepEqual(plain(points.map((p) => p.v)), [3.4, 3.7, 4.4, 5.1, 5.6, 6.1, 6.48, 6.8]);
  assert.equal(mc.monthGain(points).toFixed(2), "0.32");
  assert.equal(mc.monthGain(points.slice(-1)), null);
});

test("the histories are asked once for several cards, again when a sensor changes; no recorder is no error", async () => {
  const hass = mockHass();
  let asked = 0;
  const { callWS } = hass;
  hass.callWS = (m) => {
    asked++;
    return callWS(m);
  };
  await Promise.all([withHistory(hass), withHistory(hass)]);
  await withHistory(hass);
  assert.equal(asked, 1);
  hass.states[SENSORS[0]].last_updated = "2026-06-12T06:06:00+02:00";
  await withHistory(hass);
  assert.equal(asked, 2);
  mc.store.data.clear();
  hass.callWS = () => Promise.reject(new Error("unknown_command"));
  await withHistory(hass);
  assert.match(text(render(card(mc.BabyCard, {}, hass))), /2 h 50.*Learning the rhythm/);
});

test("the full card", async () => {
  const hass = await withHistory(mockHass());
  const out = text(render(card(mc.BabyCard, {}, hass)));
  assert.match(out, /Baby .*Feeding around .*4 months.*fed 2 h 50 ago.*Next around .*Bottle · 150 ml.*1 h 15.*Wet.*1 h 40.*Last one: 52 min.*900 ml.*7 diapers.*Growth 6\.8 kg · 63 cm/);
  assert.doesNotMatch(text(render(card(mc.BabyCard, { show_buttons: false, show_day: false, show_growth: false }, hass))), /Falls asleep|Last 24 hours|Growth/);
  assert.match(text(render(card(mc.BabyCard, { child: "Brother" }, mockHass({ second: true })))), /Brother.*2 years/);
  assert.match(text(render(card(mc.BabyCard, {}, { ...mockHass(), entities: {} }))), /No Baby Buddy child found/);
});

test("the same feeding again takes one tap: the form is filled in from the last one", () => {
  const calls = [];
  const el = card(mc.BabyCard, {}, mockHass({ calls }));
  render(el);
  click(el, "form", "feeding");
  assert.match(text(render(el)), /Add a feeding.*120 ml.*150 ml.*180 ml/);
  assert.equal(calls.length, 0);
  click(el, "save");
  assert.deepEqual(plain(calls), [["babybuddy", "add_feeding", { child: "sensor.baby_baby", type: "Formula", method: "Bottle", amount: 150 }]]);
});

test("a breast feeding and an earlier change: start and end in Home Assistant's own time zone", () => {
  const calls = [];
  const el = card(mc.BabyCard, {}, mockHass({ calls }));
  render(el);
  click(el, "form", "feeding");
  click(el, "set", "method:left breast");
  click(el, "set", "minutes:20");
  click(el, "set", "ago:15");
  click(el, "save");
  assert.deepEqual(plain(calls[0][2]), { child: "sensor.baby_baby", type: "Breast milk", method: "Left breast", start: "2026-06-12 05:32:00", end: "2026-06-12 05:52:00" });
  click(el, "form", "change");
  click(el, "set", "diaper:both");
  click(el, "set", "ago:30");
  click(el, "save");
  assert.deepEqual(plain(calls[1]), ["babybuddy", "add_diaper_change", { child: "sensor.baby_baby", type: "Wet and Solid", time: "2026-06-12 05:37:00" }]);
});

test("an entry is told saved once its sensor holds it, and only that one can be undone", async () => {
  const calls = [];
  const el = card(mc.BabyCard, {}, mockHass({ calls }));
  render(el);
  click(el, "form", "change");
  click(el, "save");
  await settle();
  assert.match(text(render(el)), /Diaper change Saving…/);
  el._hass = mockHass({ calls, added: true });
  assert.match(text(render(el)), /Saved in Baby Buddy Undo/);
  click(el, "undo");
  assert.deepEqual(plain(calls.at(-1)), ["babybuddy", "delete_last_entry", { entity_id: "sensor.baby_last_change" }]);
  // Someone else's entry came in meanwhile: nothing to undo any more.
  click(el, "form", "change");
  click(el, "save");
  const later = mockHass({ calls, added: true });
  later.states["sensor.baby_last_change"].attributes.id = 1000;
  el._hass = later;
  render(el);
  const other = mockHass({ calls });
  other.states["sensor.baby_last_change"].attributes.id = 1001;
  el._hass = other;
  const n = calls.length;
  assert.doesNotMatch(text(render(el)), /Undo/);
  assert.equal(calls.length, n);
});

test("an entry Baby Buddy never confirms is told, and a refusal of Home Assistant too", async () => {
  const el = card(mc.BabyCard);
  render(el);
  click(el, "form", "change");
  click(el, "save");
  el.now = NOW + mc.CONFIRM_MS;
  assert.match(text(render(el)), /did not confirm/);
  el._hass.callService = async () => {
    throw new Error("Unauthorized");
  };
  click(el, "nap");
  await settle();
  const out = text(render(el));
  assert.match(out, /Home Assistant refused: Unauthorized/);
  assert.doesNotMatch(out, /Saving/);
  // The form refused comes back as it was filled in.
  click(el, "form", "change");
  click(el, "set", "diaper:both");
  click(el, "save");
  await settle();
  assert.equal(el._form.diaper, "both");
});

test("a nap: started with a timer, ended with a sleep made from it", () => {
  const calls = [];
  const el = card(mc.BabyCard, {}, mockHass({ calls }));
  render(el);
  click(el, "nap");
  el._hass = mockHass({ calls, state: "nap" });
  assert.match(text(render(el)), /Nap in progress.*asleep since 05:26.*41 min.*Nap started Saved/);
  click(el, "undo");
  click(el, "wake");
  assert.deepEqual(plain(calls), [
    ["babybuddy", "start_timer", { child: "switch.baby_timer", name: "Sleep" }],
    ["switch", "turn_off", { entity_id: "switch.baby_timer" }],
    ["babybuddy", "add_sleep", { child: "switch.baby_timer", timer: true }],
  ]);
});

test("the mini card: three buttons; the form opens in the full card", () => {
  const el = card(mc.BabyMiniCard);
  assert.match(text(render(el)), /2 h 50 1 h 15 1 h 40/);
  click(el, "form", "feeding");
  assert.match(text(render(el)), /Add a feeding/);
  click(el, "zoom");
  assert.doesNotMatch(text(render(el)), /Add a feeding/);
});

test("names are escaped", () => {
  const hass = mockHass({ second: true });
  hass.devices.dev_brother.name_by_user = '<img src=x onerror="1">';
  hass.states["sensor.baby_last_feeding"].attributes.unit_of_measurement = "<b>ml";
  assert.doesNotMatch(render(card(mc.BabyCard, { title: "<b>x" }, hass)), /<img|<b>x|<b>ml/);
});

test("the scene: two states by day and by night, no id", () => {
  const all = ["awake", "sleep"].flatMap((s) => [mc.sceneSvg(s, false), mc.sceneSvg(s, true)]);
  assert.equal(new Set(all).size, 4);
  for (const s of all) assert.doesNotMatch(s, / id="|NaN|undefined/);
});

test("the images of the scene: well-formed, darker by night, with the gradients they use", () => {
  for (const s of ["awake", "sleep"])
    for (const night of [false, true]) {
      const images = [...mc.sceneStyle(s, night).matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((m) => decodeURIComponent(m[1]));
      assert.equal(images.length, 3);
      for (const svg of images) {
        assert.doesNotMatch(svg, /undefined|NaN|\[object/);
        const ids = new Set([...svg.matchAll(/ id='(\w+)'/g)].map((m) => m[1]));
        for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), id);
        assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length);
      }
    }
  assert.notEqual(mc.sceneStyle("awake", false), mc.sceneStyle("awake", true));
  assert.equal(mc.nightColour("#ffffff", true), "#363b4a");
});

test("every language has every text, with the same placeholders", () => {
  const en = mc.STRINGS.en;
  const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");
  const vars = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  assert.equal(Object.keys(mc.STRINGS).length, 22);
  for (const [l, table] of Object.entries(mc.STRINGS)) {
    for (const k of Object.keys(en)) assert.ok(k in table, `${l}.${k}`);
    for (const [k, v] of Object.entries(table)) assert.equal(vars(v), vars(en[k] ?? en[`${base(k)}_other`]), `${l}.${k}`);
  }
});

test("the editor offers the children, and names every field", () => {
  const ed = new mc.BabyMiniCardEditor();
  ed.appendChild = () => {};
  ed._hass = mockHass({ second: true });
  ed._config = { type: "custom:baby-care-mini-card" };
  ed._render();
  const fields = ed._form.schema.flatMap((x) => x.schema ?? [x]);
  assert.equal(fields.find((s) => s.name === "child").selector.select.options.length, 3);
  assert.ok(fields.some((s) => s.name === "zoom"));
  for (const s of fields) assert.notEqual(ed._form.computeLabel(s), s.name);
});
