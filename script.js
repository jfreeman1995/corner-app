const map = L.map("map").setView([51.33513, 12.40247], 13);

L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
  { maxZoom: 20 }
).addTo(map);

const bottomSheet = document.getElementById("bottomSheet");
const sheetTitle = document.getElementById("sheetTitle");
const avgRatingEl = document.getElementById("avg-rating");
const sheetTags = document.getElementById("sheetTags");
const ratingsList = document.getElementById("ratingsList");
const beerRatingEl = document.getElementById("beer-rating");
const commentEl = document.getElementById("beer-comment");
const submitBtn = document.getElementById("beer-submit");

let currentSpot = null;
let selectedRating = 0;

// ===== Bottom Sheet =====
function openSheet() {
  bottomSheet.classList.add("visible");
  bottomSheet.classList.remove("hidden");
}

function closeSheet() {
  bottomSheet.classList.remove("visible");
  bottomSheet.classList.add("hidden");
}

map.on("click", closeSheet);

// ===== Marker =====
async function addSpotToMap(spot) {
  const marker = L.marker([spot.lat, spot.lng]).addTo(map);

  marker.on("click", async () => {
    currentSpot = spot;
    openSheet();

    sheetTitle.textContent = spot.name;
    sheetTags.innerHTML = "";

    // Tags
    const { data: tags } = await supabase
      .from("spots_tags")
      .select("tag:tags(name)")
      .eq("spot_id", spot.id);

    tags?.forEach(t => {
      const span = document.createElement("span");
      span.className = "tag-pill";
      span.textContent = t.tag.name;
      sheetTags.appendChild(span);
    });

    // Ratings
    const { data: ratings } = await supabase
      .from("ratings")
      .select("*")
      .eq("spot_id", spot.id);

    ratingsList.innerHTML = "";
    beerRatingEl.innerHTML = "";

    let avg = 0;
    if (ratings?.length) {
      avg = ratings.reduce((s,r)=>s+r.rating,0)/ratings.length;
      ratings.forEach(r=>{
        const div = document.createElement("div");
        div.textContent = `🍺${r.rating} – ${r.comment||""}`;
        ratingsList.appendChild(div);
      });
    }

    avgRatingEl.textContent = `🍺 ${avg.toFixed(1)}`;

    // Beer selector
    selectedRating = 0;
    [1,2,3,4,5].forEach(n=>{
      const span = document.createElement("span");
      span.className = "beer";
      span.textContent = "🍺";
      span.onclick = ()=>{
        selectedRating = n;
        [...beerRatingEl.children].forEach((b,i)=>{
          b.classList.toggle("active", i < n);
        });
      };
      beerRatingEl.appendChild(span);
    });
  });
}

// ===== Load Spots =====
async function loadSpots() {
  const { data } = await supabase.from("spots").select("*");
  data.forEach(addSpotToMap);
}
loadSpots();

// ===== Submit Rating =====
submitBtn.onclick = async ()=>{
  if (!selectedRating) return alert("Bitte bewerten 🍺");

  await supabase.from("ratings").insert([{
    spot_id: currentSpot.id,
    rating: selectedRating,
    comment: commentEl.value
  }]);

  closeSheet();
};

// ===== Standort Button =====
const locateControl = L.control({ position: "topright" });
locateControl.onAdd = function () {
  const btn = L.DomUtil.create("button","locate-btn");
  btn.innerHTML = "📍";
  btn.onclick = ()=>{
    navigator.geolocation.getCurrentPosition(pos=>{
      map.setView([pos.coords.latitude,pos.coords.longitude],16);
    });
  };
  return btn;
};
locateControl.addTo(map);
