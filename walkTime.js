async function getTime(startLat, startLng, endLat, endLng, endName) {
  try {
    const url = "https://apis.openapi.sk.com/tmap/routes/pedestrian";
    let obj = {
      method: "POST",
      body: JSON.stringify({
        startName: "내 위치",
        startY: startLat,
        startX: startLng,
        
        endName: endName,
        endY: endLat,
        endX: endLng,
         
      }),
      headers: {
        "Accept": "applicaton/json",
        "Content-type":"application/json",
        "appKey" : window.APP_CONFIG.WalkTimeKey
      }
      
    }
    const response = await fetch(url+"?version=1", obj);
   
    const data = await response.json()
    
    //============================
    // trying to measure the time taken for each step of the fetch and parsing process
    //const startedAt = performance.now();
    //const headersAt = performance.now();
    //const raw = await response.text();
    //const bodyReadAt = performance.now();
    //const data = JSON.parse(raw);
    //const parsedAt = performance.now();

    /*console.table({
      fetchToHeadersMs: +(headersAt - startedAt).toFixed(1),
      bodyReadMs: +(bodyReadAt - headersAt).toFixed(1),
      jsonParseMs: +(parsedAt - bodyReadAt).toFixed(1),
      totalMs: +(parsedAt - startedAt).toFixed(1),
      responseBytes: new Blob([raw]).size,
    }) */
    //============================
    const totalTime = data.features[0].properties.totalTime;        
    return totalTime;
 
  } catch (error) {
    console.error("Error:", error);
  }
  
}


function secondsToHms(second) {
  const h = Math.floor(second / 3600);
  // round up so a short walk never shows "0 min"
  const m = Math.max(1, Math.ceil((second % 3600) / 60));

  const eng = h > 0 ? `${h} h ${m} min` : `${m} min`;
  const ko = h > 0 ? `${h}시간 ${m}분` : `${m}분`;

  return { ko: ko, eng: eng };
}