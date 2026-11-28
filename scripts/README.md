add_ids.py
- automatically assigns unique IDs to park records in the given json file
- if the park already has an ID, nothing will change

before (omitted lan, lat fields for clarity sake)
[
    {"id":1, "name":"서울숲"},
    {"name":"남산공원"},
    {"id":3, "name":"올림픽공원"}
]
after
[
    {"id":1, "name":"서울숲"},
    {"id":4, "name":"남산공원"},
    {"id":3, "name":"올림픽공원"}
]





merge_parks.py
- merges the the two korean_json and english_json files into one json file

result
parks.json
[
    {"id":1, 
    "name":{"서울숲", "Seoul Park"}, 
    "lat":36.234, 
    "lan":27.33, 
    "info":{"ko": "info in Korean", "en":"info in English"}}
    
    ...
]


