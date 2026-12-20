// The profile registry's PURE half: the registry key, the namespacing rule and
// the sanitiser that decides who is active. Split out of profiles.js on
// 2026-12-20 (roadmap 250/120, ADR 0178) for one reason: the upgrade chain
// (user-schema.js) has to know who is active on a device to move the shopping
// list into that person's profile, and that module may import nothing that
// reads storage when it loads (its rule, held by tests/user-schema.test.js).
// profiles.js builds the registry SINGLETON at module scope, which reads
// storage, so the chain cannot import it. This file imports nothing.
//
// profiles.js re-exports every name here, so callers keep importing them from
// profiles.js and there is still exactly one implementation of "who is active".
// A second copy inside the upgrade step would be the scar this repo keeps
// paying for: one question, two answers, only one ever updated.

export const PROFILES_KEY = "faves.profiles.v1";

// The first profile's id is deterministic ("default") so two tabs migrating at
// once converge on the same key instead of minting two rival profiles.
export const DEFAULT_ID = "default";
const DEFAULT_NAME = "Me";
const MAX_NAME = 24;

/** Namespaced storage key for `baseKey` under profile `id`. The `faves.`
 *  prefix is stripped so the result reads `faves.p.<id>.favourites.v1`, not a
 *  doubled `faves.p.<id>.faves.favourites.v1`. */
export function scopeKey(id, baseKey) {
  const base = baseKey.startsWith("faves.") ? baseKey.slice("faves.".length) : baseKey;
  return `faves.p.${id}.${base}`;
}

/** First name → trimmed, whitespace-collapsed, length-capped. Empty ⇒ "" (the
 *  caller rejects it). Never anything but a display name — no personal data. */
export function sanitiseName(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}

export function defaultRegistry() {
  return { v: 1, activeId: DEFAULT_ID, profiles: [{ id: DEFAULT_ID, name: DEFAULT_NAME }] };
}

/** Coerce any stored/incoming blob into a valid registry: ≥1 well-formed
 *  profile, unique ids, and an activeId that actually points at one. A
 *  hand-edited or corrupt value can never leave the app profile-less. */
export function sanitiseRegistry(obj) {
  const profiles = [];
  const seen = new Set();
  if (obj && Array.isArray(obj.profiles)) {
    for (const p of obj.profiles) {
      const id = typeof p?.id === "string" ? p.id : "";
      const name = sanitiseName(p?.name);
      if (id && name && !seen.has(id)) {
        seen.add(id);
        profiles.push({ id, name });
      }
    }
  }
  if (!profiles.length) return defaultRegistry();
  const activeId = profiles.some((p) => p.id === obj?.activeId) ? obj.activeId : profiles[0].id;
  return { v: 1, activeId, profiles };
}
