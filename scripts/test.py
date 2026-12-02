from add_ids import addIDs
from merge_parks import mergeKoEng
import os
 
cwd = os.path.dirname(os.path.realpath("test.py"))
parent = os.path.dirname(cwd)

parksKoPath = os.path.join(parent, "jsonFiles","parks_ko.json")
parksEngPath = os.path.join(parent, "jsonFiles", "parks_eng.json")
parksPath = os.path.join(parent, "jsonFiles", "parks.json")


#print(parksKoPath)
#print(parksEngPath)
#print(parksPath)


addIDs(parksKoPath)
addIDs(parksEngPath)
mergeKoEng(parksKoPath, parksEngPath, parksPath)
