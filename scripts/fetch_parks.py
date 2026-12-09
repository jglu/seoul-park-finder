"""Fetch Seoul park data from the Seoul Open API and save it as parks_ko.json.

The API is only called from this script, never from the website:
the API is HTTP-only, and the site is served over HTTPS, so browsers would block it.

Usage:
    SEOUL_API_KEY=yourkey python3 scripts/fetch_parks.py
    python3 scripts/fetch_parks.py --sample --out /tmp/sample.json   (5 parks, no key needed)
"""

import argparse
import json
import os
import sys
import urllib.request

API_URL = "http://openapi.seoul.go.kr:8088/{key}/json/SearchParkInfoService/{start}/{end}/"
SAMPLE_KEY = "sample"
SAMPLE_LIMIT = 5   # the sample key only allows rows 1-5
MAX_ROWS = 1000    # the API returns at most 1000 rows per request

# Wide box around Seoul. Some parks (e.g. 서울대공원 in Gwacheon) are just outside the city.
LAT_RANGE = (37.3, 37.8)
LNG_RANGE = (126.7, 127.3)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_OUT = os.path.join(SCRIPT_DIR, "..", "jsonFiles", "parks_ko.json")


class AdapterError(ValueError):
    """A raw API row could not be converted to our park format."""


def adapt_park(raw: dict) -> dict:
    """Convert one raw API row into the format used in parks_ko.json.

    This is the only function that knows the API's field names.
    If the API changes, only this function needs to change.

    API field -> our field
      SN        -> id    (string -> int)
      PARK_NM   -> name
      PARK_OTLN -> info
      YCRD      -> lat   (Y = latitude,  string -> float)
      XCRD      -> lng   (X = longitude, string -> float)
    """
    try:
        park_id = int(raw["SN"])
        lat = float(raw["YCRD"])
        lng = float(raw["XCRD"])
    except (KeyError, TypeError, ValueError) as error:
        raise AdapterError(f"bad id or coordinates ({error})") from error

    name = (raw.get("PARK_NM") or "").strip()
    if not name:
        raise AdapterError("missing park name")

    if not (LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LNG_RANGE[0] <= lng <= LNG_RANGE[1]):
        raise AdapterError(f"coordinates outside Seoul area: lat={lat}, lng={lng}")

    return {
        "id": park_id,
        "name": name,
        "lat": lat,
        "lng": lng,
        "info": (raw.get("PARK_OTLN") or "").strip(),
    }


def fetch_raw_parks(key: str, end: int) -> list:
    """Call the API and return the raw rows. Raises RuntimeError on any API error."""
    url = API_URL.format(key=key, start=1, end=end)
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            text = response.read().decode("utf-8")
    except OSError as error:
        # Don't print the URL: it contains the API key.
        raise RuntimeError(f"could not reach the Seoul API ({type(error).__name__})") from None

    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        # Errors (e.g. invalid key) come back as XML, not JSON
        raise RuntimeError("API returned an error:\n" + text[:500]) from None

    service = data.get("SearchParkInfoService")
    if service is None:
        raise RuntimeError("API returned an error: " + json.dumps(data, ensure_ascii=False)[:500])

    result = service.get("RESULT", {})
    if result.get("CODE") != "INFO-000":
        raise RuntimeError(f"API returned {result.get('CODE')}: {result.get('MESSAGE')}")

    rows = service.get("row", [])
    total = service.get("list_total_count", len(rows))
    if end > SAMPLE_LIMIT and len(rows) < total:
        print(f"Warning: API has {total} parks but only {len(rows)} were returned", file=sys.stderr)

    return rows


def adapt_all(raw_rows: list) -> list:
    """Adapt every row, skipping (and reporting) rows that can't be used."""
    parks = []
    seen_ids = set()

    for raw in raw_rows:
        label = f"SN={raw.get('SN')} {raw.get('PARK_NM', '')}".strip()
        try:
            park = adapt_park(raw)
        except AdapterError as error:
            print(f"Skipped {label}: {error}", file=sys.stderr)
            continue

        if park["id"] in seen_ids:
            print(f"Skipped {label}: duplicate id", file=sys.stderr)
            continue

        seen_ids.add(park["id"])
        parks.append(park)

    return sorted(parks, key=lambda park: park["id"])


def fetch_parks(out_path: str = DEFAULT_OUT, sample: bool = False) -> list:
    """Fetch, adapt and save the parks. Returns the saved list."""
    if sample:
        key, end = SAMPLE_KEY, SAMPLE_LIMIT
    else:
        key = os.environ.get("SEOUL_API_KEY", "").strip()
        if not key:
            raise RuntimeError(
                "SEOUL_API_KEY is not set. Run:\n"
                "  SEOUL_API_KEY=yourkey python3 scripts/fetch_parks.py\n"
                "or use --sample to test with 5 parks."
            )
        end = MAX_ROWS

    parks = adapt_all(fetch_raw_parks(key, end))

    with open(out_path, "w", encoding="utf-8") as file:
        json.dump(parks, file, ensure_ascii=False, indent=4)
        file.write("\n")

    print(f"Saved {len(parks)} parks to {os.path.normpath(out_path)}")
    return parks


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--sample", action="store_true", help="use the public sample key (5 parks)")
    parser.add_argument("--out", default=DEFAULT_OUT, help="output file (default: jsonFiles/parks_ko.json)")
    args = parser.parse_args()

    try:
        fetch_parks(args.out, args.sample)
    except RuntimeError as error:
        sys.exit(f"Error: {error}")


if __name__ == "__main__":
    main()
