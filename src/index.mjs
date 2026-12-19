import divisions from "../data/divisions.json" with { type: "json" };
import districts from "../data/districts.json" with { type: "json" };
import upazilas from "../data/upazilas.json" with { type: "json" };
import cityCorporations from "../data/city_corporations.json" with { type: "json" };
import addresses from "../data/addresses.json" with { type: "json" };
import hierarchy from "../data/hierarchy.json" with { type: "json" };
import metadata from "../data/metadata.json" with { type: "json" };

export { divisions, districts, upazilas, cityCorporations, addresses, hierarchy, metadata };

export const all = [...divisions, ...districts, ...upazilas, ...cityCorporations];
const byId = new Map(all.map((item) => [item.id, item]));

/** Look up any division, district, upazila or city corporation by BBS code. */
export function getById(id) {
  return byId.get(id) ?? null;
}

/** Children of a division (districts) or district (upazilas + city corporations). */
export function childrenOf(id) {
  return all.filter((item) => item.parent_id === id);
}

// Common older English spellings mapped to the current BBS spelling.
const ALIASES = {
  chittagong: "chattogram",
  barisal: "barishal",
  comilla: "cumilla",
  jessore: "jashore",
  bogra: "bogura",
  netrokona: "netrakona",
  chapainawabganj: "chapai nawabganj",
  coxsbazar: "coxs bazar",
};

export function normalize(value) {
  const cleaned = String(value)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return ALIASES[cleaned] ?? ALIASES[cleaned.replace(/ /g, "")] ?? cleaned;
}

/**
 * Search English or Bangla names across all levels.
 * Exact matches rank first, then prefix, then substring.
 * Returns at most `limit` records (default 10).
 */
export function search(query, { limit = 10, types = null } = {}) {
  const q = normalize(query);
  if (!q) return [];
  const scored = [];
  for (const item of all) {
    if (types && !types.includes(item.type)) continue;
    const en = normalize(item.name_en);
    const bn = item.name_bn;
    let score = -1;
    if (en === q || bn === query.trim()) score = 0;
    else if (en.startsWith(q) || bn.startsWith(query.trim())) score = 1;
    else if (en.includes(q) || bn.includes(query.trim())) score = 2;
    else if (normalize(item.path.replaceAll("/", " ")).includes(q)) score = 3;
    if (score >= 0) scored.push([score, item.admin_level, item.path, item]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]));
  return scored.slice(0, limit).map((entry) => entry[3]);
}
