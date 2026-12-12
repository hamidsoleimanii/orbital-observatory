/* Orbital Observatory — content data */
(function () {
  const BODIES = [
    { id: 'sun', name: 'The Sun', symbol: '☉', type: 'G2V MAIN-SEQUENCE STAR', accent: '#ffb347', size: 17, note: 73.42, noteName: 'D2',
      desc: 'The star at the center of our solar system holds about 99.86% of its total mass. Its gravity keeps every planet in orbit, while fusion in its core releases the light and heat that sustain life on Earth.',
      wow: 'Sunlight takes about 8 minutes 20 seconds to reach Earth, but the energy it carries took tens of thousands of years or more to work its way out from the core.',
      diameterKm: 1392700, massEarth: 333000, gravity: 274, rotHours: 609, day: '≈ 25 days (equator)', moons: '8 planets', temp: '5,500 °C surface · 15 million °C core', year: '≈ 230 million years per galactic orbit', tilt: '7.25° to the ecliptic', atmosphere: 'Hydrogen 73% · helium 25%' },
    { id: 'mercury', name: 'Mercury', symbol: '☿', type: 'TERRESTRIAL PLANET', accent: '#c9c1b2', size: 4.2, note: 369.99, noteName: 'F♯4', atmo: null,
      desc: 'The smallest planet and the closest to the Sun. Its ancient, cratered surface endures extreme temperature swings and a year that lasts just 88 Earth days.',
      wow: 'A single day on Mercury, sunrise to sunrise, lasts about 176 Earth days: twice as long as its year.',
      diameterKm: 4879, massEarth: 0.055, gravity: 3.7, rotHours: 1407.6, day: '58.6 Earth days (176 sunrise to sunrise)', moons: '0', temp: '−180 to 430 °C', year: '87.97 days', tilt: '0.03°', atmosphere: 'Almost none (thin exosphere)', moonsList: [] },
    { id: 'venus', name: 'Venus', symbol: '♀', type: 'TERRESTRIAL PLANET', accent: '#e8c48a', size: 6.2, note: 329.63, noteName: 'E4', atmo: 'rgba(255,200,120,0.5)',
      desc: 'A brilliant, cloud-veiled world with a crushing carbon-dioxide atmosphere. Its runaway greenhouse effect makes Venus the hottest planet in the solar system.',
      wow: 'Venus spins backwards, and one rotation (243 Earth days) takes longer than its year (225 days).',
      diameterKm: 12104, massEarth: 0.815, gravity: 8.87, rotHours: -5832.5, day: '243 Earth days (retrograde)', moons: '0', temp: '464 °C average', year: '224.70 days', tilt: '177.4°', atmosphere: '96.5% carbon dioxide · surface pressure ≈ 92 bar', moonsList: [] },
    { id: 'earth', name: 'Earth', symbol: '♁', type: 'TERRESTRIAL PLANET', accent: '#6fb4ff', size: 6.6, note: 293.66, noteName: 'D4', atmo: 'rgba(110,180,255,0.55)',
      desc: 'Our pale blue home, with liquid-water oceans, a protective atmosphere, and the only known life in the universe.',
      wow: 'Earth is the densest planet in the solar system, and the only one not named after a god.',
      diameterKm: 12742, massEarth: 1, gravity: 9.81, rotHours: 23.93, day: '23 h 56 min', moons: '1', temp: '15 °C average', year: '365.26 days', tilt: '23.4°', atmosphere: 'Nitrogen 78% · oxygen 21%',
      moonsList: [{ name: 'Moon', period: 27.3217, phase: 0.4, px: 0.28 }] },
    { id: 'mars', name: 'Mars', symbol: '♂', type: 'TERRESTRIAL PLANET', accent: '#e0734a', size: 5.2, note: 246.94, noteName: 'B3', atmo: 'rgba(230,140,100,0.3)',
      desc: 'The red planet: a cold desert with giant volcanoes, deep canyons, polar ice, and evidence that liquid water once flowed across its surface.',
      wow: 'Olympus Mons rises about 22 km, nearly two and a half times the height of Mount Everest.',
      diameterKm: 6779, massEarth: 0.107, gravity: 3.71, rotHours: 24.62, day: '24 h 37 min', moons: '2', temp: '−65 °C average', year: '686.98 days', tilt: '25.2°', atmosphere: '95% carbon dioxide · very thin',
      moonsList: [{ name: 'Phobos', period: 0.3189, phase: 0.1, px: 0.18 }, { name: 'Deimos', period: 1.263, phase: 0.6, px: 0.18 }] },
    { id: 'jupiter', name: 'Jupiter', symbol: '♃', type: 'GAS GIANT', accent: '#d9a37a', size: 13, note: 220, noteName: 'A3', atmo: 'rgba(230,190,150,0.22)',
      desc: 'King of the planets. Jupiter is a vast hydrogen-and-helium giant, wrapped in turbulent cloud bands and famous for the centuries-old storm called the Great Red Spot.',
      wow: 'The Great Red Spot is a storm wider than Earth that astronomers have watched for nearly two centuries.',
      diameterKm: 139820, massEarth: 317.8, gravity: 24.79, rotHours: 9.93, day: '9 h 56 min', moons: '95+ known', temp: '−110 °C (cloud tops)', year: '11.86 years', tilt: '3.1°', atmosphere: 'Hydrogen 90% · helium 10%',
      moonsList: [{ name: 'Io', period: 1.769, phase: 0.2 }, { name: 'Europa', period: 3.551, phase: 0.7 }, { name: 'Ganymede', period: 7.155, phase: 0.45 }, { name: 'Callisto', period: 16.689, phase: 0.05 }] },
    { id: 'saturn', name: 'Saturn', symbol: '♄', type: 'GAS GIANT', accent: '#e6d3a3', size: 11.5, note: 185, noteName: 'F♯3', atmo: 'rgba(240,220,170,0.2)', rings: true,
      desc: 'A majestic gas giant surrounded by an immense system of icy rings. Saturn is so light for its size that its average density is less than that of water.',
      wow: 'Saturn\'s main rings span about 280,000 km yet are mostly only tens of meters thick.',
      diameterKm: 116460, massEarth: 95.2, gravity: 10.44, rotHours: 10.7, day: '10 h 42 min', moons: '270+ known', temp: '−140 °C (cloud tops)', year: '29.45 years', tilt: '26.7°', atmosphere: 'Hydrogen 96% · helium 3%',
      moonsList: [{ name: 'Enceladus', period: 1.37, phase: 0.3 }, { name: 'Tethys', period: 1.888, phase: 0.8 }, { name: 'Dione', period: 2.737, phase: 0.5 }, { name: 'Rhea', period: 4.518, phase: 0.1 }, { name: 'Titan', period: 15.945, phase: 0.65 }] },
    { id: 'uranus', name: 'Uranus', symbol: '⛢', type: 'ICE GIANT', accent: '#8fe0e8', size: 8.6, note: 164.81, noteName: 'E3', atmo: 'rgba(140,230,240,0.3)',
      desc: 'An ice giant with a blue-green atmosphere tinted by methane. Uranus rotates on its side, giving it some of the most extreme seasons in the solar system.',
      wow: 'Tipped about 98°, each pole of Uranus gets roughly 42 years of sunlight followed by 42 years of darkness.',
      diameterKm: 50724, massEarth: 14.5, gravity: 8.69, rotHours: -17.24, day: '17 h 14 min (retrograde)', moons: '29 known', temp: '−195 °C', year: '84.02 years', tilt: '97.8°', atmosphere: 'Hydrogen 83% · helium 15% · methane 2%',
      moonsList: [{ name: 'Ariel', period: 2.52, phase: 0.2 }, { name: 'Umbriel', period: 4.144, phase: 0.7 }, { name: 'Titania', period: 8.706, phase: 0.4 }, { name: 'Oberon', period: 13.463, phase: 0.9 }] },
    { id: 'neptune', name: 'Neptune', symbol: '♆', type: 'ICE GIANT', accent: '#5b86ff', size: 8.4, note: 146.83, noteName: 'D3', atmo: 'rgba(90,130,255,0.35)',
      desc: 'A distant, deep-blue ice giant with supersonic winds. It takes nearly 165 Earth years to complete a single orbit around the Sun.',
      wow: 'Neptune\'s winds exceed 2,000 km/h, the fastest measured on any planet. It finished its first orbit since discovery in 2011.',
      diameterKm: 49244, massEarth: 17.1, gravity: 11.15, rotHours: 16.11, day: '16 h 6 min', moons: '16 known', temp: '−200 °C', year: '164.8 years', tilt: '28.3°', atmosphere: 'Hydrogen 80% · helium 19% · methane 1%',
      moonsList: [{ name: 'Triton', period: -5.877, phase: 0.35 }] },
    { id: 'pluto', name: 'Pluto', symbol: '♇', type: 'DWARF PLANET', accent: '#d8b79a', size: 3.6, note: 110, noteName: 'A2', atmo: null,
      desc: 'A small, icy world in the Kuiper Belt with mountains of water ice and a heart-shaped plain of frozen nitrogen. Its tilted, stretched orbit even carries it inside Neptune\'s path at times.',
      wow: 'Pluto has not completed a single orbit since its discovery in 1930: one Plutonian year lasts about 248 Earth years.',
      diameterKm: 2377, massEarth: 0.0022, gravity: 0.62, rotHours: -153.3, day: '6.4 Earth days (retrograde)', moons: '5', temp: '−225 °C', year: '247.9 years', tilt: '122.5°', atmosphere: 'Thin nitrogen haze',
      moonsList: [{ name: 'Charon', period: 6.387, phase: 0.25 }] },
    { id: 'halley', name: 'Halley\'s Comet', symbol: '☄', type: 'PERIODIC COMET', accent: '#9fe7ff', size: 3, note: 440, noteName: 'A4', atmo: null, comet: true,
      desc: 'The most famous comet, a 15 km ball of ice and dust on a steep, backwards orbit. It plunges inside Venus\'s orbit, grows a tail millions of kilometers long, then retreats beyond Neptune.',
      wow: 'Halley\'s last perihelion was in February 1986. It returns around 2061, and its orbit here is an approximation.',
      diameterKm: 11, massEarth: 0, gravity: 0, rotHours: 2.2 * 24, day: '≈ 2.2 days (tumbling)', moons: '0', temp: 'Surface ≈ −70 °C far out', year: '≈ 75–76 years', tilt: '162.3° (retrograde)', atmosphere: 'Gas and dust coma when near the Sun', moonsList: [] }
  ];

  const HALLEY = { a: 17.834, e: 0.96714, I: 162.26, omega: 111.33, Omega: 58.42, T: 2446467.395 };

  const RATES = [
    { label: 'Paused', d: 0 },
    { label: 'Real time', d: 1 / 86400 },
    { label: '1 hour / sec', d: 1 / 24 },
    { label: '1 day / sec', d: 1 },
    { label: '1 week / sec', d: 7 },
    { label: '1 month / sec', d: 30.4375 },
    { label: '1 year / sec', d: 365.25 },
    { label: '5 years / sec', d: 1826.25 }
  ];

  const MOMENTS = [
    { date: '1969-07-20', body: 'earth', label: 'Apollo 11 lands on the Moon', note: 'Humans take their first steps on another world.' },
    { date: '1977-08-20', body: 'jupiter', label: 'Voyager 2 launches', note: 'Launched during a rare planetary alignment that allowed a Grand Tour of the outer planets.' },
    { date: '1986-02-09', body: 'halley', label: 'Halley at perihelion', note: 'The comet swings around the Sun, inside the orbit of Venus.' },
    { date: '2011-07-12', body: 'neptune', label: 'Neptune completes one orbit', note: 'Its first full lap since discovery in 1846.' },
    { date: '2012-06-06', body: 'venus', label: 'Transit of Venus', note: 'Venus crosses the face of the Sun. The next transit is in 2117.' },
    { date: '2020-10-13', body: 'mars', label: 'Mars at opposition', note: 'Earth passes between Mars and the Sun, so Mars is at its closest and brightest.' },
    { date: '2020-12-21', body: 'jupiter', label: 'Great Conjunction', note: 'Jupiter and Saturn appear almost as one point of light from Earth.' },
    { date: '2021-02-18', body: 'mars', label: 'Perseverance lands on Mars', note: 'The rover touches down in Jezero crater.' },
    { date: '2061-07-28', body: 'halley', label: 'Halley returns (≈ 2061)', note: 'Approximate: this model uses fixed orbital elements for the comet.' }
  ];

  const QUIZ = [
    { q: 'Which planet has the shortest year?', o: ['Venus', 'Mercury', 'Mars', 'Earth'], a: 1, e: 'Mercury completes an orbit in just 88 Earth days.' },
    { q: 'Which planet rotates on its side, tilted about 98°?', o: ['Neptune', 'Saturn', 'Uranus', 'Jupiter'], a: 2, e: 'Uranus rolls around the Sun almost like a ball on its side.' },
    { q: 'Which planet is the hottest?', o: ['Mercury', 'Venus', 'Mars', 'Jupiter'], a: 1, e: 'Venus\'s thick CO₂ atmosphere traps heat at about 464 °C, even hotter than Mercury.' },
    { q: 'Where is the tallest volcano in the solar system?', o: ['Earth', 'Venus', 'Mars', 'Io'], a: 2, e: 'Olympus Mons on Mars is about 22 km high.' },
    { q: 'About how long does sunlight take to reach Earth?', o: ['8 seconds', '8 minutes', '8 hours', '8 days'], a: 1, e: 'Roughly 8 minutes 20 seconds for 1 AU.' },
    { q: 'Kepler\'s third law links the orbital period squared to…', o: ['The planet\'s mass', 'The semi-major axis cubed', 'The planet\'s diameter', 'The Sun\'s temperature'], a: 1, e: 'P² ∝ a³: distant planets orbit disproportionately slowly.' },
    { q: 'Which planet is less dense than water?', o: ['Saturn', 'Jupiter', 'Neptune', 'Earth'], a: 0, e: 'Saturn\'s average density is about 0.69 g/cm³.' },
    { q: 'Which planet has the fastest winds?', o: ['Jupiter', 'Mars', 'Neptune', 'Venus'], a: 2, e: 'Neptune\'s winds exceed 2,000 km/h.' },
    { q: 'The main asteroid belt lies between the orbits of…', o: ['Earth and Mars', 'Mars and Jupiter', 'Jupiter and Saturn', 'Saturn and Uranus'], a: 1, e: 'Roughly 2.1 to 3.3 AU from the Sun.' },
    { q: 'Why does the Earth–Mars distance change so much?', o: ['Mars changes size', 'The planets orbit at different speeds on ellipses', 'The Sun moves', 'Mars orbits Earth'], a: 1, e: 'It varies from about 0.37 AU to about 2.7 AU.' }
  ];

  window.OO_DATA = { BODIES, HALLEY, RATES, MOMENTS, QUIZ };
})();
