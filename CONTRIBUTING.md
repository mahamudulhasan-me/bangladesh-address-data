# Contributing

Thanks for helping keep Bangladesh address data accurate.

## Ground rules

- **No invented data.** Every name, code or coordinate needs a citable
  source with a licence that allows redistribution. Link the source in
  your pull request and update `NOTICE.md` if it is new.
- **Unions need a reliable source first.** Published union counts disagree
  (see README), so a union layer will only be added from an authoritative,
  licensed, parent-mapped list that passes the same exact-join validation
  as the current levels.
- Keep Bangla spellings exactly as the source gives them; do not
  transliterate or "fix" them without a source.

## Workflow

```bash
pip install openpyxl   # build-only dependency
npm run build          # regenerate data/ from upstream sources
npm test               # validator + JS tests + Python tests
```

`scripts/build.py` downloads the HDX COD-AB workbook and the
bangladesh-geocode JSON into `.cache/`, joins them on BBS code, and fails
loudly on any count or name mismatch. Commit the regenerated `data/`
files together with the change that caused them, and add a `CHANGELOG.md`
entry.

## Reporting a wrong name or parent

Open an issue with the record `id` (BBS code), the current value, the
correct value, and a source link (for example the upazila's official
`*.gov.bd` page or a BBS publication).
