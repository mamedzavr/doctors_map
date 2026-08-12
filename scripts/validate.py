#!/usr/bin/env python3
"""Validate the doctors dataset against schema and contribution rules."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
DOCTORS_PATH = DATA / "doctors.json"
SPECIALTIES_PATH = DATA / "specialties.json"
SCHEMA_PATH = DATA / "schema.json"


def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)


def load_json(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail(f"{path.relative_to(ROOT)} is not valid JSON: {exc}")


def main() -> None:
    try:
        import jsonschema
    except ImportError:
        fail("jsonschema is required. Install with: pip install -r requirements.txt")

    doctors_doc = load_json(DOCTORS_PATH)
    specialties = load_json(SPECIALTIES_PATH)
    schema = load_json(SCHEMA_PATH)

    try:
        jsonschema.validate(
            instance=doctors_doc,
            schema=schema,
            format_checker=jsonschema.Draft202012Validator.FORMAT_CHECKER,
        )
    except jsonschema.ValidationError as exc:
        path = "/".join(str(part) for part in exc.absolute_path) or "(root)"
        fail(f"schema validation failed at {path}: {exc.message}")

    specialty_keys = set(specialties.keys())
    seen_ids: set[str] = set()
    doctors = doctors_doc["doctors"]

    for index, doctor in enumerate(doctors):
        doctor_id = doctor["id"]
        if doctor_id in seen_ids:
            fail(f"duplicate id '{doctor_id}' at doctors[{index}]")
        seen_ids.add(doctor_id)

        specialty = doctor["specialty"]
        if specialty not in specialty_keys:
            fail(
                f"unknown specialty '{specialty}' for '{doctor_id}'. "
                "Add it to data/specialties.json or use an existing key."
            )

        if "ru" not in doctor["languages"]:
            print(
                f"WARNING: '{doctor_id}' has no 'ru' in languages. "
                "Prefer listings that serve Russian speakers."
            )

        if not doctor.get("phone") and not doctor.get("mobile") and not doctor.get("website"):
            fail(
                f"'{doctor_id}' needs at least one contact method: phone, mobile, or website"
            )

    print(f"OK: {len(doctors)} doctors validated against schema.")


if __name__ == "__main__":
    main()
