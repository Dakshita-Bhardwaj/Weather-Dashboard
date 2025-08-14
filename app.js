const form = document.getElementById('weatherForm');
const cityInput = document.getElementById('cityInput');
const weatherResult = document.getElementById('weatherResult');
const toggleTempBtn = document.getElementById('toggleTemp');
const canvas = document.getElementById('weatherCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const API_KEY = 'bdd6f32f85544513dcd7541ff45dfa29';
let isCelsius = true;
let weatherData = null;
let hourlyData = [];
let particles = [];
let floatingIcons = [];
let animationType = "";

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  weatherResult.style.opacity = 0;
  weatherResult.innerHTML = 'Loading...';

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
    );
    if (!response.ok) throw new Error('City not found');
    weatherData = await response.json();

    // Fetch hourly forecast
    const { coord } = weatherData;
    const hourlyResp = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${coord.lat}&lon=${coord.lon}&appid=${API_KEY}&units=metric`
    );
    const hourlyJson = await hourlyResp.json();
    hourlyData = hourlyJson.list.slice(0, 4); // next 4 hours

    displayWeather();
  } catch (error) {
    weatherResult.innerHTML = `<p class="error">${error.message}</p>`;
    weatherResult.style.opacity = 1;
    initParticles(""); // clear animation
  }
});

toggleTempBtn.addEventListener('click', () => {
  if (!weatherData) return;
  isCelsius = !isCelsius;
  toggleTempBtn.textContent = isCelsius ? "Show °F" : "Show °C";
  displayWeather();
});

function displayWeather() {
  const data = weatherData;
  const { name, timezone } = data;
  const { temp, humidity, feels_like } = data.main;
  const { description, icon } = data.weather[0];
  const { speed } = data.wind;
  const { sunrise, sunset } = data.sys;

  // City local time
  const now = new Date();
  const utcHours = now.getUTCHours();
  const utcMinutes = now.getUTCMinutes();
  const utcSeconds = now.getUTCSeconds();
  const totalSeconds = utcHours*3600 + utcMinutes*60 + utcSeconds + timezone;
  let cityHours = Math.floor(totalSeconds/3600)%24;
  if(cityHours<0) cityHours+=24;
  let cityMinutes = Math.floor((totalSeconds%3600)/60);
  const formattedTime = `${cityHours.toString().padStart(2,'0')}:${cityMinutes.toString().padStart(2,'0')}`;
  const formattedDate = now.toLocaleDateString();

  // Friendly message + emoji
  const desc = description.toLowerCase();
  let friendlyMessage = "Hope you're having a lovely day!";
  let weatherEmoji = "";
  if(desc.includes('cloud')) { friendlyMessage="Looks cozy with clouds!"; weatherEmoji="☁️"; }
  else if(desc.includes('rain')) { friendlyMessage="Don't forget your umbrella!"; weatherEmoji="🌧️"; }
  else if(desc.includes('clear')) { friendlyMessage="Hey sunshine! Enjoy the day!"; weatherEmoji="☀️"; }
  else if(desc.includes('snow')) { friendlyMessage="Brr! Time for hot cocoa!"; weatherEmoji="❄️"; }

  // Dynamic background
  setBackground(desc, cityHours);

  // Sunrise / Sunset
  function formatTimeFromUTC(seconds, timezoneOffset){
    const date = new Date((seconds + timezoneOffset)*1000);
    const hours = date.getUTCHours().toString().padStart(2,'0');
    const minutes = date.getUTCMinutes().toString().padStart(2,'0');
    return `${hours}:${minutes}`;
  }
  const sunriseTime = formatTimeFromUTC(sunrise, timezone);
  const sunsetTime = formatTimeFromUTC(sunset, timezone);

  // Temperature toggle
  const displayTemp = isCelsius ? temp : (temp*9/5+32).toFixed(1);
  const displayFeels = isCelsius ? feels_like : (feels_like*9/5+32).toFixed(1);
  const unit = isCelsius ? "°C" : "°F";

  // Hourly forecast HTML
  let hourlyHTML = '<div class="hourly-forecast">';
  hourlyData.forEach(h=>{
    const hDate = new Date(h.dt*1000 + timezone*1000);
    const hoursStr = hDate.getUTCHours().toString().padStart(2,'0')+':00';
    const tempVal = isCelsius ? h.main.temp : (h.main.temp*9/5+32).toFixed(1);
    hourlyHTML += `
      <div class="hourly-item">
        <span>${hoursStr}</span>
        <img src="https://openweathermap.org/img/wn/${h.weather[0].icon}.png" />
        <span>${tempVal}${unit}</span>
      </div>
    `;
  });
  hourlyHTML += '</div>';

  weatherResult.innerHTML = `
    <h2>${name} ${weatherEmoji}</h2>
    <p>${formattedDate} | ${formattedTime}</p>
    <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" />
    <p><strong>${displayTemp}${unit}</strong> (Feels like ${displayFeels}${unit})</p>
    <p style="text-transform: capitalize;">${description}</p>
    <p>Humidity: ${humidity}%</p>
    <p>Wind Speed: ${speed} m/s</p>
    <p>🌅 Sunrise: ${sunriseTime} | 🌙 Sunset: ${sunsetTime}</p>
    <p id="friendlyMessage">${friendlyMessage}</p>
    ${hourlyHTML}
  `;
  setTimeout(()=>{weatherResult.style.opacity=1;},50);

  // Initialize animation based on weather
  floatingIcons = []; // clear icons
  if(desc.includes('rain')) { initParticles("rain"); addFloatingIcons("🌧️"); }
  else if(desc.includes('snow')) { initParticles("snow"); addFloatingIcons("❄️"); }
  else if(desc.includes('clear')) { initParticles("clear"); addFloatingIcons("☀️"); }
  else { initParticles(""); }
}

// Background with gradient based on time and weather
function setBackground(desc, hour){
  const body = document.body;
  let base;
  if(hour>=6 && hour<12) base='linear-gradient(135deg, #56CCF2, #2F80ED)'; // morning
  else if(hour>=12 && hour<18) base='linear-gradient(135deg, #26c6da, #0097a7)'; // afternoon
  else base='linear-gradient(135deg, #0f0c29, #302b63, #24243e)'; // night

  if(desc.includes('cloud')) body.style.background='linear-gradient(135deg, #3a3a5c, #1e1e2f)';
  else if(desc.includes('rain')) body.style.background='linear-gradient(135deg, #1f2a44, #1c1f2a)';
  else if(desc.includes('snow')) body.style.background='linear-gradient(135deg, #a1c4fd, #c2e9fb)';
  else body.style.background = base;
}

// Floating cute icons
function addFloatingIcons(emoji){
  for(let i=0;i<10;i++){
    floatingIcons.push({
      x: Math.random()*canvas.width,
      y: Math.random()*canvas.height,
      speed: 0.2 + Math.random()*0.5,
      emoji: emoji,
      size: 20 + Math.random()*20
    });
  }
}

function initParticles(type){
  particles = [];
  animationType = type;

  if(type==="rain"){
    for(let i=0;i<100;i++){
      particles.push({
        x: Math.random()*canvas.width,
        y: Math.random()*canvas.height,
        length: 15+Math.random()*15,
        speed: 4+Math.random()*4
      });
    }
  } else if(type==="snow"){
    for(let i=0;i<100;i++){
      particles.push({
        x: Math.random()*canvas.width,
        y: Math.random()*canvas.height,
        length: 2+Math.random()*3,
        speed: 1+Math.random()*2
      });
    }
  } else if(type==="clear"){ 
    for(let i=0;i<10;i++){ // clouds
      particles.push({
        x: Math.random()*canvas.width,
        y: Math.random()*canvas.height*0.5,
        width: 80+Math.random()*60,
        height: 40+Math.random()*20,
        speed: 0.2 + Math.random()*0.5,
        type: "cloud"
      });
    }
    for(let i=0;i<20;i++){ // sun rays
      particles.push({
        x: Math.random()*canvas.width,
        y: Math.random()*canvas.height,
        length: 30+Math.random()*30,
        speed: 0.5 + Math.random()*0.5,
        type: "sun"
      });
    }
  }
}

function animateParticles(){
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // weather particles
  if(animationType==="rain"){
    ctx.strokeStyle='rgba(174,194,224,0.5)';
    ctx.lineWidth=1;
    ctx.lineCap='round';
    particles.forEach(p=>{
      ctx.beginPath();
      ctx.moveTo(p.x,p.y);
      ctx.lineTo(p.x,p.y+p.length);
      ctx.stroke();
      p.y+=p.speed;
      if(p.y>canvas.height){ p.y=-20; p.x=Math.random()*canvas.width; }
    });
  } else if(animationType==="snow"){
    ctx.fillStyle='rgba(255,255,255,0.8)';
    particles.forEach(p=>{
      ctx.beginPath();
      ctx.arc(p.x,p.y,p.length,0,Math.PI*2);
      ctx.fill();
      p.y+=p.speed;
      p.x+=Math.sin(p.y*0.01)*2;
      if(p.y>canvas.height){ p.y=-10; p.x=Math.random()*canvas.width; }
    });
  } else if(animationType==="clear"){
    ctx.fillStyle='rgba(255,255,255,0.5)';
    particles.filter(p=>p.type==="cloud").forEach(p=>{
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.width, p.height, 0, 0, Math.PI*2);
      ctx.fill();
      p.x += p.speed;
      if(p.x>canvas.width+100){ p.x=-100; }
    });
    ctx.strokeStyle='rgba(255,255,224,0.3)';
    ctx.lineWidth=2;
    particles.filter(p=>p.type==="sun").forEach(p=>{
      ctx.beginPath();
      ctx.moveTo(p.x,p.y);
      ctx.lineTo(p.x, p.y + p.length);
      ctx.stroke();
      p.y += p.speed;
      if(p.y>canvas.height){ p.y=-30; p.x=Math.random()*canvas.width; }
    });
  }

  // floating icons
  floatingIcons.forEach(icon=>{
    ctx.font = `${icon.size}px Arial`;
    ctx.fillText(icon.emoji, icon.x, icon.y);
    icon.y -= icon.speed;
    if(icon.y< -50) { icon.y=canvas.height+20; icon.x=Math.random()*canvas.width; }
  });

  requestAnimationFrame(animateParticles);
}
animateParticles();

// Resize canvas
window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
