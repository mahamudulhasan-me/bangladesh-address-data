# Changelog

## 0.1.0 — Unreleased (local preview)

- 8 divisions, 64 districts, 495 upazilas and 12 city corporations
  (507 ADM3 units) with English and Bangla names.
- English names, BBS codes, HDX P-codes, parents and area from OCHA
  COD-AB v03 on HDX (source: BBS, CC BY 3.0 IGO).
- Bangla names and reference points from nuhil/bangladesh-geocode (MIT),
  joined exactly on BBS code.
- JSON per level, nested `hierarchy.json`, flat `addresses.json`,
  and CSV exports of every table.
- JavaScript search helpers with TypeScript types, Node and Python
  examples, and validators for counts, relationships and duplicates.
- Unions intentionally excluded: published counts disagree and ADM4 is
  not officially confirmed. See README.
