const key = "4YtyUvm5WFy0zDOZLjKn3ybDqMQY7fbazHxgJpv5";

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
        "appKey" : key
      }
      
    }
    const response = await fetch(url+"?version=1", obj);
    const data = await response.json()
    const totalTime = data.features[0].properties.totalTime;        
    return totalTime;
 
  } catch (error) {
    console.error("Error:", error);
  }
  
}


function secondsToHms(second) {
  var h = Math.floor(second / 3600);
  var m = Math.floor(second % 3600 / 60);
  
  var hDisplayEn= h > 0 ? h + "h ":"";
  var mDisplayEn = m > 0 ? m + "min" : "";
  var enDisplay = "Walking time: " + hDisplayEn + mDisplayEn;
  
  var hDisplayKo = h > 0 ? (h + " 시간 ") : "";
  var mDisplayKo = m > 0 ? (m + " 분") : "";
  var koDisplay = "도보 시간: " + hDisplayKo + mDisplayKo;
  
  return {ko:koDisplay, eng:enDisplay};
}
