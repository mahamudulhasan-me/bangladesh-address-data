import assert from "node:assert/strict";
import test from "node:test";
import {
  divisions, districts, upazilas, cityCorporations,
  getById, childrenOf, search,
} from "../src/index.mjs";

test("counts", () => {
  assert.equal(divisions.length, 8);
  assert.equal(districts.length, 64);
  assert.equal(upazilas.length, 495);
  assert.equal(cityCorporations.length, 12);
});

test("search by English and Bangla", () => {
  assert.equal(search("Gobindaganj")[0].path, "rangpur/gaibandha/gobindaganj");
  assert.equal(search("গোবিন্দগঞ্জ")[0].name_en, "Gobindaganj");
  assert.equal(search("gaibandha sadar")[0].name_bn, "গাইবান্ধা সদর");
});

test("old spelling alias resolves to BBS spelling", () => {
  assert.equal(search("Chittagong")[0].name_en, "Chattogram");
  assert.equal(search("Comilla")[0].name_en, "Cumilla");
});

test("duplicate names stay distinct", () => {
  const results = search("Kaliganj", { types: ["upazila"], limit: 10 });
  assert.equal(results.length, 4);
  assert.equal(new Set(results.map((r) => r.path)).size, 4);
});

test("lookup and children", () => {
  const gaibandha = districts.find((d) => d.name_en === "Gaibandha");
  assert.equal(getById(gaibandha.id).name_bn, "গাইবান্ধা");
  assert.equal(childrenOf(gaibandha.id).length, 7);
  assert.equal(getById("BD00000000"), null);
});
