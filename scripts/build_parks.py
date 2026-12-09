"""Build jsonFiles/parks.json (the file the app loads).

Usage (works from any folder):
    python3 scripts/build_parks.py                        merge parks_ko.json + parks_eng.json
    SEOUL_API_KEY=yourkey python3 scripts/build_parks.py --fetch
                                                          fetch fresh Korean data from the API first
"""

import argparse
import os
import sys

from fetch_parks import fetch_parks
from merge_parks import mergeKoEng

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
JSON_DIR = os.path.join(SCRIPT_DIR, "..", "jsonFiles")

parksKoPath = os.path.join(JSON_DIR, "parks_ko.json")
parksEngPath = os.path.join(JSON_DIR, "parks_eng.json")
parksPath = os.path.join(JSON_DIR, "parks.json")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--fetch", action="store_true", help="fetch parks_ko.json from the Seoul API first")
    args = parser.parse_args()

    if args.fetch:
        try:
            fetch_parks(parksKoPath)
        except RuntimeError as error:
            sys.exit(f"Error: {error}")

    mergeKoEng(parksKoPath, parksEngPath, os.path.normpath(parksPath))


if __name__ == "__main__":
    main()
