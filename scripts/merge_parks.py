import json

def mergeKoEng(parksKoPath, parksEngPath, parksPath):
    with open(parksKoPath, "r", encoding="utf-8") as file:
        parksKo = json.load(file)
    
    with open(parksEngPath, "r", encoding="utf-8") as file:
        parksEng = json.load(file)
    

    englishById = {}
    for park in parksEng:
        englishById[park["id"]] = park


    mergedParks = []
    for parkKo in parksKo:
        parkEng = englishById[parkKo["id"]]
        mergedPark = {
            "id":parkKo["id"],
        
            "name": {
                "ko":parkKo["name"],
                "eng":parkEng["name"]
            },
        
            "lat":parkKo["lat"],
        
            "lng":parkKo["lng"],
            
            "info": {
                "ko": parkKo["info"],
                "eng" : parkEng["info"]
            }
        }
        
        mergedParks.append(mergedPark)
        
        



    with open(parksPath, "w", encoding="utf-8") as file:
        json.dump(mergedParks, file, ensure_ascii=False, indent=4)
