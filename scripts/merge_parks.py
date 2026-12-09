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


def mergeKoEng(parksKoPath, parksEngPath, parksPath):
    with open(parksKoPath, "r", encoding="utf-8") as file:
        parksKo = json.load(file)

    summariesPath = os.path.join(os.path.dirname(parksKoPath), "park_summaries.json")
    summaryById = loadSummaries(summariesPath)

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

        mergedParks.append(mergedPark)

    with open(parksPath, "w", encoding="utf-8") as file:
        json.dump(mergedParks, file, ensure_ascii=False, indent=4)
        file.write("\n")

    print(f"Merged {len(mergedParks)} parks into {parksPath}")
