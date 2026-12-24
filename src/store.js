// ---------------------------------------------------------------------------
// What the cards of a page share: the entries read from the histories, and the growth
// ---------------------------------------------------------------------------

export const MINUTE = 60000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
// The usual rhythm is learnt over three days. A history is asked again after five minutes, or when its sensor changes.
export const HISTORY_DAYS = 3;
export const HISTORY_TTL = 5 * MINUTE;
export const GROWTH_TTL = 6 * HOUR;

export const store = {
  cards: new Set(),
  rev: 0,
  // entity id → { at, key, rows, pending }
  data: new Map(),
};

export const storeChanged = () => {
  store.rev++;
  for (const card of store.cards) card._dataChanged();
};

// Asks for what is missing or too old among `wanted` ([entity id, what the answer depends on]) in one request.
const ensure = async (prefix, wanted, now, ttl, ask) => {
  const missing = wanted.filter(([id, key]) => {
    const d = store.data.get(prefix + id);
    return !d || (!d.pending && (d.key !== key || now - d.at >= ttl));
  });
  if (!missing.length) return;
  for (const [id, key] of missing) store.data.set(prefix + id, { at: now, key, rows: store.data.get(prefix + id)?.rows ?? null, pending: true });
  let answer = null;
  try {
    answer = await ask(missing.map(([id]) => id));
  } catch (_e) {
    // No recorder, or an entity left out of it: the card goes on with the last entries only.
  }
  for (const [id, key] of missing) store.data.set(prefix + id, { at: now, key, rows: answer?.[id] ?? store.data.get(prefix + id)?.rows ?? null, pending: false });
  storeChanged();
};

export const rowsOf = (prefix, id) => store.data.get(prefix + id)?.rows || null;

// The states of the entries' sensors, with their attributes: each one is an entry of Baby Buddy.
export const ensureHistory = (hass, ids, now) =>
  ensure("h:", ids.map((id) => [id, hass.states[id]?.last_updated]), now, HISTORY_TTL, (entity_ids) =>
    hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(now - HISTORY_DAYS * DAY).toISOString(),
      entity_ids,
      minimal_response: false,
      no_attributes: false,
      significant_changes_only: false,
    }),
  );

// The weight and the height since the birth, from the long-term statistics (kept when the history is purged).
export const ensureGrowth = (hass, ids, birth, now) =>
  ensure("g:", ids.map((id) => [id, hass.states[id]?.state]), now, GROWTH_TTL, (statistic_ids) =>
    hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(birth).toISOString(), statistic_ids, period: "day", types: ["max"] }),
  );
