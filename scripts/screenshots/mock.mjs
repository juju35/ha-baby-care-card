// Mock Baby Buddy for the screenshots and the tests: a fictional baby, on a fixed clock (NOW), with three days of entries
// read back from the history of the integration's sensors, and its growth from the statistics.
export const NOW = Date.parse("2026-06-12T06:07:00+02:00");
const MIN = 60000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const iso = (hoursAgo) => new Date(NOW - hoursAgo * HOUR).toISOString();
const BIRTH = "2026-02-08";

// Hours before NOW: the last day, repeated over the days before with a few minutes of difference.
const SLEEPS = [[22.6, 21.4], [19.4, 18.2], [16.2, 14.9], [12.7, 9.6], [9.2, 4.6], [2.53, 1.67]];
const FEEDINGS = [[21.7, 180], [18, 150], [14.2, 150], [10.5, 120], [6.6, 150], [2.83, 150]];
const CHANGES = [[22, "w"], [18.3, "ws"], [14.5, "w"], [11.2, "w"], [8, "ws"], [4.4, "w"], [1.25, "w"]];
const days = (list) => [2, 1, 0].flatMap((d) => list.map((e, i) => ({ e, i, ago: d * 24, id: (2 - d) * 100 + i + 1, shift: d ? (((i * 7 + d * 5) % 5) - 2) / 12 : 0 })));

const WEIGHTS = [[0, 3.4], [12, 3.7], [30, 4.4], [48, 5.1], [62, 5.6], [78, 6.1], [94, 6.48], [118, 6.8]];
const HEIGHTS = [[0, 50], [30, 54], [62, 58], [94, 61], [118, 63]];

// `state`: "awake" or "nap" (a timer running). `added`: a change entered a moment ago. `second`: a brother.
export const mockHass = ({ dark = false, state = "awake", added = false, second = false, calls = [] } = {}) => {
  const states = {};
  const entities = {};
  const devices = {};
  const rows = {};
  const child = (key, first, birth) => {
    const device = `dev_${key}`;
    devices[device] = { id: device, name: `${first} Doe`, name_by_user: null, config_entries: ["baby"] };
    const add = (entity_id, st, attributes) => {
      states[entity_id] = { entity_id, state: String(st), attributes: { friendly_name: `${first} ${entity_id}`, ...attributes }, last_changed: iso(1), last_updated: attributes.end || attributes.time || iso(1) };
      entities[entity_id] = { entity_id, device_id: device, platform: "babybuddy", labels: [] };
    };
    add(`sensor.${key}_baby`, birth, { device_class: "babybuddy_child", id: 1, first_name: first, last_name: "Doe", birth_date: birth, slug: `${key}-doe`, picture: null });
    const list = (entity_id, entries, value, unit) => {
      rows[entity_id] = entries.map((a) => ({ s: String(value(a)), a, lu: Date.parse(a.end || a.time) / 1000 }));
      const last = entries.at(-1);
      add(entity_id, value(last), { ...last, ...(unit ? { unit_of_measurement: unit } : {}) });
    };
    list(`sensor.${key}_last_feeding`, days(FEEDINGS).map(({ e, id, ago, shift }) => ({ id, child: 1, start: iso(e[0] + ago + shift), end: iso(e[0] + ago + shift - 0.25), duration: "00:15:00", type: "formula", method: "bottle", amount: e[1] })), (a) => a.amount, "ml");
    list(`sensor.${key}_last_sleep`, days(SLEEPS).map(({ e, id, ago, shift }) => ({ id, child: 1, start: iso(e[0] + ago + shift), end: iso(e[1] + ago + shift), duration: "", nap: e[0] - e[1] < 2 })), (a) => Math.round((Date.parse(a.end) - Date.parse(a.start)) / MIN), "min");
    const changes = days(CHANGES).map(({ e, id, ago, shift }) => ({ id, child: 1, time: iso(e[0] + ago + shift), wet: e[1].includes("w"), solid: e[1].includes("s"), color: "" }));
    if (added) changes.push({ id: 999, child: 1, time: iso(0), wet: true, solid: false, color: "" });
    list(`sensor.${key}_last_change`, changes, (a) => a.time);
    add(`sensor.${key}_last_weight`, 6.8, { id: 8, weight: 6.8, date: "2026-06-06", unit_of_measurement: "kg" });
    add(`sensor.${key}_last_height`, 63, { id: 5, height: 63, date: "2026-06-06", unit_of_measurement: "cm" });
    const nap = state === "nap";
    add(`switch.${key}_timer`, nap ? "on" : "off", nap ? { id: 41, name: "Sleep", start: iso(41 / 60) } : {});
  };
  child("baby", "Baby", BIRTH);
  if (second) child("brother", "Brother", "2024-03-02");
  const stats = (list) => Array.from({ length: 125 }, (_, d) => ({ start: Date.parse(BIRTH) + d * DAY, max: list.filter(([at]) => at <= d).at(-1)[1] }));
  return {
    language: "en",
    locale: { language: "en", number_format: "language", time_format: "24" },
    themes: { darkMode: dark },
    user: { is_admin: true, name: "Admin" },
    config: { components: ["babybuddy"], time_zone: "Europe/Paris" },
    states,
    entities,
    devices,
    calls,
    callService: async (...args) => {
      calls.push(args);
    },
    callWS: async (msg) => {
      if (msg.type === "history/history_during_period") return Object.fromEntries(msg.entity_ids.map((id) => [id, rows[id] || []]));
      if (msg.type === "recorder/statistics_during_period") return Object.fromEntries(msg.statistic_ids.map((id) => [id, stats(id.includes("weight") ? WEIGHTS : HEIGHTS)]));
      throw { code: "unknown_command", message: `${msg.type} unknown` };
    },
  };
};
