
const map = new naver.maps.Map("map", {
  center: new naver.maps.LatLng(37.5444, 127.0374),
  zoom: 12,
});

const infoWindow = new naver.maps.InfoWindow({ content: "" });
let myMarker = null;

// Default language is Korean
let language = "ko";

let markers = [];
let parks = null;

const list = document.getElementById("park-list");
list.innerHTML = "";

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

// Change marker titles
function markerChangeLang() {
  parks.forEach((park, index) => {
    markers[index].setTitle(park.name[language]);
  });
}

// Close InfoWindow when language changes
function infoWindowChangeLang() {
  infoWindow.close();
}

// Change the language of the screen list
function screenListChangeLang() {
  parks.forEach((park, index) => {
    const li = list.children[index];

    li.innerHTML = `
      <strong>${park.name[language]}</strong>
      <p>${park.info[language]}</p>
    `;
  });
}

// Change language throughout the program
function changeLanguage() {
  markerChangeLang();
  infoWindowChangeLang();
  screenListChangeLang();
}

// Show the user's position
function showMyLocation() {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const me = new naver.maps.LatLng(
        pos.coords.latitude,
        pos.coords.longitude
      );

      if (myMarker) {
        myMarker.setMap(null);
      }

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
      alert("Could not get your location: " + err.message);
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
  console.log("Language button clicked!");

  if (language === "ko") {
    language = "eng";
  } else {
    language = "ko";
  }

  // Wait until park data has loaded
  if (parks) {
    changeLanguage();
  }
});

// Initialize program
loadParks();
showMyLocation();
