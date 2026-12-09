const map = new naver.maps.Map("map", {
  center: new naver.maps.LatLng(37.5444, 127.0374),
  zoom: 12,
});

// Map popup: no default box or arrow, styled by .popup in style.css
const infoWindow = new naver.maps.InfoWindow({
  content: "",
  borderWidth: 0,
  backgroundColor: "transparent",
  disableAnchor: true,
  pixelOffset: new naver.maps.Point(0, -8)
});
let myMarker = null;

// Current language: "ko" (Korean) or "eng" (English). Default is Korean.
let language = "ko";
try {
  const saved = localStorage.getItem("language");
  if (saved === "ko" || saved === "eng") language = saved;
} catch (e) {
  // localStorage may be unavailable - just use the default
}

// UI texts live in their own files, one per language
const textFiles = { ko: "lang/ko.json", eng: "lang/en.json" };
const textCache = {};
let texts = {};

// Load the UI text file for a language (only fetched once)
async function loadTexts(lang) {
  if (!textCache[lang]) {
    const response = await fetch(textFiles[lang]);
    if (!response.ok) {
      throw new Error("Failed to load " + textFiles[lang]);
    }
    textCache[lang] = await response.json();
  }
  texts = textCache[lang];
}

// Put the texts of the current language into all elements marked with data-i18n
function applyStaticText() {
  document.documentElement.lang = language === "ko" ? "ko" : "en";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const text = texts[el.dataset.i18n];
    if (text !== undefined) el.textContent = text;
  });
}

let markers = [];
let parks = null;

const list = document.getElementById("park-list");
list.innerHTML = "";

// Only the closest parks are shown (pagination can reuse this later)
const MAX_PARKS = 15;

// Used for sorting when the user's location is unknown or denied (Seoul City Hall)
const DEFAULT_LOCATION = { lat: 37.5663, lng: 126.9779 };

// The user's current location as { lat, lng }, or null until it is known.
// Other scripts can read it, or listen for the "userlocationchange" event on document.
let userLocation = null;


//park search
const searchInput = document.getElementById("park-search");

searchInput.placeholder = 
  language==="ko" ? "공원 이름 검색..." : "Search parks...";

// Wait until the user stops typing for a moment before redrawing the list
let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderParks, 200);
});


// Facility and activity filters. A park must match every selected filter.
const FILTER_GROUPS = [
  {
    type: "facility",
    titleKey: "facilitiesTitle",
    values: ["parking", "toilet", "pets", "playground"]
  },
  {
    type: "activity",
    titleKey: "activitiesTitle",
    values: ["walk", "hike", "picnic", "sports", "nature", "history", "kids", "view", "culture"]
  }
];
const selectedFilters = { facility: new Set(), activity: new Set() };

const filterBox = document.querySelector("#park-filters .filter-groups");
const filterCount = document.querySelector("#park-filters .filter-count");

// Draw the filter buttons. Called once, after the UI texts are loaded.
function renderFilters() {
  filterBox.innerHTML = "";

  FILTER_GROUPS.forEach((group) => {
    const groupEl = document.createElement("div");
    groupEl.className = "filter-group";

    const title = document.createElement("h3");
    title.textContent = texts[group.titleKey] || group.type;

    const buttons = document.createElement("div");
    buttons.className = "filter-buttons";

    group.values.forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn filter-chip";
      button.textContent = texts[group.type + "_" + value] || value;
      button.setAttribute("aria-pressed", "false");

      button.addEventListener("click", () => {
        const selected = selectedFilters[group.type];
        if (selected.has(value)) {
          selected.delete(value);
        } else {
          selected.add(value);
        }
        button.setAttribute("aria-pressed", String(selected.has(value)));
        updateFilterCount();
        renderParks();
      });

      buttons.appendChild(button);
    });

    groupEl.append(title, buttons);
    filterBox.appendChild(groupEl);
  });
}

// Show how many filters are on, e.g. "Filters (2)"
function updateFilterCount() {
  const count = selectedFilters.facility.size + selectedFilters.activity.size;
  filterCount.textContent = count > 0 ? `(${count})` : "";
}

// true if the park has every selected facility and activity
function matchesFilters(park) {
  const facilities = park.facilities || {};
  const activities = park.activities || [];

  for (const key of selectedFilters.facility) {
    if (facilities[key] !== true) return false;
  }
  for (const key of selectedFilters.activity) {
    if (!activities.includes(key)) return false;
  }
  return true;
}

// Distance in km between two { lat, lng } points (haversine formula)
function getDistanceKm(a, b) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;

  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

// The parks to show: matching the search, nearest first, at most MAX_PARKS
function getVisibleParks() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const origin = userLocation || DEFAULT_LOCATION;

  const parksById = new Map(parks.map((park) => [park.id, park]));

  // Sort a small { id, distance } list, then look the full parks up by id
  return parks
    .filter((park) =>
      park.name.ko.toLowerCase().includes(searchTerm) ||
      park.name.eng.toLowerCase().includes(searchTerm)
    )
    .filter(matchesFilters)
    .map((park) => ({ id: park.id, distance: getDistanceKm(origin, park) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_PARKS)
    .map((entry) => parksById.get(entry.id));
}

// Redraw the list and markers. Called when parks load, the location changes or the search changes.
function renderParks() {
  if (!parks) return; // park data not loaded yet

  infoWindow.close();
  markers.forEach((marker) => marker.setMap(null));
  markers = [];
  list.innerHTML = "";

  const visibleParks = getVisibleParks();

  visibleParks.forEach((park) => {
    addParkMarker(park);
    addToScreenList(park);
  });

  if (visibleParks.length === 0 && parks.length > 0) {
    const noResults = document.createElement("li");
    noResults.className = "no-results";
    noResults.textContent =
      language === "ko" ? "검색 결과가 없습니다." : "No parks found.";
    list.appendChild(noResults);
  }
}

// Load park data, then show the nearest parks
async function loadParks() {
  try {
    const response = await fetch("jsonFiles/parks.json");

    if (!response.ok) {
      throw new Error("Failed to load park data");
    }

    parks = await response.json();
    renderFilters();
    renderParks();

  } catch (error) {
    console.error("Error loading parks:", error);
  }
}


// Add park information to the screen list
function addToScreenList(park) {
  const li = document.createElement("li");
  li.className = "park-card";
  li.dataset.parkName = park.name[language];

  li.innerHTML = `
    <div class="park-content">
      <div class="park-gallery">
        <img class="park-image" alt="" hidden>

        <div class="photo-controls" hidden>
          <button type="button" class="btn prev-photo" aria-label="Previous photo">❮</button>
          <span class="photo-counter"></span>
          <button type="button" class="btn next-photo" aria-label="Next photo">❯</button>
        </div>

        <span class="photo-status">${texts.loadingPhotos || "Loading photos..."}</span>
      </div>

      <div class="park-text">
        <strong class="park-name">${park.name[language]}</strong>
        <p class="park-info">${getSummary(park)}</p>
      </div>
    </div>
  `;

  li.addEventListener("click", () => {
    openParkDetails(park);
    
    map.setCenter(
      new naver.maps.LatLng(park.lat, park.lng)
    );
    map.setZoom(15);
 
  });

  list.appendChild(li);

  const img = li.querySelector(".park-image");
  const counter = li.querySelector(".photo-counter");
  const prev = li.querySelector(".prev-photo");
  const next = li.querySelector(".next-photo");
  const controls = li.querySelector(".photo-controls");
  const status = li.querySelector(".photo-status");

  let currentIndex = 0;

  getParkPhotos(park)
    .then(photos => {

      if (photos.length === 0) {
        status.textContent = texts.noPhotos || "No photos available";
        return;
      }

      status.hidden = true;
      img.hidden = false;
      controls.hidden = false;

      function showPhoto() {
        img.src = photos[currentIndex];
        img.alt = park.name[language];
        counter.textContent =
          `${currentIndex + 1} / ${photos.length}`;
      }

      prev.addEventListener("click", (event) => {
        event.stopPropagation();

        currentIndex =
          (currentIndex - 1 + photos.length) % photos.length;

        showPhoto();
      });

      next.addEventListener("click", (event) => {
        event.stopPropagation();

        currentIndex =
          (currentIndex + 1) % photos.length;

        showPhoto();
      });

      showPhoto();
    });
}


// Short preview text for the list and popup. Full text is in the detail view.
function getSummary(park) {
  return park.summary?.[language] || park.info[language];
}

// Add a marker to the map
function addParkMarker(park) {
  const marker = new naver.maps.Marker({
    position: new naver.maps.LatLng(park.lat, park.lng),
    map: map,
    title: park.name[language]
  });

  // Store the marker in the array
  markers.push(marker);

  naver.maps.Event.addListener(marker, "click", () => {
    infoWindow.setContent(`
      <div class="popup">${park.name[language]}</div>
    `);

    infoWindow.open(map, marker);
    openParkDetails(park);
  });
}

// Show the user's position and re-sort the parks by distance from it
function showMyLocation() {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      document.dispatchEvent(
        new CustomEvent("userlocationchange", { detail: userLocation })
      );

      const me = new naver.maps.LatLng(userLocation.lat, userLocation.lng);
      if (myMarker) myMarker.setMap(null);
      myMarker = new naver.maps.Marker({
        position: me,
        map: map,
        icon: {
          content: '<div class="me-dot"></div>',
          anchor: new naver.maps.Point(11, 11),
        },
      });
      map.setCenter(me);
      map.setZoom(15);

      renderParks();
    },

    // Without a location, the parks stay sorted from DEFAULT_LOCATION
    (err) => {
      alert((texts.locationError || "") + err.message);
    }
  );
}

// Wire everything up
document
  .getElementById("locate-btn")
  .addEventListener("click", showMyLocation);

naver.maps.Event.addListener(map, "click", () => {
  infoWindow.close();
});

document.getElementById("lang-btn").addEventListener("click", () => {
  language = language === "ko" ? "eng" : "ko";

  try {
    localStorage.setItem("language", language);
  } catch (e) {
    // ignore - the choice just won't be remembered
  }

  // The map language is set when the Naver script loads (see loader.js),
  // so reload the page to apply the new language everywhere.
  location.reload();
});

// Initialize program
loadTexts(language)
  .then(applyStaticText)
  .catch((error) => console.error("Error loading texts:", error))
  .finally(loadParks);
showMyLocation();
