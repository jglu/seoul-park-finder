# Seoul Park Finder

Easily find parks in Seoul. Real parks, real easy.


## Files

```
index.html   page structure (loads the Naver Maps script)
style.css    styling
app.js       map logic
loader.js    loads the Naver script with the key from config.js
config.js    Client ID (base64-encoded)
lang/        UI texts: ko.json and en.json
jsonFiles/   park data (name, lat, lng, info in ko / eng)
```

## Naver Client ID

The key is stored base64-encoded in `config.js` and decoded by `loader.js`. This only keeps the plain key out of text searches; it is not real security. Protection comes from the allowed URL list in the Naver Cloud console.

## Language

The button in the header switches between Korean and English. The choice is remembered in the browser, and the page reloads on switching because the Naver map language (`&language=ko` or `&language=en`) can only be set when the map script loads (see `loader.js`). UI texts (title, buttons, headings) are in `lang/ko.json` and `lang/en.json` and are shown through `data-i18n="key"` attributes in `index.html`. To add or change a text, edit both files. Park texts come from `jsonFiles/parks.json`.

## Run

1. Open the project folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.
4. The map opens at `http://127.0.0.1:5500`. Allow location access when the browser asks.

## Park data

Parks come from the Seoul Open API (서울시 주요 공원현황). The site doesn't call the API directly, because the API only works over HTTP and the site uses HTTPS. A script fetches the data instead, and the result is committed as `jsonFiles/parks.json`:

```
SEOUL_API_KEY=yourkey python3 scripts/build_parks.py --fetch
```

English translations are in `jsonFiles/parks_eng.json`. See `scripts/README.md` and `jsonFiles/README.md`.

The app shows the 15 parks closest to the user, or to Seoul City Hall if location is denied. Search covers all parks. The user's location is available to other scripts as `userLocation` (`{ lat, lng }` or `null`), and a `userlocationchange` event fires on `document` whenever it updates.

## UI

See [UI_GUIDE.md](UI_GUIDE.md) for shared design tokens, layout and styling rules.
