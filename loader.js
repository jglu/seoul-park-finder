// Loads the Naver Maps script using the key from config.js, then loads app.js.
(function () {
  let clientId = "";
  try {
    clientId = atob(window.APP_CONFIG.NAVER_CLIENT_ID_B64);
  } catch (e) {
    console.error("Naver Client ID missing or invalid in config.js", e);
    return;
  }

  // Map language must be set when the script loads: ko or en
  let mapLanguage = "ko";
  try {
    if (localStorage.getItem("language") === "eng") mapLanguage = "en";
  } catch (e) {
    // localStorage unavailable - use Korean
  }

  const naverScript = document.createElement("script");
  naverScript.src =
    "https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=" +
    encodeURIComponent(clientId) +
    "&language=" + mapLanguage;

  naverScript.onload = function () {
    const appScript = document.createElement("script");
    appScript.src = "app.js";
    document.body.appendChild(appScript);
  };

  naverScript.onerror = function () {
    console.error("Failed to load the Naver Maps script.");
  };

  document.head.appendChild(naverScript);
})();
