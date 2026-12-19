import { search, type AdminUnit } from "../src/index.mjs";

const results: AdminUnit[] = search("Kaliganj", { types: ["upazila"] });
for (const unit of results) {
  // Same name, four different districts: `path` and `id` keep them distinct.
  console.log(unit.id, unit.path, unit.name_bn);
}
