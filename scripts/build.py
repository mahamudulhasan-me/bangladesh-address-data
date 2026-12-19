#!/usr/bin/env python3
"""Rebuild data/ from the two attributed upstream sources.

Sources (see NOTICE.md):
  1. OCHA COD-AB on HDX, source Bangladesh Bureau of Statistics (BBS),
     CC BY 3.0 IGO -- English names, BBS codes, HDX P-codes, parents, area.
  2. nuhil/bangladesh-geocode (MIT) -- Bangla names and reference points,
     joined to (1) on the BBS code. The join must be exact or the build fails.

Requires openpyxl for the HDX .xlsx code list:  pip install openpyxl
Downloads are cached in .cache/ (git-ignored).
"""
import csv
import hashlib
import io
import json
import re
import sys
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache"
HDX_API = "https://data.humdata.org/api/3/action/package_show?id=cod-ab-bgd"
NUHIL = "https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/"
EXPECTED = {"divisions": 8, "districts": 64, "upazilas": 495, "city_corporations": 12}


def fetch(url: str, name: str) -> bytes:
    CACHE.mkdir(exist_ok=True)
    path = CACHE / name
    if not path.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "bangladesh-address-data build"})
        with urllib.request.urlopen(req, timeout=60) as response:
            path.write_bytes(response.read())
    return path.read_bytes()


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "")).strip("-")


def hdx_rows() -> dict:
    import openpyxl  # build-only dependency

    package = json.loads(fetch(HDX_API, "hdx-package.json"))["result"]
    xlsx_url = next(r["url"] for r in package["resources"] if r["format"].upper() == "XLSX")
    blob = fetch(xlsx_url, "bgd_admin_boundaries.xlsx")
    workbook = openpyxl.load_workbook(io.BytesIO(blob), read_only=True, data_only=True)

    def rows(sheet: str) -> list:
        iterator = workbook[sheet].iter_rows(values_only=True)
        header = next(iterator)
        return [dict(zip(header, row)) for row in iterator]

    return {
        "package": package,
        "xlsx_sha256": hashlib.sha256(blob).hexdigest(),
        "adm1": rows("bgd_admin1"),
        "adm2": rows("bgd_admin2"),
        "adm3": rows("bgd_admin3"),
    }


def nuhil_rows() -> dict:
    out = {}
    for key, path in [
        ("divisions", "divisions/divisions.json"),
        ("districts", "districts/districts.json"),
        ("upazilas", "upazilas/upazilas.json"),
        ("city_corporations", "city_corporations/city_corporations.json"),
    ]:
        payload = json.loads(fetch(NUHIL + path, path.replace("/", "_")))
        out[key] = {row["bbs_code"]: row for row in payload[2]["data"]}
    return out


def record(hdx: dict, bn: dict, kind: str, level: int, parents: dict, path: str) -> dict:
    prefix = f"adm{level}"
    return {
        "id": hdx[f"{prefix}_srcid"],  # BBS code, e.g. BD55320024
        "pcode": hdx[f"{prefix}_pcode"],  # HDX COD P-code, e.g. BGD.007.003.002
        "type": kind,
        "admin_level": level,
        "name_en": hdx[f"{prefix}_name"],
        "name_bn": bn["bn_name"],
        "slug": slugify(hdx[f"{prefix}_name"]),
        "path": path,
        **parents,
        "latitude": float(bn["lat"]),
        "longitude": float(bn["lon"]),
        "area_sqkm": round(float(hdx["area_sqkm"]), 3),
    }


def build() -> dict:
    hdx, bn = hdx_rows(), nuhil_rows()

    def joined(rows: list, level: int, table: str) -> list:
        pairs = []
        for row in rows:
            code = row[f"adm{level}_srcid"]
            if code not in bn[table]:
                sys.exit(f"join failed: {code} {row[f'adm{level}_name']} has no Bangla record")
            if bn[table][code]["name"].lower() != row[f"adm{level}_name"].lower():
                sys.exit(f"name mismatch for {code}")
            pairs.append((row, bn[table][code]))
        if len(pairs) != len(bn[table]):
            sys.exit(f"join failed: {table} counts differ")
        return pairs

    divisions, districts, upazilas, cities = [], [], [], []
    division_by_code, district_by_code = {}, {}
    for row, bn_row in joined(hdx["adm1"], 1, "divisions"):
        item = record(hdx=row, bn=bn_row, kind="division", level=1, parents={"parent_id": None},
                      path=slugify(row["adm1_name"]))
        divisions.append(item)
        division_by_code[item["id"]] = item
    for row, bn_row in joined(hdx["adm2"], 2, "districts"):
        division = division_by_code[row["adm1_srcid"]]
        item = record(row, bn_row, "district", 2,
                      {"parent_id": division["id"], "division_id": division["id"]},
                      f"{division['slug']}/{slugify(row['adm2_name'])}")
        districts.append(item)
        district_by_code[item["id"]] = item
    city_rows = [r for r in hdx["adm3"] if r["adm3_name"].endswith("City Corporation")]
    upazila_rows = [r for r in hdx["adm3"] if not r["adm3_name"].endswith("City Corporation")]
    for rows, table, kind, target in [
        (upazila_rows, "upazilas", "upazila", upazilas),
        (city_rows, "city_corporations", "city_corporation", cities),
    ]:
        for row, bn_row in joined(rows, 3, table):
            district = district_by_code[row["adm2_srcid"]]
            target.append(record(
                row, bn_row, kind, 3,
                {"parent_id": district["id"], "district_id": district["id"],
                 "division_id": district["division_id"]},
                f"{district['path']}/{slugify(row['adm3_name'])}",
            ))

    for name, items in [("divisions", divisions), ("districts", districts),
                        ("upazilas", upazilas), ("city_corporations", cities)]:
        if len(items) != EXPECTED[name]:
            sys.exit(f"{name}: expected {EXPECTED[name]}, got {len(items)}")
        items.sort(key=lambda item: item["id"])

    hierarchy = []
    for division in divisions:
        node = {**division, "districts": []}
        for district in [d for d in districts if d["division_id"] == division["id"]]:
            d_node = {**district,
                      "upazilas": [u for u in upazilas if u["district_id"] == district["id"]],
                      "city_corporations": [c for c in cities if c["district_id"] == district["id"]]}
            node["districts"].append(d_node)
        hierarchy.append(node)

    by_id = {item["id"]: item for item in divisions + districts + upazilas + cities}
    flat = []
    for item in upazilas + cities:
        district, division = by_id[item["district_id"]], by_id[item["division_id"]]
        flat.append({
            "division_id": division["id"], "division_en": division["name_en"],
            "division_bn": division["name_bn"],
            "district_id": district["id"], "district_en": district["name_en"],
            "district_bn": district["name_bn"],
            "adm3_id": item["id"], "adm3_type": item["type"],
            "adm3_en": item["name_en"], "adm3_bn": item["name_bn"],
            "path": item["path"], "latitude": item["latitude"], "longitude": item["longitude"],
        })
    flat.sort(key=lambda row: row["path"])

    metadata = {
        "name": "bangladesh-address-data",
        "version": "0.1.0",
        "retrieved": date.today().isoformat(),
        "counts": {**EXPECTED, "adm3_total": len(upazilas) + len(cities)},
        "scope": "Divisions, districts, upazilas and city corporations. Unions are "
                 "intentionally excluded in this version: published union counts "
                 "disagree and ADM4 is not officially confirmed (see README).",
        "sources": [
            {"name": "Bangladesh - Subnational Administrative Boundaries (OCHA COD-AB v03)",
             "publisher": "OCHA Field Information Services Section (FISS) on HDX",
             "source": "Bangladesh Bureau of Statistics (BBS)",
             "url": "https://data.humdata.org/dataset/cod-ab-bgd",
             "licence": "CC BY 3.0 IGO",
             "xlsx_sha256": hdx["xlsx_sha256"],
             "used_for": "English names, BBS codes, HDX P-codes, parents, area_sqkm"},
            {"name": "nuhil/bangladesh-geocode",
             "url": "https://github.com/nuhil/bangladesh-geocode",
             "licence": "MIT (Copyright (c) 2014 Nuhil Mehdy)",
             "used_for": "Bangla names and reference-point coordinates, joined on BBS code"},
        ],
    }
    return {"divisions": divisions, "districts": districts, "upazilas": upazilas,
            "city_corporations": cities, "hierarchy": hierarchy, "flat": flat,
            "metadata": metadata}


def write(data: dict) -> None:
    data_dir, csv_dir = ROOT / "data", ROOT / "data" / "csv"
    csv_dir.mkdir(parents=True, exist_ok=True)
    for name in ["divisions", "districts", "upazilas", "city_corporations", "hierarchy", "metadata"]:
        (data_dir / f"{name}.json").write_text(
            json.dumps(data[name], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (data_dir / "addresses.json").write_text(
        json.dumps(data["flat"], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for name, rows in [("divisions", data["divisions"]), ("districts", data["districts"]),
                       ("upazilas", data["upazilas"]),
                       ("city-corporations", data["city_corporations"]),
                       ("addresses", data["flat"])]:
        with (csv_dir / f"{name}.csv").open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)


if __name__ == "__main__":
    result = build()
    write(result)
    print("OK:", result["metadata"]["counts"])
