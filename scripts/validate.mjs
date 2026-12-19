#!/usr/bin/env node
// Stdlib-only validator: counts, relationships, duplicates, coordinates, CSV parity.
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const divisions = read("data/divisions.json");
const districts = read("data/districts.json");
const upazilas = read("data/upazilas.json");
const cities = read("data/city_corporations.json");
const addresses = read("data/addresses.json");
const hierarchy = read("data/hierarchy.json");
const metadata = read("data/metadata.json");

const fail = (message) => {
  throw new Error(message);
};
const expect = (actual, wanted, label) => {
  if (actual !== wanted) fail(`${label}: expected ${wanted}, got ${actual}`);
};

expect(divisions.length, 8, "divisions");
expect(districts.length, 64, "districts");
expect(upazilas.length, 495, "upazilas");
expect(cities.length, 12, "city corporations");
expect(addresses.length, 507, "address rows");
expect(hierarchy.length, 8, "hierarchy divisions");
expect(metadata.counts.adm3_total, 507, "metadata adm3_total");

const all = [...divisions, ...districts, ...upazilas, ...cities];
const ids = new Set();
const paths = new Set();
const pcodes = new Set();
for (const item of all) {
  if (ids.has(item.id)) fail(`duplicate id ${item.id}`);
  if (paths.has(item.path)) fail(`duplicate path ${item.path}`);
  if (pcodes.has(item.pcode)) fail(`duplicate pcode ${item.pcode}`);
  ids.add(item.id);
  paths.add(item.path);
  pcodes.add(item.pcode);
  if (!item.name_en || !item.name_bn) fail(`missing name on ${item.id}`);
  if (!/[\u0980-\u09ff]/.test(item.name_bn)) fail(`name_bn is not Bangla script: ${item.id}`);
  if (!(item.latitude > 20 && item.latitude < 27)) fail(`latitude out of range: ${item.id}`);
  if (!(item.longitude > 88 && item.longitude < 93)) fail(`longitude out of range: ${item.id}`);
  if (!(item.area_sqkm > 0)) fail(`area missing: ${item.id}`);
}

const divisionIds = new Set(divisions.map((d) => d.id));
const districtById = new Map(districts.map((d) => [d.id, d]));
for (const district of districts) {
  if (!divisionIds.has(district.division_id)) fail(`orphan district ${district.id}`);
  if (district.parent_id !== district.division_id) fail(`district parent mismatch ${district.id}`);
}
for (const item of [...upazilas, ...cities]) {
  const district = districtById.get(item.district_id);
  if (!district) fail(`orphan adm3 ${item.id}`);
  if (item.parent_id !== item.district_id) fail(`adm3 parent mismatch ${item.id}`);
  if (item.division_id !== district.division_id) fail(`adm3 division mismatch ${item.id}`);
  if (!item.path.startsWith(`${district.path}/`)) fail(`adm3 path mismatch ${item.id}`);
}
for (const district of districts) {
  const children = [...upazilas, ...cities].filter((i) => i.district_id === district.id);
  if (children.length === 0) fail(`district with no adm3 children: ${district.id}`);
}

// Duplicate upazila names are real (e.g. Kaliganj x4); paths must still differ.
const kaliganj = upazilas.filter((u) => u.name_en === "Kaliganj");
expect(kaliganj.length, 4, "Kaliganj upazilas");
expect(new Set(kaliganj.map((u) => u.path)).size, 4, "Kaliganj paths");

// Known anchor: Gaibandha district and its seven upazilas.
const gaibandha = districts.find((d) => d.name_en === "Gaibandha");
if (!gaibandha || gaibandha.name_bn !== "গাইবান্ধা") fail("Gaibandha anchor missing");
expect(upazilas.filter((u) => u.district_id === gaibandha.id).length, 7, "Gaibandha upazilas");

// Hierarchy parity.
let hierarchyDistricts = 0;
let hierarchyAdm3 = 0;
for (const division of hierarchy) {
  hierarchyDistricts += division.districts.length;
  for (const district of division.districts) {
    hierarchyAdm3 += district.upazilas.length + district.city_corporations.length;
  }
}
expect(hierarchyDistricts, 64, "hierarchy districts");
expect(hierarchyAdm3, 507, "hierarchy adm3");

// CSV parity (row count minus header; fields contain no embedded newlines).
for (const [file, rows] of [
  ["data/csv/divisions.csv", 8],
  ["data/csv/districts.csv", 64],
  ["data/csv/upazilas.csv", 495],
  ["data/csv/city-corporations.csv", 12],
  ["data/csv/addresses.csv", 507],
]) {
  const lines = readFileSync(new URL(file, root), "utf8").trimEnd().split("\n");
  expect(lines.length - 1, rows, `${file} rows`);
}

console.log("OK: 8 divisions, 64 districts, 495 upazilas, 12 city corporations, 507 address rows");
