# Attribution notice

This package combines two attributed sources. Keep this notice, or the
credits below, with any redistribution of the data.

## 1. Administrative names, codes, parents and area

- Dataset: **Bangladesh - Subnational Administrative Boundaries**
  (OCHA COD-AB, dataset version 03)
- Publisher: OCHA Field Information Services Section (FISS), on the
  Humanitarian Data Exchange (HDX)
- Source: **Bangladesh Bureau of Statistics (BBS)**
- URL: https://data.humdata.org/dataset/cod-ab-bgd
- Licence: Creative Commons Attribution 3.0 Intergovernmental Organisations
  (**CC BY 3.0 IGO**), https://creativecommons.org/licenses/by/3.0/igo/
- Used for: English names, BBS codes (`id`), HDX P-codes (`pcode`),
  parent relationships and `area_sqkm` for 8 divisions, 64 districts,
  495 upazilas and 12 city corporations (507 ADM3 units).
- Changes: extracted the code list from the HDX workbook, renamed fields to
  this package's schema, added slugs and slug paths, rounded `area_sqkm`
  to 3 decimals, and split ADM3 into upazilas and city corporations.
  No names or codes were invented.

Suggested credit:

> Administrative data: Bangladesh Bureau of Statistics (BBS) via OCHA COD-AB
> on HDX, CC BY 3.0 IGO.

This package is not endorsed by BBS, OCHA or the United Nations, and it is
not an official or legal boundary product.

## 2. Bangla names and reference points

- Project: **nuhil/bangladesh-geocode**
- URL: https://github.com/nuhil/bangladesh-geocode
- Licence: MIT License, Copyright (c) 2014 Nuhil Mehdy
- Used for: `name_bn`, `latitude` and `longitude`, joined to source 1 on
  the BBS code. The join matched every record exactly at build time; the
  build script fails if it ever stops matching.
- Coordinates are reference points for search and map labels, not official
  centroids.

## 3. This project's code and documentation

MIT License, Copyright (c) 2026 Mahamudul Hasan. See `LICENSE`.
