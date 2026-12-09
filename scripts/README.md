# Scripts

These build `jsonFiles/parks.json`, the file the app loads. Run them from any folder.

## Update the park data

```
SEOUL_API_KEY=yourkey python3 scripts/build_parks.py --fetch
```

1. `fetch_parks.py` calls the Seoul Open API (`SearchParkInfoService`) and saves the Korean data to `jsonFiles/parks_ko.json`.
2. `merge_parks.py` combines it with the English translations in `jsonFiles/parks_eng.json` and writes `jsonFiles/parks.json`.

Without `--fetch`, only step 2 runs. Use this after editing translations:

```
python3 scripts/build_parks.py
```

Never put the API key in a file. Get one at data.seoul.go.kr (인증키 신청).
To test without a key (5 parks only, written to a file of your choice):

```
python3 scripts/fetch_parks.py --sample --out /tmp/sample.json
```

The API is called from this script and not from the website, because it only works over HTTP and the site is served over HTTPS.

## fetch_parks.py
`adapt_park()` is the only place that knows the API's field names. It converts each API row into our format:

| API field | Our field |
|---|---|
| `SN` | `id` |
| `PARK_NM` | `name` |
| `PARK_OTLN` | `info` |
| `YCRD` | `lat` (Y = latitude) |
| `XCRD` | `lng` (X = longitude) |

Rows with a missing name, bad coordinates or a duplicate id are skipped, with a message. If the API changes, only `adapt_park()` needs to change.

## merge_parks.py
Matches Korean and English entries by `id`. It warns about, but does not stop for:
- **parks with no translation:** the Korean text is used in English mode too
- **English entries whose `ko_name` doesn't match the park's Korean name:** the translation is probably attached to the wrong park
- **English entries with no matching park**

## add_ids.py
Assigns ids to entries that don't have one. It isn't used anymore, since ids now come from the API's `SN`.
