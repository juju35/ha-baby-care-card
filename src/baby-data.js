// ---------------------------------------------------------------------------
// Baby Buddy's children, their last entries and their usual rhythm
// ---------------------------------------------------------------------------
import { DAY, HOUR, MINUTE, rowsOf } from "./store.js";
import { num } from "./helpers.js";

const domainOf = (id) => id.split(".")[0];
const time = (v) => {
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : null;
};

// What a sensor holds: told by the attributes Baby Buddy gives it, which a renamed entity keeps; by its entity id when it
// is unavailable and has none.
const KINDS = [
  ["feeding", (a) => "method" in a, /last_feeding/],
  ["sleep", (a) => "nap" in a, /last_sleep/],
  ["change", (a) => "wet" in a && "solid" in a, /last_change/],
  ["weight", (a) => "weight" in a, /last_weight/],
  ["height", (a) => "height" in a, /last_height/],
];
const kindOf = (id, st) => {
  if (domainOf(id) === "switch") return "timer";
  if (st?.attributes?.device_class === "babybuddy_child") return "child";
  const a = st?.attributes || {};
  return (KINDS.find(([, has]) => has(a)) || KINDS.find(([, , re]) => re.test(id)))?.[0] ?? null;
};

// Every child of Baby Buddy: { id, name, birth, feeding, sleep, change, weight, height, timer } (entity ids).
export const childrenOf = (hass) => {
  const byDevice = new Map();
  for (const e of Object.values(hass.entities || {})) {
    if (e.platform !== "babybuddy" || !e.device_id) continue;
    const kind = kindOf(e.entity_id, hass.states[e.entity_id]);
    if (!kind) continue;
    if (!byDevice.has(e.device_id)) byDevice.set(e.device_id, { id: e.device_id });
    byDevice.get(e.device_id)[kind] = e.entity_id;
  }
  return [...byDevice.values()]
    .filter((c) => c.child)
    .map((c) => {
      const st = hass.states[c.child];
      const device = hass.devices?.[c.id];
      return { ...c, name: device?.name_by_user || st?.attributes?.first_name || device?.name || c.child, birth: time(st?.attributes?.birth_date || st?.state), away: !st || st.state === "unavailable" };
    })
    .sort((a, b) => (b.birth ?? 0) - (a.birth ?? 0));
};

export const sameChild = (c, wanted) => {
  const w = String(wanted).trim().toLowerCase();
  return [c.id, c.child, c.name].some((x) => String(x).toLowerCase() === w);
};

// The entry held by a state of a sensor: { id, start, end } and what its kind adds.
const entryOf = (kind, a) => {
  if (!a || a.id === undefined) return null;
  const start = time(kind === "change" ? a.time : a.start);
  if (start === null) return null;
  const end = kind === "change" ? start : (time(a.end) ?? start);
  const base = { id: a.id, start, end };
  if (kind === "feeding") return { ...base, method: String(a.method || "").toLowerCase(), type: String(a.type || "").toLowerCase(), amount: num(a.amount) };
  if (kind === "change") return { ...base, wet: !!a.wet, solid: !!a.solid };
  return base;
};

// The entries of a kind, the oldest first, read from the successive states of its sensor. The sensor always holds the
// latest entry: when it goes back to an earlier one, those after it were deleted.
export const entriesOf = (hass, kind, id) => {
  if (!id) return [];
  const rows = (rowsOf("h:", id) || []).map((r) => r.a);
  const live = hass.states[id];
  if (live) rows.push(live.attributes);
  const list = new Map();
  for (const a of rows) {
    const e = entryOf(kind, a);
    if (!e) continue;
    for (const [k, x] of list) if (x.start > e.start) list.delete(k);
    list.set(e.id, e);
  }
  return [...list.values()].sort((a, b) => a.start - b.start);
};

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// A usual duration: the median of those that began within four hours of this time of the day, over the last days, else of
// all of them; none under three samples. `samples`: [when it began, how long].
export const usual = (samples, at) => {
  const near = samples.filter(([t]) => {
    const gap = Math.abs(t - at) % DAY;
    return Math.min(gap, DAY - gap) <= 4 * HOUR;
  });
  const list = near.length >= 3 ? near : samples;
  return list.length >= 3 ? median(list.map(([, d]) => d)) : null;
};
const gaps = (list, from, to) => list.slice(1).map((e, i) => [from(list[i]), to(e) - from(list[i])]).filter(([, d]) => d > 0);

// A running timer is a nap, unless its name says something else (a feeding, a pumping…).
export const napOf = (hass, child) => {
  const st = child.timer && hass.states[child.timer];
  if (st?.state !== "on") return null;
  const name = String(st.attributes?.name || "");
  if (name && !/sleep|nap|sieste|dodo|sommeil|schlaf|siesta|sonno|slaap|søvn|sömn|sen\b|сон|ύπνο|alvás|spán|spanie|spanec|miegs|somn/i.test(name)) return null;
  return { start: time(st.attributes?.start) ?? time(st.last_changed) };
};

// Everything the card says of a child now. Each of feeding, change and sleep: { last, elapsed, usual, next }, `next` being
// when the usual duration ends.
export const dayOf = (hass, child, now) => {
  const feedings = entriesOf(hass, "feeding", child.feeding);
  const changes = entriesOf(hass, "change", child.change);
  const sleeps = entriesOf(hass, "sleep", child.sleep);
  const nap = napOf(hass, child);
  const since = (last, from, samples) => {
    if (!last) return { last: null, elapsed: null, usual: null, next: null };
    const u = usual(samples, from);
    return { last, elapsed: Math.max(0, now - from), usual: u, next: u === null ? null : from + u };
  };
  const lastSleep = sleeps.at(-1) || null;
  return {
    nap: nap && since(nap, nap.start, sleeps.map((s) => [s.start, s.end - s.start])),
    feeding: since(feedings.at(-1), feedings.at(-1)?.start, gaps(feedings, (e) => e.start, (e) => e.start)),
    change: since(changes.at(-1), changes.at(-1)?.start, gaps(changes, (e) => e.start, (e) => e.start)),
    awake: since(lastSleep, lastSleep?.end, gaps(sleeps, (e) => e.end, (e) => e.start)),
    feedings,
    changes,
    sleeps,
  };
};

// The last 24 hours: the sleeps (the running nap included) cut to the window, the feedings, the changes, and the totals.
export const last24 = (day, now) => {
  const from = now - DAY;
  const all = day.nap ? [...day.sleeps, { start: day.nap.last.start, end: now }] : day.sleeps;
  const sleeps = all.filter((s) => s.end > from && s.start < now).map((s) => ({ start: Math.max(s.start, from), end: Math.min(s.end, now) }));
  const feedings = day.feedings.filter((f) => f.start > from && f.start <= now);
  const changes = day.changes.filter((c) => c.start > from && c.start <= now);
  return {
    from,
    sleeps,
    feedings,
    changes,
    slept: sleeps.reduce((s, x) => s + x.end - x.start, 0),
    drunk: feedings.reduce((s, f) => s + (f.amount ?? 0), 0),
  };
};

// The successive measures of the weight or the height: the days when the value changed, today's last.
export const growthOf = (hass, id) => {
  const points = [];
  for (const r of rowsOf("g:", id) || []) {
    const v = num(r.max);
    const t = typeof r.start === "number" ? r.start : time(r.start);
    if (v !== null && t !== null && points.at(-1)?.v !== v) points.push({ t, v });
  }
  const st = hass.states[id];
  const v = num(st?.state);
  if (v !== null && points.at(-1)?.v !== v) points.push({ t: time(st.attributes?.date) ?? time(st.last_changed) ?? 0, v });
  return points;
};

// How much was gained over the month before the last measure (null without a measure three weeks older or more).
export const monthGain = (points) => {
  const last = points.at(-1);
  const before = last && points.filter((p) => last.t - p.t >= 21 * DAY).at(-1);
  return before && last.t - before.t <= 45 * DAY ? last.v - before.v : null;
};

export const minutes = (n) => n * MINUTE;
