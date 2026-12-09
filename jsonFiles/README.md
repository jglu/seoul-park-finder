# Park data

| File | Contains | Made by |
|---|---|---|
| `parks_ko.json` | Korean name, info, lat, lng | `scripts/fetch_parks.py` (from the Seoul Open API). Don't edit by hand |
| `parks_eng.json` | English name and info, plus `ko_name` to check each translation matches its park | Written and reviewed by hand |
| `parks.json` | Both languages. **The file the app loads** | `scripts/build_parks.py`. Don't edit by hand |

Ids are the API's `SN` and link the Korean and English entries.
To change text, edit `parks_eng.json` and run `python3 scripts/build_parks.py`. See `scripts/README.md`.
