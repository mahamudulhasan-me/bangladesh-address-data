import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
addresses = json.loads((root / "data" / "addresses.json").read_text(encoding="utf-8"))

# Flat rows are ready for an address form or a database import.
for row in addresses:
    if row["district_en"] == "Gaibandha":
        print(row["division_bn"], ">", row["district_bn"], ">", row["adm3_bn"], row["path"])
