
const photoCache = {};

let officialPhotosPromise = null;

async function getOfficialPhoto(parkName) {
  try {
    if (!officialPhotosPromise) {
      officialPhotosPromise = fetch("jsonFiles/park_images.json")
        .then(response => {
          if (!response.ok) {
            throw new Error("Failed to load official photos");
          }
          return response.json();
        });
    }

    const officialPhotos = await officialPhotosPromise;
    return officialPhotos[parkName] || null;

  } catch (error) {
    console.error("Official photos error:", error);
    officialPhotosPromise = null;
    return null;
  }
}

// Search names to try in order, from most to least specific.
// Official names like "중마루근린공원" often find nothing, so shorter forms are tried too.
function getPhotoSearchNames(park) {
  const ko = park.name.ko;
  const eng = park.name.eng;
  const koShort = ko
    .replace(/\s*\(.*?\)\s*/g, "")   // remove "(...)"
    .replace(/도시자연공원$/, "")        // 북악산도시자연공원 -> 북악산
    .replace(/근린공원$/, "공원");       // 중마루근린공원 -> 중마루공원
  const engShort = eng
    .replace(/\s*\(.*?\)\s*/g, "")
    .replace(/ Urban Nature Park$/, "");  // Bugaksan Urban Nature Park -> Bugaksan

  
  return [...new Set([
    ko,
    ko === "대모산도시자연공원" ? "incategory:Daemosan" : "",
    koShort,
    engShort + " Seoul",
    eng
  ])].filter((name) => name.trim() !== "");

}

async function searchWikimediaPhotos(searchName) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: searchName,
    gsrnamespace: "6",
    gsrlimit: "10",
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "800",
    format: "json",
    origin: "*"
  });

  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);

  if (!response.ok) {
    throw new Error("Failed to load photos");
  }

  const data = await response.json();
  const pages = Object.values(data.query?.pages || {});

  return pages
    .map(page => page.imageinfo?.[0])
    .filter(info => info?.mime?.startsWith("image/"))
    .map(info => info.thumburl || info.url)
    .filter(Boolean);
}

async function getParkPhotos(park) {
  if (photoCache[park.id]) {
    return photoCache[park.id];
  }

  let photos = [];

  try {
    for (const searchName of getPhotoSearchNames(park)) {
      photos = await searchWikimediaPhotos(searchName);
      if (photos.length > 0) break;
    }
  } catch (error) {
    console.error("Wikimedia error:", error);
  }

  
  if (photos.length === 0) {
    const officialPhoto = await getOfficialPhoto(park.name.ko);

    if (officialPhoto) {
      photos = [officialPhoto];
    }
  }

  photoCache[park.id] = photos;

  return photos;
}

// Recommended activity tags shown in the detail view
function renderActivities(park) {
  if (!park.activities || park.activities.length === 0) return "";

  const tags = park.activities
    .map((activity) => `<li class="activity-tag">${texts["activity_" + activity] || activity}</li>`)
    .join("");

  return `
    <div class="detail-activities">
      <h3>${texts.activitiesTitle || "Things to do"}</h3>
      <ul>${tags}</ul>
    </div>
  `;
}

// Facilities shown in the detail view (only the ones marked true)
const FACILITY_ORDER = ["parking", "toilet", "pets", "playground"];

function renderFacilities(park) {
  const facilities = park.facilities || {};
  const available = FACILITY_ORDER.filter((key) => facilities[key] === true);
  if (available.length === 0) return "";

  const tags = available
    .map((key) => `<li class="facility-tag">${texts["facility_" + key] || key}</li>`)
    .join("");

  return `
    <div class="detail-facilities">
      <h3>${texts.facilitiesTitle || "Facilities"}</h3>
      <ul>${tags}</ul>
    </div>
  `;
}

async function openParkDetails(park) {
  const detail = document.getElementById("detail");
  const parkList = document.getElementById("park-list");
  const listTitle = document.getElementById("list-title")
    || document.querySelector("#info-panel h2");

  parkList.classList.add("hidden");
  listTitle.classList.add("hidden");
  detail.classList.remove("hidden");

  detail.innerHTML = `
    <button class="btn back-to-list">${texts.backToList || "← Back to list"}</button>

    <div class="detail-gallery">
      <img class="detail-image" alt="" hidden>
      <p class="detail-status">${texts.loadingPhotos || "Loading photos..."}</p>

      <div class="detail-controls" hidden>
        <button class="btn detail-prev" aria-label="Previous photo">❮</button>
        <span class="detail-counter"></span>
        <button type="button" class="btn detail-next" aria-label="Next photo">❯</button>
      </div>
    </div>

    <h2 class="detail-name"></h2>
    <div class="detail-time" hidden>
      <span class="detail-time-icon" aria-hidden="true">🚶</span>
      <div class="detail-time-text">
        <span class="detail-time-label">${texts.walkingTime || "Walking time"}</span>
        <strong class="detail-time-value"></strong>
      </div>
    </div>
    ${renderActivities(park)}
    <p class="detail-description"></p>
    ${renderFacilities(park)}
    <a class="btn map-link" href="https://map.naver.com/p/search/${encodeURIComponent(park.name.ko)}" target="_blank" rel="noopener">${texts.openInMap || "Open in Naver Map"}</a>
   `;

  detail.querySelector(".detail-name").textContent =
    park.name[language];

  detail.querySelector(".detail-description").textContent =
    park.info[language];
   
  // Walking time from the user's location to the park (Tmap). Runs in the
  // background so the photos don't have to wait for it.
  if (userLocation) {
    getTime(userLocation.lat, userLocation.lng, park.lat, park.lng, park.name[language])
      .then((time) => {
        const timeEl = detail.querySelector(".detail-time");
        if (!time || !timeEl) return;
        timeEl.querySelector(".detail-time-value").textContent = secondsToHms(time)[language];
        timeEl.hidden = false;
      });
  } else {
    console.log("User location not available. Cannot calculate walking time.");
  }

  detail.querySelector(".back-to-list")
    .addEventListener("click", () => {
      detail.classList.add("hidden");
      detail.innerHTML = "";
      parkList.classList.remove("hidden");
      listTitle.classList.remove("hidden");
    });

  const image = detail.querySelector(".detail-image");
  const status = detail.querySelector(".detail-status");
  const controls = detail.querySelector(".detail-controls");
  const counter = detail.querySelector(".detail-counter");

  const photos = await getParkPhotos(park);

  if (!image.isConnected) return;

  if (photos.length === 0) {
    status.textContent = texts.noPhotos || "No photos available";
    return;
  }

  let currentIndex = 0;

  status.hidden = true;
  image.hidden = false;
  controls.hidden = false;

  function showPhoto() {
    image.src = photos[currentIndex];
    image.alt = park.name[language];
    counter.textContent =
      `${currentIndex + 1} / ${photos.length}`;
  }

  detail.querySelector(".detail-prev")
    .addEventListener("click", () => {
      currentIndex =
        (currentIndex - 1 + photos.length) % photos.length;
      showPhoto();
    });

  detail.querySelector(".detail-next")
    .addEventListener("click", () => {
      currentIndex =
        (currentIndex + 1) % photos.length;
      showPhoto();
    });

  showPhoto();
}

