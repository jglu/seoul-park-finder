import json
import os
import sys


def warn(message):
    print("Warning: " + message, file=sys.stderr)


def loadSummaries(summariesPath):
    # Hand-written previews and recommended activities for each park (optional file)
    if not os.path.exists(summariesPath):
        return {}

    with open(summariesPath, "r", encoding="utf-8") as file:
        return {entry["id"]: entry for entry in json.load(file)}


# Only these four facility keys are allowed
FACILITY_KEYS = {"parking", "toilet", "pets", "playground"}


def loadFacilities(facilitiesPath):
    # Hand-checked facilities for each park, keyed by Korean park name (optional file)
    if not os.path.exists(facilitiesPath):
        return {}

    with open(facilitiesPath, "r", encoding="utf-8") as file:
        facilitiesByName = json.load(file)

    for name, facilities in facilitiesByName.items():
        unknown = facilities.keys() - FACILITY_KEYS
        if unknown:
            warn(f"{name}: unknown facility keys {sorted(unknown)}")

    return facilitiesByName


def mergeFacilities(parkName, manual, api):
    # Combine manual and API facilities. If both have a key, the API value wins.
    for key in manual.keys() & api.keys():
        if manual[key] != api[key]:
            warn(f"{parkName} {key}: manual={manual[key]}, API={api[key]} (using API)")

    return {**manual, **api}


def mergeKoEng(parksKoPath, parksEngPath, parksPath):
    with open(parksKoPath, "r", encoding="utf-8") as file:
        parksKo = json.load(file)

    summariesPath = os.path.join(os.path.dirname(parksKoPath), "park_summaries.json")
    summaryById = loadSummaries(summariesPath)

    facilitiesPath = os.path.join(os.path.dirname(parksKoPath), "parks_facilities.json")
    facilitiesByName = loadFacilities(facilitiesPath)
    usedNames = set()

    with open(parksEngPath, "r", encoding="utf-8") as file:
        parksEng = json.load(file)

    englishById = {}
    for park in parksEng:
        englishById[park["id"]] = park

    koIds = {park["id"] for park in parksKo}
    for parkId in englishById:
        if parkId not in koIds:
            warn(f"English entry id={parkId} has no matching Korean park")

    mergedParks = []
    for parkKo in parksKo:
        parkEng = englishById.get(parkKo["id"])

        if parkEng is None:
            # Not translated yet: show the Korean text in English mode too
            warn(f"no English translation for id={parkKo['id']} {parkKo['name']}")
            parkEng = {}
        elif parkEng.get("ko_name") and parkEng["ko_name"] != parkKo["name"]:
            # ko_name is the Korean name the translation was written for.
            # If it differs, the ids probably changed and the translation is for another park.
            warn(
                f"id={parkKo['id']}: translation is for '{parkEng['ko_name']}' "
                f"but the park is '{parkKo['name']}'"
            )

        mergedPark = {
            "id": parkKo["id"],

            "name": {
                "ko": parkKo["name"],
                "eng": parkEng.get("name") or parkKo["name"]
            },

            "lat": parkKo["lat"],

            "lng": parkKo["lng"],

            "info": {
                "ko": parkKo["info"],
                "eng": parkEng.get("info") or parkKo["info"]
            }
        }

        summary = summaryById.get(parkKo["id"])
        if summary is None:
            warn(f"no summary for id={parkKo['id']} {parkKo['name']}")
        else:
            if summary.get("ko_name") and summary["ko_name"] != parkKo["name"]:
                warn(
                    f"id={parkKo['id']}: summary is for '{summary['ko_name']}' "
                    f"but the park is '{parkKo['name']}'"
                )
            mergedPark["summary"] = {"ko": summary["ko"], "eng": summary["eng"]}
            mergedPark["activities"] = summary.get("activities", [])

        # Facilities entered by hand, matched by the park's Korean name
        manual = facilitiesByName.get(parkKo["name"], {})
        if parkKo["name"] in facilitiesByName:
            usedNames.add(parkKo["name"])

        # Facilities from the API, if fetch_parks.py adds them to parks_ko.json later
        api = parkKo.get("facilities") or {}

        mergedPark["facilities"] = mergeFacilities(parkKo["name"], manual, api)

        mergedParks.append(mergedPark)

    # Names in the facilities file that matched no park (typo or different API name)
    for name in sorted(facilitiesByName.keys() - usedNames):
        warn(f"facilities for '{name}' did not match any park name")

    with open(parksPath, "w", encoding="utf-8", newline="\n") as file:
        json.dump(mergedParks, file, ensure_ascii=False, indent=4)
        file.write("\n")

    print(f"Merged {len(mergedParks)} parks into {parksPath}")
