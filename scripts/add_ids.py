from fastapi import FastAPI
import json

import os.path
import sys



def addIDs(filepath:str) -> None:
  
    # read the json file
    with open(filepath, "r", encoding="utf-8") as file:
        parks = json.load(file) 
        # parks is a dictionary

    # find the largest existing ID
    existing_ids = [
        park["id"]
        for park in parks
        if "id" in park
    ]

    max_id = max(existing_ids, default=0)
    next_id = max_id + 1

    # assign IDs to parks that don't have one
    for park in parks:
        if "id" not in park:
            park["id"] = next_id
            next_id += 1

    # save updated data
    with open(filepath, "w", encoding="utf-8") as file:
        json.dump(parks, file, ensure_ascii=False, indent=4)


