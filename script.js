const planets = {
  mercury: {name:"Mercury", index:"PLANET 01 / 08", type:"TERRESTRIAL PLANET", description:"The smallest planet and the closest to the Sun. Its ancient, cratered surface endures extreme temperature swings and a year that lasts just 88 Earth days.", year:"87.97 days", distance:"0.39 AU", diameter:"4,879 km", velocity:"47.4", velocityPct:100, className:"mercury-detail", symbol:"☿"},
  venus: {name:"Venus", index:"PLANET 02 / 08", type:"TERRESTRIAL PLANET", description:"A brilliant, cloud-veiled world with a crushing carbon-dioxide atmosphere. Its runaway greenhouse effect makes Venus the hottest planet in our solar system.", year:"224.70 days", distance:"0.72 AU", diameter:"12,104 km", velocity:"35.0", velocityPct:74, className:"venus-detail", symbol:"♀"},
  earth: {name:"Earth", index:"PLANET 03 / 08", type:"TERRESTRIAL PLANET", description:"Our pale blue home, with liquid-water oceans, a protective atmosphere, and the only known life in the universe.", year:"365.25 days", distance:"1.00 AU", diameter:"12,742 km", velocity:"29.8", velocityPct:63, className:"earth-detail", symbol:"♁"},
  mars: {name:"Mars", index:"PLANET 04 / 08", type:"TERRESTRIAL PLANET", description:"The red planet: a cold desert with giant volcanoes, deep canyons, polar ice, and evidence that liquid water once flowed across its surface.", year:"686.98 days", distance:"1.52 AU", diameter:"6,779 km", velocity:"24.1", velocityPct:51, className:"mars-detail", symbol:"♂"},
  jupiter: {name:"Jupiter", index:"PLANET 05 / 08", type:"GAS GIANT", description:"King of the planets. Jupiter is a vast hydrogen-and-helium giant, wrapped in turbulent cloud bands and famous for the centuries-old storm called the Great Red Spot.", year:"11.86 years", distance:"5.20 AU", diameter:"139,820 km", velocity:"13.1", velocityPct:28, className:"jupiter-detail", symbol:"♃"},
  saturn: {name:"Saturn", index:"PLANET 06 / 08", type:"GAS GIANT", description:"A majestic gas giant surrounded by an immense system of icy rings. Saturn is so low in density that its average density is less than water.", year:"29.45 years", distance:"9.58 AU", diameter:"116,460 km", velocity:"9.7", velocityPct:20, className:"saturn-detail", symbol:"♄"},
  uranus: {name:"Uranus", index:"PLANET 07 / 08", type:"ICE GIANT", description:"An ice giant with a blue-green atmosphere tinted by methane. Uranus rotates on its side, giving it some of the most extreme seasonal changes in the solar system.", year:"84.02 years", distance:"19.2 AU", diameter:"50,724 km", velocity:"6.8", velocityPct:14, className:"uranus-detail", symbol:"⛢"},
  neptune: {name:"Neptune", index:"PLANET 08 / 08", type:"ICE GIANT", description:"A distant, deep-blue ice giant with supersonic winds. It takes nearly 165 Earth years to complete one orbit around the Sun.", year:"164.8 years", distance:"30.1 AU", diameter:"49,244 km", velocity:"5.4", velocityPct:11, className:"neptune-detail", symbol:"♆"}
};

const orbitPeriods = {mercury:87.969, venus:224.701, earth:365.256, mars:686.980, jupiter:4332.59, saturn:10759.2, uranus:30688.5, neptune:60182};
const orbitEls = [...document.querySelectorAll(".orbit")];
const planetButtons = [...document.querySelectorAll(".planet[data-planet]")];
const cards = [...document.querySelectorAll(".planet-card[data-select]")];
const solarSystem = document.getElementById("solarSystem");
const speedRange = document.getElementById("speedRange");
const speedValue = document.getElementById("speedValue");
const playButton = document.getElementById("playButton");
const playIcon = document.getElementById("playIcon");
const playText = document.getElementById("playText");
const playState = document.getElementById("playState");
const elapsedReadout = document.getElementById("elapsedReadout");
let selected = "earth";
let running = true;
let speed = 1;
let elapsed = 0;
let previousFrame = performance.now();

function selectPlanet(key) {
  if (!planets[key]) return;
  selected = key;
  const p = planets[key];
  document.getElementById("detailName").innerHTML = `${p.name} <span>${p.symbol}</span>`;
  document.getElementById("detailIndex").textContent = p.index;
  document.getElementById("detailType").textContent = p.type;
  document.getElementById("detailDescription").textContent = p.description;
  document.getElementById("detailYear").textContent = p.year;
  document.getElementById("detailDistance").textContent = p.distance;
  document.getElementById("detailDiameter").textContent = p.diameter;
  document.getElementById("detailVelocity").innerHTML = `${p.velocity} <small>km/s</small>`;
  document.getElementById("velocityTrack").style.width = `${p.velocityPct}%`;
  const orb = document.getElementById("detailOrb");
  orb.className = `detail-orb ${p.className}`;
  cards.forEach(card => card.classList.toggle("selected", card.dataset.select === key));
  planetButtons.forEach(button => button.classList.toggle("selected", button.dataset.planet === key));
  document.getElementById("focusStatus").textContent = p.name.toUpperCase();
}
planetButtons.forEach(button => button.addEventListener("click", () => selectPlanet(button.dataset.planet)));
cards.forEach(card => card.addEventListener("click", () => selectPlanet(card.dataset.select)));
document.getElementById("sun").addEventListener("click", () => {
  document.getElementById("detailIndex").textContent = "THE STAR AT OUR CENTER";
  document.getElementById("detailName").innerHTML = "The Sun <span>☼</span>";
  document.getElementById("detailType").textContent = "G2V MAIN-SEQUENCE STAR";
  document.getElementById("detailDescription").textContent = "The star at the center of our solar system contains about 99.86% of its total mass. Its gravity holds the planets in orbit, while fusion in its core releases the light and heat that sustain Earth.";
  document.getElementById("detailYear").textContent = "≈ 4.6 billion years old";
  document.getElementById("detailDistance").textContent = "0 AU · CENTER";
  document.getElementById("detailDiameter").textContent = "1.39 million km";
  document.getElementById("detailVelocity").innerHTML = "220 <small>km/s*</small>";
  document.getElementById("velocityTrack").style.width = "90%";
  document.getElementById("detailOrb").className = "detail-orb sun-detail";
  document.getElementById("detailType").style.color = "#f2b86c";
  cards.forEach(card => card.classList.remove("selected"));
  planetButtons.forEach(button => button.classList.remove("selected"));
  document.getElementById("focusStatus").textContent = "THE SUN";
});

function updateSpeed() {
  speed = Number(speedRange.value);
  speedValue.innerHTML = `${speed.toFixed(1).replace(".0","")}× <span>${speed === 0 ? "TIME STOPPED" : speed === 1 ? "REAL-TIME MODEL" : "TIME ACCELERATED"}</span>`;
  const pct = (speed / 5) * 100;
  speedRange.style.background = `linear-gradient(to right,#9ab6ff 0%,#9ab6ff ${pct}%,#26314c ${pct}%,#26314c 100%)`;
}
speedRange.addEventListener("input", updateSpeed);
playButton.addEventListener("click", () => {
  running = !running;
  orbitEls.forEach(el => el.style.animationPlayState = running && speed > 0 ? "running" : "paused");
  playIcon.textContent = running ? "Ⅱ" : "▶";
  playText.textContent = running ? "Pause simulation" : "Resume simulation";
  playState.textContent = running ? "RUNNING" : "PAUSED";
  document.getElementById("motionStatus").textContent = running && speed > 0 ? "PLANETS IN MOTION" : "MOTION PAUSED";
});
speedRange.addEventListener("input", () => {
  orbitEls.forEach(el => el.style.animationPlayState = running && speed > 0 ? "running" : "paused");
  document.getElementById("motionStatus").textContent = running && speed > 0 ? "PLANETS IN MOTION" : "MOTION PAUSED";
});
document.getElementById("labelsButton").addEventListener("click", e => {
  const active = e.currentTarget.classList.toggle("active");
  e.currentTarget.setAttribute("aria-pressed", active);
  solarSystem.classList.toggle("hide-labels", !active);
});
document.getElementById("orbitButton").addEventListener("click", e => {
  const active = e.currentTarget.classList.toggle("active");
  e.currentTarget.setAttribute("aria-pressed", active);
  orbitEls.forEach(el => el.classList.toggle("hidden-orbit", !active));
  document.querySelector(".asteroid-belt").style.opacity = active ? "1" : "0";
});
document.getElementById("focusButton").addEventListener("click", () => {
  selectPlanet("earth");
  document.getElementById("focusStatus").textContent = "ALL PLANETS";
  cards.forEach(card => card.classList.remove("selected"));
  planetButtons.forEach(button => button.classList.remove("selected"));
});
document.getElementById("resetButton").addEventListener("click", () => {
  speedRange.value = "1"; updateSpeed(); running = true; elapsed = 0;
  orbitEls.forEach(el => {el.style.animationPlayState = "running"; el.classList.remove("hidden-orbit");});
  solarSystem.classList.remove("hide-labels");
  document.getElementById("labelsButton").classList.add("active");
  document.getElementById("labelsButton").setAttribute("aria-pressed","true");
  document.getElementById("orbitButton").classList.add("active");
  document.getElementById("orbitButton").setAttribute("aria-pressed","true");
  document.querySelector(".asteroid-belt").style.opacity = "1";
  playIcon.textContent = "Ⅱ"; playText.textContent = "Pause simulation"; playState.textContent = "RUNNING";
  document.getElementById("motionStatus").textContent = "PLANETS IN MOTION";
  selectPlanet("earth");
});
const modal = document.getElementById("infoModal");
function closeModal(){modal.hidden=true}
document.getElementById("infoButton").addEventListener("click",()=>modal.hidden=false);
document.getElementById("closeModal").addEventListener("click",closeModal);
document.getElementById("modalOkay").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});

// CSS animations encode orbital period ratios. The time warp changes animation playback rate.
function applyPlaybackRate() {
  orbitEls.forEach(el => {
    const key = [...el.classList].find(c => c.startsWith("orbit-") && c !== "orbit");
    const planet = key?.replace("orbit-","");
    const period = orbitPeriods[planet];
    // The base CSS cycle is proportional to the real orbital period.
    if (period) el.style.animationDuration = `${36.525 * (period / 365.256) / Math.max(speed, .001)}s`;
    el.style.animationPlayState = running && speed > 0 ? "running" : "paused";
  });
}
function formatTime(seconds) {
  const h = Math.floor(seconds/3600), m = Math.floor((seconds%3600)/60), s = Math.floor(seconds%60);
  return [h,m,s].map(v=>String(v).padStart(2,"0")).join(":");
}
function tick(now) {
  const delta = Math.min((now - previousFrame)/1000, .1);
  previousFrame = now;
  if (running && speed > 0) elapsed += delta * speed;
  elapsedReadout.innerHTML = `SIM TIME&nbsp; ${formatTime(elapsed)}`;
  requestAnimationFrame(tick);
}
const originalUpdateSpeed = updateSpeed;
updateSpeed = function(){ originalUpdateSpeed(); applyPlaybackRate(); };
updateSpeed();
applyPlaybackRate();
selectPlanet("earth");
requestAnimationFrame(tick);
