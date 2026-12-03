const map = new naver.maps.Map("map", {
  center: new naver.maps.LatLng(37.5444, 127.0374),
  zoom: 12,
});

const infoWindow = new naver.maps.InfoWindow({ content: "" });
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


//park search
const searchInput = document.getElementById("park-search");

searchInput.placeholder = 
  language==="ko" ? "공원 이름 검색..." : "Search parks...";
    
searchInput.addEventListener("input", () => {
  filterParks(searchInput.value);
});

function filterParks(query) {
  const searchTerm = query.trim().toLowerCase();
  const parkCards = list.querySelectorAll(".park-card");
  
  let visibleCount = 0;
  
  parkCards.forEach((card) => {
    const parkName = card.dataset.parkName.toLowerCase();
    
    if (parkName.includes(searchTerm)) {
      card.hidden = false;
      visibleCount++;
    } else {
      card.hidden = true;
    }
  });
  
  let noResults = list.querySelector(".no-results");
  
  if (visibleCount === 0 && parkCards.length > 0) {
    if (!noResults) {
      noResults = document.createElement("li");
      noResults.className = "no-results";
      noResults.textContent = 
        language === "ko" ? "검색 결과가 없습니다." : "No parks found.";
        
      list.appendChild(noResults);
    }
  } else if (noResults) {
    noResults.remove();
  }
}



        
// Load park data and add markers, show list of parks
async function loadParks() {
  try {
    const response = await fetch("jsonFiles/parks.json");

    if (!response.ok) {
      throw new Error("Failed to load park data");
    }

    parks = await response.json();

    parks.forEach((park) => {
      addParkMarker(park);
      addToScreenList(park);
    });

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
    <strong>${park.name[language]}</strong>
    <p>${park.info[language]}</p>
  `;

  li.addEventListener("click", () => {
    map.setCenter(
      new naver.maps.LatLng(park.lat, park.lng)
    );
    map.setZoom(15);
  });

  list.appendChild(li);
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
      <div class="popup">
        <strong>${park.name[language]}</strong>
        <br>${park.info[language]}
      </div>
    `);

    infoWindow.open(map, marker);
  });
}

// Show the user's position
function showMyLocation() {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const me = new naver.maps.LatLng(pos.coords.latitude, pos.coords.longitude);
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
    },
 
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
  .catch((error) => console.error("Error loading texts:", error));
loadParks();
showMyLocation();
