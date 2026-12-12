/* Orbital Observatory — orbital mechanics
 * Keplerian elements from JPL "Approximate Positions of the Planets" (Table 1, valid 1800–2050 AD).
 * Each row: a, e, I, L, long.peri, long.node  followed by their rates per Julian century.
 * Units: AU, degrees. Positions are heliocentric, ecliptic J2000.
 */
(function (root) {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const J2000 = 2451545.0;
  const EL = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus:   [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
    earth:   [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
    mars:    [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn:  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    uranus:  [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
    pluto:   [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482]
  };

  function wrap(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }

  function kepler(M, e) {
    let E = e < 0.8 ? M : Math.PI;
    for (let i = 0; i < 16; i++) {
      const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-11) break;
    }
    return E;
  }

  function elements(id, T) {
    const q = EL[id];
    return {
      a: q[0] + q[6] * T, e: q[1] + q[7] * T, I: (q[2] + q[8] * T) * D2R,
      L: (q[3] + q[9] * T) * D2R, w: (q[4] + q[10] * T) * D2R, O: (q[5] + q[11] * T) * D2R
    };
  }

  function toEcliptic(el, xp, yp) {
    const om = el.w - el.O;
    const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(el.O), sO = Math.sin(el.O), cI = Math.cos(el.I), sI = Math.sin(el.I);
    return {
      x: (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
      y: (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
      z: (so * sI) * xp + (co * sI) * yp
    };
  }

  /** el: {a,e,I,w (longitude of perihelion),O} in AU/radians; M mean anomaly (rad). */
  function positionFromElements(el, M) {
    M = wrap(M);
    const E = kepler(M, el.e);
    const xp = el.a * (Math.cos(E) - el.e);
    const yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
    const p = toEcliptic(el, xp, yp);
    p.r = Math.hypot(xp, yp);
    p.lon = Math.atan2(p.y, p.x);
    p.a = el.a; p.e = el.e; p.M = M;
    return p;
  }

  function pathFromElements(el, n) {
    n = n || 200;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const E = (i / n) * TAU;
      const xp = el.a * (Math.cos(E) - el.e), yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
      const p = toEcliptic(el, xp, yp);
      pts.push([p.x, p.y, p.z]);
    }
    return pts;
  }

  function position(id, jd) {
    const el = elements(id, (jd - J2000) / 36525);
    return positionFromElements(el, el.L - el.w);
  }

  function orbitPath(id, jd, n) {
    return pathFromElements(elements(id, (jd - J2000) / 36525), n);
  }

  /** Orbital period in days from Kepler's third law (a in AU). */
  const periodDays = a => 365.25636 * Math.pow(a, 1.5);

  /** Vis-viva orbital speed in km/s for semi-major axis a and current radius r (AU). */
  function speedAt(a, r) { return 29.7847 * Math.sqrt(Math.max(0, 2 / r - 1 / a)); }

  const dateToJD = ms => ms / 86400000 + 2440587.5;
  const jdToMs = jd => (jd - 2440587.5) * 86400000;

  const api = { EL, position, orbitPath, positionFromElements, pathFromElements, periodDays, speedAt, dateToJD, jdToMs, J2000, TAU };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Orbits = api;
})(typeof window !== 'undefined' ? window : globalThis);
