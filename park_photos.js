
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


const parkNames = {
  "Seoul Forest": "서울숲",
  "Namsan Park": "남산공원",
  "Olympic Park": "올림픽공원",
  "Haneul Park": "하늘공원"
};


async function getParkPhotos(parkName, englishName = "") {
  if (photoCache[parkName]) {
    return photoCache[parkName];
  }

  const koreanName = parkNames[parkName] || parkName;

  
  const searchNames = [...new Set([
    koreanName,
    koreanName === "대모산도시자연공원" ? "incategory:Daemosan" : "",
    koreanName.replace("근린공원", "공원"),
    englishName ? `${englishName} Seoul` : ""
  ].filter(Boolean))];


  for (const searchName of searchNames) {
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

    const url =
      `https://commons.wikimedia.org/w/api.php?${params}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to load photos");
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.info);
      }

      const pages = Object.values(data.query?.pages || {});

      const photos = pages
        .map(page => page.imageinfo?.[0])
        .filter(info => info?.mime?.startsWith("image/"))
        .map(info => info.thumburl || info.url)
        .filter(Boolean);

      if (photos.length > 0) {
        photoCache[parkName] = photos;
        return photos;
      }

    } catch (error) {
      console.error("Wikimedia error:", error);
    }
  }

  const officialPhoto = await getOfficialPhoto(koreanName);

  if (officialPhoto) {
    photoCache[parkName] = [officialPhoto];
    return photoCache[parkName];
  }

 return [];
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
    <p class="detail-description"></p>
    <a class="btn map-link" href="https://map.naver.com/p/search/${encodeURIComponent(park.name.ko)}" target="_blank" rel="noopener">${texts.openInMap || "Open in Naver Map"}</a>
   `;

  detail.querySelector(".detail-name").textContent =
    park.name[language];

  detail.querySelector(".detail-description").textContent =
    park.info[language];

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

  const photos = await getParkPhotos(
    park.name.ko || park.name.eng,
    park.name.eng
  );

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

