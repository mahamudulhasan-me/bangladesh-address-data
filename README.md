# Bangladesh Address Data

Bangladesh **divisions, districts, upazilas and city corporations** with
English and Bangla names, official BBS codes, parent relationships and
reference points — as clean JSON and CSV, with a small JavaScript search
helper. Built for address forms, checkout and delivery areas, dashboards,
research, and Bangla-first products.

| Level | Count |
| --- | ---: |
| Division (বিভাগ) | 8 |
| District (জেলা) | 64 |
| Upazila (উপজেলা) | 495 |
| City corporation (সিটি কর্পোরেশন) | 12 |
| **ADM3 total** | **507** |

City corporations sit alongside upazilas at ADM3 in the source data, so
they are kept in their own file instead of being mixed into the upazila
list. **Unions are intentionally not included yet** — see
[Why no unions?](#why-no-unions).

## Files

| File | Contents |
| --- | --- |
| [`data/divisions.json`](data/divisions.json) | 8 divisions |
| [`data/districts.json`](data/districts.json) | 64 districts, each with `division_id` |
| [`data/upazilas.json`](data/upazilas.json) | 495 upazilas, each with `district_id` + `division_id` |
| [`data/city_corporations.json`](data/city_corporations.json) | 12 city corporations |
| [`data/hierarchy.json`](data/hierarchy.json) | Nested division → district → upazila/city corporation tree |
| [`data/addresses.json`](data/addresses.json) | 507 flat rows: division + district + ADM3, English and Bangla |
| [`data/metadata.json`](data/metadata.json) | Counts, sources, licences, retrieval date, workbook checksum |
| [`data/csv/`](data/csv/) | CSV export of every table above (`addresses.csv` included) |

## Schema

Every unit record looks like this:

```json
{
  "id": "BD55320030",
  "pcode": "BGD.007.002.003",
  "type": "upazila",
  "admin_level": 3,
  "name_en": "Gobindaganj",
  "name_bn": "গোবিন্দগঞ্জ",
  "slug": "gobindaganj",
  "path": "rangpur/gaibandha/gobindaganj",
  "parent_id": "BD5532",
  "district_id": "BD5532",
  "division_id": "BD55",
  "latitude": 25.157732,
  "longitude": 89.369727,
  "area_sqkm": 461.646
}
```

| Field | Meaning |
| --- | --- |
| `id` | BBS code. Stable join key: division `BD55`, district `BD5532`, upazila `BD55320030` |
| `pcode` | HDX COD P-code for the same unit, for joining humanitarian datasets |
| `type` | `division`, `district`, `upazila` or `city_corporation` |
| `admin_level` | 1, 2 or 3 |
| `name_en` / `name_bn` | English (BBS spelling) and Bangla names |
| `slug` | URL slug of the name. **Not unique alone** — there are four upazilas named Kaliganj |
| `path` | Unique slug path, e.g. `rangpur/gaibandha/gobindaganj` |
| `parent_id` | Division for districts; district for upazilas/city corporations; `null` for divisions |
| `district_id`, `division_id` | Denormalised parents where they apply |
| `latitude`, `longitude` | Reference point for search/map labels, not an official centroid |
| `area_sqkm` | Area from the COD-AB code list, rounded to 3 decimals |

Districts per division: Barishal 6, Chattogram 11, Dhaka 13, Khulna 10,
Mymensingh 4, Rajshahi 8, Rangpur 8, Sylhet 4.

## Usage

### JavaScript / Node.js

```js
import { search, childrenOf, districts } from "bangladesh-address-data";

search("Gobindaganj")[0].path;   // "rangpur/gaibandha/gobindaganj"
search("গোবিন্দগঞ্জ")[0].name_en; // "Gobindaganj"
search("Chittagong")[0].name_en; // "Chattogram" (old spelling alias)

// Address-form cascade: district -> its upazilas
const gaibandha = districts.find((d) => d.name_en === "Gaibandha");
childrenOf(gaibandha.id).map((u) => u.name_bn);
// ["ফুলছড়ি", "গাইবান্ধা সদর", "গোবিন্দগঞ্জ", "পলাশবাড়ী", "সাদুল্লাপুর", "সাঘাটা", "সুন্দরগঞ্জ"]
```

`search(query, { limit, types })` matches English or Bangla names across
all levels, exact matches first. A few older English spellings are aliased
to the current BBS spelling (Chittagong → Chattogram, Barisal → Barishal,
Comilla → Cumilla, Jessore → Jashore, Bogra → Bogura). TypeScript types
are in [`src/index.d.ts`](src/index.d.ts); see
[`examples/node.mjs`](examples/node.mjs) and
[`examples/typescript.ts`](examples/typescript.ts).

Or read the JSON directly, with no dependency:

```js
import upazilas from "./data/upazilas.json" with { type: "json" };
const inGaibandha = upazilas.filter((u) => u.district_id === "BD5532");
```

### Python

```python
import json
from pathlib import Path

addresses = json.loads(Path("data/addresses.json").read_text(encoding="utf-8"))
for row in addresses:
    if row["district_en"] == "Gaibandha":
        print(row["division_bn"], ">", row["district_bn"], ">", row["adm3_bn"])
```

See [`examples/python.py`](examples/python.py). The flat `addresses`
table and `data/csv/addresses.csv` are ready for a database import or a
spreadsheet.

## Why no unions?

Because the available union lists do not agree with each other, and this
package does not publish data it cannot verify:

- Community datasets list **4,540** unions; other published counts say
  **4,546** union councils (2024) or higher.
- The COD-AB ADM4 layer has **5,160** ward/union-level points, and OCHA's
  own caveat says ADM4 is *not officially confirmed or maintained
  consistently at the national level* and may not align with the official
  administrative structure.

A union layer will be added only from an authoritative, licensed,
parent-mapped list that passes the same exact-join validation as the
levels above. Until then, scope is divisions, districts, upazilas and
city corporations — stated plainly instead of guessed.

## Validation

```bash
npm test
# OK: 8 divisions, 64 districts, 495 upazilas, 12 city corporations, 507 address rows
# 5 JavaScript tests + 4 Python tests pass
```

The validator checks counts, unique `id`/`pcode`/`path`, Bangla-script
names, coordinate range, parent relationships (no orphans, division
consistency, path prefixes), hierarchy and CSV parity, and anchors such
as Gaibandha district having exactly 7 upazilas and the four Kaliganj
upazilas staying distinct.

## Rebuilding from source

```bash
pip install openpyxl   # build-only dependency
npm run build
```

[`scripts/build.py`](scripts/build.py) downloads the HDX COD-AB workbook
and the bangladesh-geocode JSON, joins them on BBS code, and **fails the
build on any count or name mismatch** — at the current build every one of
the 8 + 64 + 495 + 12 records matched exactly, with no missing Bangla
names. The workbook SHA-256 and retrieval date are recorded in
[`data/metadata.json`](data/metadata.json).

## Sources and attribution

- English names, BBS codes, HDX P-codes, parents and area:
  **Bangladesh Bureau of Statistics (BBS)** via **OCHA COD-AB v03** on the
  Humanitarian Data Exchange,
  https://data.humdata.org/dataset/cod-ab-bgd — **CC BY 3.0 IGO**.
- Bangla names and reference points:
  [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode)
  — **MIT**, Copyright (c) 2014 Nuhil Mehdy.
- This project's code and documentation: MIT. See
  [`NOTICE.md`](NOTICE.md) for full credits and the changes made.

Suggested credit:

> Administrative data: Bangladesh Bureau of Statistics (BBS) via OCHA
> COD-AB on HDX, CC BY 3.0 IGO. Bangla names: nuhil/bangladesh-geocode, MIT.

Not endorsed by BBS, OCHA or the United Nations. Administrative units
change over time; for legal or official decisions, check the current
government source.
