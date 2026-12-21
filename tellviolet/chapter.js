(() => {
  // site/src/about/lettering.js
  var print = {
    H: "M1 -8L2 17M20 -9L19 17M0 5L19 4",
    G: "M21 -4C13 -15 -1 -3 2 10C4 21 17 19 20 10L20 6L12 7M20 6L20 17",
    A: "M0 17L11 -8L21 17M5 9L17 9",
    O: "M12 -8C-1 -10 -3 16 9 17C23 20 26 -8 12 -8Z",
    x: "M1 2L14 17M15 2L3 17",
    "1": "M1 -1L10 -8L9 17M3 17L16 17",
    "8": "M9 4C-5 -3 10 -13 15 -6C22 2 0 5 1 13C2 21 18 18 17 12Q17 8 9 4",
    "9": "M16 1C15 -11 4 -12 2 -3C0 9 14 9 16 -1Q16 12 6 17",
    "%": "M21 -9L1 18M6 -8C-1 -10 -2 2 4 2C10 3 12 -8 6 -8M18 8C12 7 10 18 17 18C23 18 24 8 18 8",
    ".": "M2 16L3 17",
    ",": "M4 15Q4 19 0 23",
    "@": "M19 4C18 -4 8 -1 8 8C8 16 16 14 19 1Q15 19 25 10C34 -7 16 -16 5 -6C-5 4 0 25 21 19",
    w: "M1 1Q2 11 6 17L12 4Q14 15 18 17Q21 14 23 0",
    J: "M7 -8L22 -9 M17 -8L16 10C16 20 1 21 1 10",
    M: "M1 17L3 -9L13 9L24 -8L25 17",
    R: "M3 17L2 -8C24 -13 25 4 3 4L20 18",
    D: "M2 -8L3 17 M1 -8C27 -11 28 18 3 17",
    f: "M5 23L6 0Q7 -11 15 -7M0 5L13 4",
    T: "M0 -8L22 -9M11 -8Q9 6 10 17",
    B: "M2 -7L2 17M2 -7C21 -15 23 0 4 3C25 -2 25 19 3 17",
    P: "M2 -8L2 17 M2 -7C24 -16 27 5 3 5",
    y: "M2 2C2 21 10 21 15 3 Q18 34 2 25",
    I: "M0 -8L14 -9M7 -8L6 17M-1 17L13 17",
    S: "M18 -6C2 -15 -5 2 10 4C28 7 13 24 1 14",
    Z: "M1 -8L20 -9L0 17L20 16",
    C: "M20 -5C4 -18 -12 26 22 14",
    c: "M14 4C3 -6 -6 22 14 16",
    g: "M14 5C8 -7 -4 13 3 16Q11 20 14 2Q18 36 2 24",
    "?": "M1 -3C5 -12 22 -11 17 -3Q16 0 10 3Q7 5 8 9M7 16L7.6 17",
    "!": "M5 -8L4 9M4 16L5 17",
    F: "M3 17Q2 6 3 -8L21 -9M2 4L16 3",
    W: "M0 -8L5 17Q9 10 12 -2L16 17Q20 3 22 -9",
    V: "M1 -8Q3 3 9 18Q13 6 21 -10",
    N: "M2 17L3 -8L19 18L20 -8",
    a: "M14 4Q8 -2 3 6C-3 16 9 23 13 7L14 2L15 17",
    b: "M2 -9L1 17 M2 8C17 -11 23 19 3 17",
    d: "M14 3C1 -4 -5 20 6 17Q14 16 15 -9L14 17",
    e: "M2 9L15 7C15 -3 2 -1 2 9C1 16 7 21 16 14",
    h: "M2 -10L2 17Q4 1 11 2Q16 1 15 17",
    i: "M4 2L3 17M4 -5L5 -6",
    k: "M2 -8L2 18M14 1L3 10L15 17",
    l: "M3 -10Q1 12 4 17",
    m: "M1 2L2 17Q3 1 9 2Q13 2 12 17Q13 1 19 1Q24 1 23 17",
    n: "M1 1L2 17Q3 2 10 2Q16 1 15 17",
    o: "M8 1C-2 1 -2 18 8 17C19 17 18 0 7 1",
    p: "M2 2L2 27 M2 6C14 -6 23 14 8 16L2 15",
    r: "M2 2L2 17Q3 1 13 1",
    s: "M13 3C5 -3 -2 5 5 8C23 13 9 21 1 15",
    t: "M5 -6Q4 16 7 17L12 16M0 3L12 3",
    u: "M1 1Q-2 26 10 15Q15 11 14 2L15 17",
    v: "M0 1L7 17L15 0",
    L: "M3 -8L2 16L18 15",
    Y: "M1 -8Q6 -1 11 4L22 -9M11 4L10 17",
    z: "M1 2L15 1L1 17L16 16"
  };
  print["4"]="M11 -9L0 9L18 8M14 -3L13 18";
  var widths = { ",": 7, ".": 6, "%": 26, "@": 32, I: 18, m: 27, w: 26, M: 29, l: 9, i: 9, t: 16, f: 16, " ": 11, "!": 9 };
  function letter(node) {
    const phrase = node.textContent;
    if ([...phrase].some((c) => c !== " " && !Object.hasOwn(print, c))) return;
    const heading = node.id === "about-title";
    const brand = phrase.startsWith("VioletOS ") ? "VioletOS" : "";
    let x = 4;
    const strokes2 = [...phrase].map((c, i) => {
      const start = x;
      const scale = i < brand.length ? 1.16 : 1;
      const weight = i < brand.length && i >= brand.length - 2 ? ' stroke-width="2.8"' : "";
      x += scale * (widths[c] ?? (/[A-Z]/.test(c) ? 25 : 20));
      if (c === " ") return "";
      const angle2 = 2.3 * Math.sin(3.75 * i);
      const baseline = 29 + Math.sin(5.5 * i) * 0.6 - 17 * (scale - 1);
      return `<path${weight} transform="translate(${start} ${baseline}) scale(${scale}) skewX(-7) rotate(${angle2})" d="${print[c]}"/>`;
    }).join("");
    const flourish = heading ? '<path class="flourish" pathLength="1" d="M' + (x - 133) + " 55 Q" + (x - 74) + " 49 " + (x - 15) + " 54 Q" + (x - 48) + " 52 " + (x - 101) + ' 58"/>' : "";
    const label = document.createElement("span");
    label.className = "ink-label";
    label.textContent = phrase;
    node.innerHTML = '<svg aria-hidden="true" viewBox="0 14 ' + (x + 3) + ' 42" style="width:' + (x + 3) / 30 + 'em">' + strokes2 + flourish + "</svg>";
    node.prepend(label);
  }

  // site/src/violet-os/violet-os.js
  var shapes = [
    [
      76,
      34,
      94,
      34,
      110,
      45,
      111,
      62,
      111,
      75,
      110,
      88,
      110,
      99,
      110,
      105,
      108,
      108,
      102,
      108,
      95,
      108,
      83,
      108,
      76,
      108,
      64,
      108,
      55,
      109,
      48,
      109,
      42,
      109,
      40,
      105,
      40,
      100,
      40,
      88,
      40,
      73,
      40,
      62,
      42,
      45,
      57,
      34,
      76,
      34
    ],
    [
      76,
      21,
      94,
      20,
      99,
      34,
      101,
      49,
      103,
      65,
      126,
      74,
      125,
      101,
      125,
      106,
      115,
      101,
      111,
      105,
      106,
      118,
      94,
      123,
      76,
      123,
      61,
      124,
      44,
      117,
      40,
      104,
      36,
      102,
      28,
      106,
      27,
      102,
      27,
      76,
      50,
      66,
      52,
      49,
      52,
      35,
      57,
      21,
      76,
      21
    ],
    [
      76,
      52,
      90,
      47,
      105,
      38,
      117,
      59,
      123,
      69,
      123,
      83,
      118,
      94,
      112,
      108,
      100,
      127,
      89,
      122,
      84,
      120,
      81,
      119,
      76,
      119,
      68,
      119,
      63,
      124,
      57,
      123,
      46,
      122,
      31,
      97,
      31,
      76,
      30,
      60,
      39,
      48,
      51,
      46,
      62,
      44,
      69,
      50,
      76,
      52
    ]
  ];
  function outline(from, to = from, t = 0) {
    const a = shapes[from], b = shapes[to];
    const pts = a.map((v, i) => Math.round((v + (b[i] - v) * t) * 100) / 100);
    return "M" + pts[0] + " " + pts[1] + "C" + pts.slice(2).join(" ") + "Z";
  }
  var slash = "M24 117Q78 80 130 37";
  var numerals = [
    "M10 1C-2 -1 -3 28 9 28C21 28 20 -1 9 1",
    "M2 8L11 1L10 27M4 28L17 27",
    "M1 8C4 -4 21 0 15 11L1 27L17 26",
    "M2 2L16 1L7 12C21 9 20 31 5 27L1 24",
    "M11 1L0 19L18 18M14 7L13 28",
    "M16 1L3 2L2 13C18 4 22 28 9 27Q3 28 1 25",
    "M15 1C4 -1 -7 27 9 28C21 28 19 8 6 14L2 17",
    "M0 2L18 1Q9 14 5 28M4 15L14 14",
    "M9 13C-10 4 15 -5 16 5Q17 10 8 14C-13 25 11 33 16 23Q18 17 9 13",
    "M16 11C17 -1 4 -3 2 7C0 19 14 19 16 9Q16 22 6 28"
  ];
  var duration = 3e3;
  var initialDigits = String(duration).padStart(5, "0");
  var hatching = "M43 149" + Array.from({ length: 61 }, (_, i) => {
    const x = 43 + i * 4.3;
    const curve = 75e-6 * (x - 157) ** 2;
    return "L" + (x + 3.7).toFixed(1) + " " + (139 + curve + Math.sin(i) * 0.8).toFixed(1) + "L" + (x + 1.8).toFixed(1) + " " + (148.6 + curve + Math.cos(2 * i) * 0.9).toFixed(1);
  }).join("");
  var timer = `
  <svg class="os-time" viewBox="0 0 355 173" aria-hidden="true">
    <g transform="rotate(-3 175 73)">
      <g class="os-readout">
      <path class="os-marks" d="M23 49L8 35M39 31L33 14M14 68L1 65M330 55L342 42M337 73L354 69M332 92L347 99"/>
      <g class="os-numbers">
        ${[40, 101, 181, 219, 257].map(
    (x, i) => '<path transform="translate(' + x + " " + [24, 22, 58, 59, 56][i] + ") skewX(-6) scale(" + (i < 2 ? 3.05 : 1.8) + ')" stroke-width="' + (i < 2 ? 1.75 : 2.1) + '" d="' + numerals[initialDigits[i]] + '"/>'
  ).join("")}
      </g>
      <path stroke-width="7" d="M164 106l.6 .7"/>
      <path stroke-width="3.8" d="M316 83C303 72 289 91 305 94C330 99 305 118 293 105"/>
      </g>
      <g class="os-track" stroke-width="2.9">
        <path d="M43 135Q159 132 309 136Q317 136 316 145Q315 155 308 155Q182 151 44 154C34 154 33 136 43 135Z"/>
        <path class="os-fill" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" stroke-width="3.6" d="${hatching}"/>
      </g>
      <g class="os-finish" opacity="0">
        <g class="os-phone">
          <g stroke-width="3.2" filter="url(#os-rough)">
            <path d="M54 22Q75 21 94 22Q104 22 104 32L105 123Q105 134 95 135Q76 136 54 135Q44 135 44 125L43 33Q43 23 54 22Z"/>
            <path stroke-width="1.8" d="M54 27Q75 26 94 27Q100 27 100 33L101 123Q101 130 94 130L54 130Q48 130 48 124L47 34Q47 27 54 27Z"/>
            <path stroke-width="2" d="M108 45L108 59M108 67L108 74M67 125L81 125"/>
            <circle cx="74" cy="32" r="1.8" fill="currentColor" stroke="none"/>
          </g>
          <g class="os-phone-ring" fill="currentColor" stroke="none">
            <g transform="translate(53 57) scale(.65625)"><circle cx="10.7" cy="37.7" r="0.68"/><circle cx="45.1" cy="16.5" r="0.92"/><circle cx="52.4" cy="38.7" r="0.68"/><circle cx="13.5" cy="21.5" r="0.68"/><circle cx="15.6" cy="18.1" r="1.37"/><circle cx="14.3" cy="23.0" r="1.03"/><circle cx="24.1" cy="14.4" r="0.91"/><circle cx="13.3" cy="41.1" r="0.84"/><circle cx="30.0" cy="53.3" r="0.68"/><circle cx="32.9" cy="53.4" r="0.76"/><circle cx="41.8" cy="49.7" r="1.02"/><circle cx="41.0" cy="14.8" r="1.45"/><circle cx="33.0" cy="10.4" r="0.68"/><circle cx="37.9" cy="51.9" r="0.68"/><circle cx="29.1" cy="53.5" r="0.68"/><circle cx="53.2" cy="34.4" r="1.16"/><circle cx="9.8" cy="33.1" r="1.57"/><circle cx="34.9" cy="10.6" r="0.68"/><circle cx="18.1" cy="15.5" r="0.68"/><circle cx="46.0" cy="16.5" r="0.68"/><circle cx="14.2" cy="43.8" r="0.83"/><circle cx="10.9" cy="31.8" r="0.72"/><circle cx="23.4" cy="13.4" r="0.79"/><circle cx="17.2" cy="46.6" r="1.01"/><circle cx="23.4" cy="12.6" r="0.82"/><circle cx="23.0" cy="12.7" r="1.13"/><circle cx="33.7" cy="51.5" r="0.68"/><circle cx="26.6" cy="52.5" r="0.73"/><circle cx="52.7" cy="25.3" r="0.68"/><circle cx="14.8" cy="20.0" r="0.68"/><circle cx="15.4" cy="43.3" r="0.96"/><circle cx="20.9" cy="47.6" r="0.68"/><circle cx="47.8" cy="20.0" r="0.68"/><circle cx="17.7" cy="16.8" r="0.69"/><circle cx="14.0" cy="44.5" r="1.25"/><circle cx="51.3" cy="39.6" r="1.45"/><circle cx="43.0" cy="49.2" r="0.88"/><circle cx="43.2" cy="14.4" r="0.87"/><circle cx="50.4" cy="41.9" r="0.68"/><circle cx="27.0" cy="53.0" r="1.02"/><circle cx="51.4" cy="34.3" r="0.68"/><circle cx="52.1" cy="37.1" r="0.68"/><circle cx="46.2" cy="47.3" r="1.50"/><circle cx="28.3" cy="13.7" r="1.05"/><circle cx="17.0" cy="17.4" r="1.45"/><circle cx="20.5" cy="48.1" r="0.94"/><circle cx="33.1" cy="13.0" r="0.69"/><circle cx="24.3" cy="50.3" r="0.68"/><circle cx="33.6" cy="50.4" r="0.68"/><circle cx="28.5" cy="53.9" r="0.95"/><circle cx="15.4" cy="21.0" r="0.68"/><circle cx="51.7" cy="20.8" r="1.15"/><circle cx="19.2" cy="15.4" r="1.39"/><circle cx="11.4" cy="29.5" r="1.47"/><circle cx="24.3" cy="12.2" r="1.26"/><circle cx="49.5" cy="18.4" r="0.90"/><circle cx="52.5" cy="29.9" r="1.14"/><circle cx="39.3" cy="49.9" r="1.28"/><circle cx="16.9" cy="19.8" r="0.68"/><circle cx="45.1" cy="47.7" r="0.68"/><circle cx="50.6" cy="36.3" r="0.68"/><circle cx="24.6" cy="49.8" r="1.27"/><circle cx="18.2" cy="17.4" r="1.26"/><circle cx="40.8" cy="49.6" r="0.68"/><circle cx="12.6" cy="32.7" r="0.68"/><circle cx="48.2" cy="40.8" r="0.80"/><circle cx="41.4" cy="50.1" r="0.71"/><circle cx="49.6" cy="40.8" r="1.02"/><circle cx="30.7" cy="52.7" r="0.68"/><circle cx="12.7" cy="23.1" r="0.71"/><circle cx="14.0" cy="21.3" r="0.82"/><circle cx="24.5" cy="12.5" r="1.38"/><circle cx="45.6" cy="49.0" r="1.22"/><circle cx="24.6" cy="12.6" r="0.70"/><circle cx="41.3" cy="15.3" r="0.68"/><circle cx="53.4" cy="36.8" r="0.68"/><circle cx="14.1" cy="40.7" r="0.68"/><circle cx="47.7" cy="45.9" r="0.68"/><circle cx="53.0" cy="34.2" r="0.76"/><circle cx="12.1" cy="31.2" r="1.34"/><circle cx="49.9" cy="40.1" r="1.51"/><circle cx="16.7" cy="18.9" r="0.68"/><circle cx="47.6" cy="18.2" r="0.68"/><circle cx="37.6" cy="11.9" r="0.68"/><circle cx="16.1" cy="44.6" r="1.05"/><circle cx="28.4" cy="10.8" r="0.68"/><circle cx="11.4" cy="39.2" r="1.30"/><circle cx="41.2" cy="14.2" r="0.73"/><circle cx="52.5" cy="26.1" r="0.91"/><circle cx="41.2" cy="51.4" r="0.99"/><circle cx="50.3" cy="42.3" r="1.47"/><circle cx="19.7" cy="47.6" r="0.68"/><circle cx="46.4" cy="48.2" r="1.02"/><circle cx="49.6" cy="40.8" r="0.68"/><circle cx="24.7" cy="51.6" r="0.74"/><circle cx="12.7" cy="29.3" r="0.68"/><circle cx="19.7" cy="15.5" r="0.68"/><circle cx="30.4" cy="53.1" r="0.68"/><circle cx="29.5" cy="10.5" r="0.68"/><circle cx="25.1" cy="13.9" r="1.43"/><circle cx="24.2" cy="50.7" r="0.68"/><circle cx="37.5" cy="12.8" r="0.97"/><circle cx="24.9" cy="48.9" r="0.68"/><circle cx="12.3" cy="42.3" r="0.86"/><circle cx="34.7" cy="52.6" r="0.68"/><circle cx="19.3" cy="49.5" r="1.02"/><circle cx="39.0" cy="13.7" r="0.68"/><circle cx="43.7" cy="46.5" r="0.69"/><circle cx="27.8" cy="53.0" r="0.89"/><circle cx="12.6" cy="24.4" r="0.68"/><circle cx="15.8" cy="18.6" r="1.26"/><circle cx="17.5" cy="18.8" r="0.68"/><circle cx="11.4" cy="26.5" r="0.88"/><circle cx="16.0" cy="19.0" r="0.98"/><circle cx="22.5" cy="48.4" r="0.68"/><circle cx="12.5" cy="26.9" r="0.68"/><circle cx="11.6" cy="27.5" r="1.12"/><circle cx="23.0" cy="14.3" r="0.73"/><circle cx="14.8" cy="41.5" r="1.27"/><circle cx="26.1" cy="50.4" r="1.31"/><circle cx="25.0" cy="11.6" r="0.68"/><circle cx="52.1" cy="28.8" r="0.92"/><circle cx="14.6" cy="20.9" r="0.68"/><circle cx="39.6" cy="52.0" r="1.17"/><circle cx="19.6" cy="47.7" r="0.68"/><circle cx="14.5" cy="26.0" r="0.68"/><circle cx="18.2" cy="17.1" r="0.68"/><circle cx="12.4" cy="33.6" r="1.18"/><circle cx="31.8" cy="12.1" r="0.87"/><circle cx="19.5" cy="49.0" r="0.79"/><circle cx="11.6" cy="26.9" r="1.07"/><circle cx="44.7" cy="17.5" r="1.01"/><circle cx="15.5" cy="20.8" r="0.90"/><circle cx="39.1" cy="52.3" r="0.68"/><circle cx="19.7" cy="46.4" r="1.16"/><circle cx="53.0" cy="28.0" r="0.68"/><circle cx="11.3" cy="27.0" r="0.68"/><circle cx="25.9" cy="13.8" r="0.68"/><circle cx="13.0" cy="25.4" r="0.68"/><circle cx="12.0" cy="36.2" r="1.29"/><circle cx="16.5" cy="44.6" r="1.44"/><circle cx="23.3" cy="13.9" r="1.30"/><circle cx="19.6" cy="14.6" r="1.16"/><circle cx="12.9" cy="24.0" r="0.84"/><circle cx="26.7" cy="52.7" r="1.55"/><circle cx="11.9" cy="37.7" r="0.76"/><circle cx="14.5" cy="19.7" r="0.68"/><circle cx="40.6" cy="12.5" r="0.90"/><circle cx="40.0" cy="50.4" r="1.22"/><circle cx="45.9" cy="17.8" r="0.68"/><circle cx="50.7" cy="38.3" r="1.20"/><circle cx="49.0" cy="41.6" r="1.22"/><circle cx="43.7" cy="51.0" r="0.68"/><circle cx="17.0" cy="45.7" r="1.32"/><circle cx="48.2" cy="46.0" r="0.68"/><circle cx="32.7" cy="51.7" r="0.68"/><circle cx="25.3" cy="13.1" r="0.68"/><circle cx="16.3" cy="41.9" r="1.19"/><circle cx="47.2" cy="17.6" r="1.23"/><circle cx="15.9" cy="18.8" r="0.78"/><circle cx="21.6" cy="13.4" r="1.00"/><circle cx="49.9" cy="45.8" r="0.68"/><circle cx="49.8" cy="42.0" r="1.09"/><circle cx="16.0" cy="46.8" r="0.94"/><circle cx="26.2" cy="51.1" r="0.68"/><circle cx="39.6" cy="51.5" r="0.68"/><circle cx="51.5" cy="34.7" r="1.20"/><circle cx="17.0" cy="43.8" r="0.68"/><circle cx="42.1" cy="52.0" r="1.34"/><circle cx="33.6" cy="11.6" r="1.06"/><circle cx="38.9" cy="11.7" r="1.51"/><circle cx="15.3" cy="19.8" r="0.76"/><circle cx="28.2" cy="11.9" r="0.88"/><circle cx="40.6" cy="51.7" r="1.26"/><circle cx="11.8" cy="26.4" r="0.70"/><circle cx="41.2" cy="11.5" r="0.80"/><circle cx="50.4" cy="21.7" r="0.68"/><circle cx="51.7" cy="23.4" r="1.47"/><circle cx="25.2" cy="12.7" r="0.68"/><circle cx="53.2" cy="36.1" r="0.87"/><circle cx="43.1" cy="49.8" r="1.29"/><circle cx="39.0" cy="51.5" r="0.68"/><circle cx="51.2" cy="23.7" r="0.91"/><circle cx="18.1" cy="45.8" r="1.27"/><circle cx="49.3" cy="42.9" r="0.89"/><circle cx="15.8" cy="20.4" r="0.68"/><circle cx="24.2" cy="49.2" r="0.91"/><circle cx="28.5" cy="53.1" r="0.90"/><circle cx="45.1" cy="14.6" r="0.93"/><circle cx="27.9" cy="50.6" r="1.18"/><circle cx="32.7" cy="51.5" r="0.68"/><circle cx="26.2" cy="11.0" r="0.90"/><circle cx="42.3" cy="14.7" r="0.68"/><circle cx="40.7" cy="13.9" r="1.14"/><circle cx="10.2" cy="30.1" r="0.74"/><circle cx="30.3" cy="51.9" r="0.68"/><circle cx="42.7" cy="15.9" r="1.32"/><circle cx="25.8" cy="50.9" r="0.68"/><circle cx="15.3" cy="22.0" r="0.68"/><circle cx="32.2" cy="50.5" r="0.68"/><circle cx="20.2" cy="15.3" r="0.70"/><circle cx="12.3" cy="32.8" r="0.68"/><circle cx="44.5" cy="15.1" r="0.68"/><circle cx="51.3" cy="26.7" r="0.88"/><circle cx="43.5" cy="14.3" r="1.00"/><circle cx="42.9" cy="49.3" r="1.54"/><circle cx="49.2" cy="41.4" r="0.68"/><circle cx="49.6" cy="20.1" r="0.68"/><circle cx="14.0" cy="42.9" r="1.51"/><circle cx="10.9" cy="38.3" r="0.68"/><circle cx="38.9" cy="50.7" r="1.22"/><circle cx="48.4" cy="22.0" r="0.68"/><circle cx="39.8" cy="48.9" r="0.68"/><circle cx="41.2" cy="48.3" r="0.68"/><circle cx="38.1" cy="52.3" r="0.68"/><circle cx="22.5" cy="12.3" r="1.38"/><circle cx="52.5" cy="34.3" r="0.90"/><circle cx="52.2" cy="38.3" r="0.68"/><circle cx="48.1" cy="45.9" r="0.68"/><circle cx="47.2" cy="45.1" r="1.34"/><circle cx="13.0" cy="37.2" r="1.50"/><circle cx="47.3" cy="16.4" r="0.68"/><circle cx="38.1" cy="12.1" r="0.68"/><circle cx="14.5" cy="43.7" r="0.68"/><circle cx="28.1" cy="10.9" r="1.42"/><circle cx="52.5" cy="28.9" r="0.76"/><circle cx="27.0" cy="11.8" r="1.22"/><circle cx="45.0" cy="16.2" r="1.00"/><circle cx="11.9" cy="35.6" r="1.44"/><circle cx="50.0" cy="40.1" r="0.99"/><circle cx="14.6" cy="20.8" r="0.68"/><circle cx="27.0" cy="11.2" r="0.68"/><circle cx="17.8" cy="46.4" r="0.68"/><circle cx="50.7" cy="41.7" r="0.75"/><circle cx="53.4" cy="29.6" r="1.43"/><circle cx="34.3" cy="10.9" r="0.68"/><circle cx="49.9" cy="22.3" r="0.68"/><circle cx="11.9" cy="25.2" r="0.68"/><circle cx="25.1" cy="11.2" r="0.68"/><circle cx="40.7" cy="13.0" r="1.55"/></g>
          </g>
        </g>
        <g class="os-cheer" stroke-width="3.8">
          <path d="M17 44L4 36M29 29L22 15M52 14L51 3"/>
          <path d="M114 12Q114 24 103 25Q115 25 116 36Q117 25 128 23Q116 23 114 12Z"/>
          <path d="M317 18L313 6M330 16L337 2M344 23L357 16"/>
        </g>
        <g class="os-installed" transform="translate(124 69) skewX(-6) scale(1.41 1.82)" stroke-width="2.45" filter="url(#os-rough)">
          ${[..."Installed!"].map((ch, i, word) => {
            const x = word.slice(0,i).reduce((offset,c)=>offset+(widths[c]??20),0);
            return `<path transform="translate(${x} ${.5*Math.sin(i*5.5)}) rotate(${1.5*Math.sin(i*3.75)})" d="${print[ch]}"/>`;
          }).join("")}
        </g>
      </g>
    </g>
  </svg>`;
  var section = document.createElement("section");
  section.id = "violet-os";
  section.setAttribute("aria-labelledby", "os-heading");
  section.innerHTML = `
  <svg class="os-mark" role="img" aria-label="Independent of Android, Linux and iOS" viewBox="0 0 152 150">
    <defs>
      <mask id="os-cut" maskUnits="userSpaceOnUse" x="-10" y="-10" width="175" height="175">
        <path fill="white" stroke="none" d="M-10 -10H165V165H-10Z"/>
        <path class="os-bar" stroke="black" stroke-width="17" d="${slash}"/>
      </mask>
      <mask id="os-bite" maskUnits="userSpaceOnUse" x="0" y="0" width="152" height="150">
        <path fill="white" stroke="none" d="M0 0H152V150H0Z"/>
        <path class="os-core" transform="translate(35 0)" fill="black" stroke="none" d="M130 50C93 58 95 89 126 95L144 88L140 53Z"/>
      </mask>
      <clipPath id="os-feathers"><circle class="os-iris" cx="69" cy="14" r="0"/></clipPath>
    </defs>
    <g filter="url(#os-rough)">
      <g class="os-loop">
        <path stroke-width="6" d="M76 9C112 6 143 36 143 75C144 111 115 141 78 141C38 143 9 115 10 75C10 37 41 8 79 9Z"/>
        <path stroke-width="2" d="M9 91C-2 44 32 3 78 5M139 107Q128 134 93 144"/>
      </g>
      <g mask="url(#os-cut)">
        <g class="os-pose" transform="rotate(-6 76 75)" stroke-width="3.2">
          <g class="os-droid">
            <path class="os-aerial" d="M57 39L48 23M94 39L102 24"/>
            <path class="os-solid" d="M98 99L98 119C98 130 83 130 83 119L83 99ZM67 100L67 120C67 130 53 129 53 120L53 100Z"/>
            <path class="os-arm os-solid" d="M34 72L34 98C34 109 21 108 21 99L21 73C20 62 34 61 34 72Z"/>
            <path class="os-arm os-solid" d="M117 72C117 61 131 63 131 73L131 97C132 109 117 109 117 98Z"/>
          </g>
          <g mask="url(#os-bite)">
            <path class="os-face" d="${outline(0)}"/>
            <path class="os-shade os-board" clip-path="url(#os-feathers)"/>
            <path class="os-droid os-board" d="M33 61L116 60L116 66L34 67Z"/>
            <path class="os-eyes os-board" d="M59 45C65 45 65 54 59 54C54 54 54 45 59 45M92 45C98 44 99 54 92 54C87 54 86 45 92 45"/>
          </g>
          <g class="os-tux" visibility="hidden">
            <path class="os-chest os-solid" d="M56 69Q63 59 75 61C97 58 116 108 92 115C60 126 29 108 56 69Z"/>
            <g class="os-eyes">
              <path class="os-solid" d="M64 35C53 34 54 57 65 55C75 56 75 36 64 35ZM84 34C73 34 72 56 83 55C95 54 96 34 84 34Z"/>
              <path class="os-gaze os-board" d="M66 42C61 42 61 53 66 53C71 53 70 42 66 42M82 41C77 41 76 52 81 52C86 52 87 41 82 41"/>
            </g>
            <path class="os-beak" fill="#354041" d="M57 57Q73 44 90 56Q73 74 57 57Z"/>
            <path d="M40 98L46 82M111 85L117 99"/>
            <path class="os-feet" fill="#354041" d="M28 109L34 100L42 102Q46 90 54 104L62 117Q64 126 54 125L28 119Q21 116 28 109ZM94 107Q104 90 111 102L121 102L124 111Q132 118 122 120L99 125Q83 128 94 107Z"/>
          </g>
          <path class="os-leaf os-solid" visibility="hidden" d="M76 45C74 33 84 21 98 19C99 32 89 45 76 45Z"/>
        </g>
      </g>
      <path class="os-bar" stroke-width="8.2" d="${slash}"/>
      <path class="os-pop" opacity="0" stroke-width="3" d="M8 32L-5 24M20 18L14 6M142 120L156 128M131 133L137 146"/>
      <path class="os-chomp" opacity="0" stroke-width="3" d="M146 66L159 58M151 76L165 77M146 86L156 93"/>
    </g>
  </svg>
  <h2 class="os-title" id="os-heading">
    <span class="ink-label">Violet OS</span>
    <svg viewBox="0 0 413 109" aria-hidden="true">
      <defs>
        <filter id="os-rough" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".37" numOctaves="2" seed="19" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.75" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g filter="url(#os-rough)">
        <path d="M6 9Q14 43 25 83Q41 47 65 5M78 37L72 81M80 17L82 14M123 35C94 33 84 80 111 82C140 86 152 33 121 35M166 5Q154 64 159 82M181 61L220 55C224 26 187 30 181 59C176 82 197 92 219 73M244 17Q229 86 245 82L258 78M227 41L262 39"/>
        <path stroke-width="10.6" d="M322 8C287 2 272 79 304 82C341 91 360 8 322 8ZM405 20C365 -5 340 41 380 47C427 55 380 101 351 74"/>
        <path stroke-width="3.8" d="M3 102Q157 92 285 96Q363 97 410 101Q343 98 258 105"/>
      </g>
    </svg>
  </h2>
  <article class="os-build">
      <h3>VioletOS compiles in seconds.</h3>
      <div class="os-figure os-clock" role="img" aria-label="A ${duration / 1e3}-second countdown illustrating compile time, followed by a Violet phone with its ring and the word Installed!">${timer}</div>
    </article>`;
  section.querySelectorAll(".os-labels span, h3").forEach(letter);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var clamp = (v) => Math.max(0, Math.min(v, 1));
  function ease(t, a, b) {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  function playDrawing(node, length, draw, still = 0) {
    let frame, wake, start, visible = false;
    function play(now) {
      const elapsed = (now - start) % length;
      const delay = draw(elapsed);
      if (delay > 0) wake = setTimeout(() => {
        frame = requestAnimationFrame(play);
      }, delay);
      else frame = requestAnimationFrame(play);
    }
    function reset() {
      cancelAnimationFrame(frame);
      clearTimeout(wake);
      if (!visible || document.hidden || reduce.matches) {
        draw(reduce.matches ? still : 0);
        return;
      }
      start = performance.now();
      play(start);
    }
    new IntersectionObserver(([entry]) => {
      const active = entry.intersectionRatio >= 0.45;
      if (visible !== active) {
        visible = active;
        reset();
      }
    }, { threshold: [0, 0.45] }).observe(node);
    document.addEventListener("visibilitychange", reset);
    reduce.addEventListener("change", reset);
    reset();
    return reset;
  }
  var mark = section.querySelector(".os-mark");
  var part = (name) => mark.querySelector(".os-" + name);
  var pose = part("pose");
  var face = part("face");
  var leaf = part("leaf");
  var bite = part("core");
  var droid = mark.querySelectorAll(".os-droid");
  var tux = part("tux");
  var eyes = mark.querySelectorAll(".os-eyes");
  var arms = mark.querySelectorAll(".os-arm");
  var feet = part("feet");
  var aerial = part("aerial");
  var bars = mark.querySelectorAll(".os-bar");
  var shade = part("shade");
  var iris = part("iris");
  var gaze = part("gaze");
  var chest = part("chest");
  var beak = part("beak");
  var loop = part("loop");
  var burst = part("pop");
  var chomp = part("chomp");
  var angle = [-6, 5, -3];
  function at(node, x, y, sx, sy = sx, turn = 0) {
    node.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + turn + ") scale(" + sx + " " + sy + ") translate(" + -x + " " + -y + ")");
  }
  function showPart(node, amount) {
    node.setAttribute("visibility", amount > 1e-3 ? "visible" : "hidden");
    node.setAttribute("opacity", Math.min(1, amount * 1.6));
  }
  var dwell = 3e3;
  function drawMark(ms) {
    const from = Math.floor(ms / dwell), to = (from + 1) % 3;
    const t = ms % dwell;
    const jump = t - 1880;
    const change = ease(jump, 170, 535);
    const pull = ease(jump, 0, 140) - ease(jump, 140, 255);
    const lift2 = ease(jump, 140, 349) - ease(jump, 349, 557);
    const land = ease(jump, 464, 565) - ease(jump, 565, 750);
    const tail = clamp((jump - 565) / 535);
    const spring = Math.sin(tail * Math.PI * 4) * (1 - tail) ** 2;
    const blink = ease(t, 868, 924) - ease(t, 946, 1028);
    const tilt = angle[from] * (1 - change) + angle[to] * change;
    const width = 1 + 0.04 * pull - 0.055 * lift2 + 0.06 * land - 0.024 * spring;
    const height = 1 - 0.12 * pull + 0.047 * lift2 - 0.135 * land + 0.047 * spring;
    const y = 4 * pull - 6 * lift2 + 5 * land - 2 * spring;
    pose.setAttribute("transform", "translate(76 " + (75 + y) + ") rotate(" + (tilt - 7 * pull + 8 * lift2 - 5 * land + 3 * spring) + ") scale(" + width + " " + height + ") translate(-76 -75)");
    const body = outline(from, to, change);
    face.setAttribute("d", body);
    const detail = (i) => from === i ? 1 - ease(jump, 235, 411) : to === i ? ease(jump, 274, 480) : 0;
    const robot = detail(0), penguin = detail(1), apple = detail(2);
    const eyeSize = from === 0 ? 1 - ease(jump, 302, 400) : to === 0 ? ease(jump, 284, 379) : 0;
    showPart(droid[0], robot);
    showPart(droid[1], robot);
    showPart(eyes[0], eyeSize);
    at(eyes[0], 76, 49, eyeSize, eyeSize * (1 - 0.93 * blink));
    if (robot) {
      const lead = from === 0 ? 1 - ease(jump, 154, 352) : ease(jump, 391, 596);
      at(droid[0], 76, 74, robot, robot);
      at(aerial, 76, 39, 1 - 0.45 * spring, Math.max(0.01, lead + 0.35 * spring));
      arms.forEach((arm, i) => at(arm, i ? 124 : 28, 74, 1, 1, (i ? 1 : -1) * (-9 * pull + 10 * spring)));
    }
    const plumage = from === 1 ? 1 - ease(jump, 208, 406) : to === 1 ? ease(jump, 270, 470) : 0;
    iris.setAttribute("r", 126 * plumage);
    showPart(tux, penguin);
    if (penguin) {
      shade.setAttribute("d", body);
      at(chest, 76, 89, penguin);
      at(beak, 74, 57, penguin);
      const look = ease(t, 427, 590) - ease(t, 881, 980);
      gaze.setAttribute("transform", "translate(" + -2 * look + " 0)");
      const size = Math.min(1, penguin * 1.8);
      at(eyes[1], 76, 45, size, size * (1 - 0.96 * blink));
      at(feet, 76, 112, penguin * (1 + 0.08 * spring), penguin * (1 - 0.19 * spring), 4 * spring);
    }
    const nibble = to === 2 ? ease(jump, 595, 674) : apple;
    bite.setAttribute("transform", "translate(" + 35 * (1 - nibble) + " 0)");
    showPart(leaf, apple);
    if (apple) at(leaf, 76, 45, apple, apple, 28 * spring + 28 * (1 - apple) - 10 * blink);
    const pop = to === 2 ? 0 : ease(jump, 533, 610) - ease(jump, 660, 830);
    burst.setAttribute("opacity", pop);
    at(burst, 76, 75, 0.82 + 0.28 * ease(jump, 516, 828));
    chomp.setAttribute("opacity", to === 2 ? ease(jump, 631, 676) - ease(jump, 734, 865) : 0);
    at(chomp, 125, 76, 0.4 + 0.75 * ease(jump, 624, 863));
    at(loop, 76, 75, 1 + 0.018 * land, 1 - 0.024 * land, 1.9 * spring);
    const bend = 4 * pull - 4 * lift2 + 7 * land - 4 * spring;
    bars.forEach((bar) => bar.setAttribute("d", "M24 117Q78 " + (80 + bend) + " 130 37"));
    if (from === 1 && t < 427) return 427 - t;
    if (from !== 1 && t < 868) return 868 - t;
    if (t >= 1028 && t < 1880) return 1880 - t;
    return 0;
  }
  const fit = .925;
  // The character stays behind the slash. Only the tips of its hands cross
  // the front, at points on the same quadratic used to cut the silhouette.
  function bindStruggle(symbol,cut,kind) {
    const find=name=>symbol.querySelector('.os-'+name)
    const body=find('pose'), rail=find('bar'), gap=cut.querySelector('.os-bar')
    const robot=kind===0
    const eyes=symbol.querySelector(robot?'.os-eyes':'.os-tux .os-eyes')
    const arms=symbol.querySelectorAll('.os-arm')
    const antenna=find('aerial'), pupils=find('gaze'), feet=find('feet')
    const grips=(robot?[.19,.815]:[.23]).map(u=>{
      const paw=document.createElementNS(symbol.namespaceURI,'path')
      paw.setAttribute('d',robot?'M-7 1C-8 -9 6 -10 7 -1L7 3C6 9 -6 10 -7 4Z':'M-10 0Q-3 -11 6 -6Q11 -2 6 5Q0 10 -10 0Z')
      paw.setAttribute('stroke',robot?'#354041':'currentColor')
      paw.setAttribute('fill',robot?'currentColor':'#354041')
      paw.setAttribute('stroke-width',robot?'3.6':'3')
      paw.setAttribute('visibility','hidden')
      symbol.append(paw)
      return {paw,u}
    })
    return t=>{
      // Android braces twice. The penguin glances down, leans and paddles.
      const effort=robot?t:t-95
      const beat=(a,b,c)=>ease(effort,a,b)-ease(effort,b,c)
      const reach=ease(effort,180,485)-ease(effort,1080,1340)
      const wind=beat(125,320,520)
      const push=robot?beat(420,685,913)+.78*beat(845,1025,1190)
                      :beat(415,816,1140)
      const release=robot?1125:1060
      const rebound=beat(release,release+133,release+305)-.32*beat(release+298,release+385,release+535)
      const force=push-.34*rebound
      const x=78+13*force,y=80+19*force
      const curve='M24 117Q'+x+' '+y+' 130 37'
      rail.setAttribute('d',curve)
      gap.setAttribute('d',curve)
      grips.forEach(({paw,u},i)=>{
        const size=ease(effort,353+i*52,482+i*52)-ease(effort,release-74+i*32,release+58+i*32)
        paw.setAttribute('visibility',size>0?'visible':'hidden')
        if (!size) return
        const v=1-u
        const px=24*v*v+2*x*v*u+130*u*u
        const py=117*v*v+2*y*v*u+37*u*u
        paw.setAttribute('transform','translate('+px+' '+py+') rotate(-34) scale('+size+')')
      })

      const close=robot?644:790
      const blink=ease(effort,close,close+58)-ease(effort,close+98,close+168)
      const lean=robot?8*wind-6*push+5*rebound: -10*wind+10*push-7*rebound
      const dx=-3*wind+4*push-3*rebound
      const dy=-4*wind+7*push-5*rebound
      const squeeze=.06*push+.04*wind-.045*rebound
      body.setAttribute('transform','translate('+(76+dx)+' '+(75+dy)+') rotate('+(angle[kind]+lean)+') scale('+(fit*(1-.042*push))+' '+(fit*(1-squeeze))+') translate(-76 -75)')
      at(eyes,76,robot?49:45,1,1-.91*blink)
      if (robot) {
        // The antennae trail the head after the bar springs back.
        const flick=beat(1160,1280,1415)-.5*beat(1415,1500,1630)
        at(antenna,76,39,1+.22*push-.16*flick,1-.17*push-.27*flick,8*flick-7*wind)
        at(arms[0],28,74,1,1-.14*reach,-21*reach)
        arms[1].setAttribute('transform','translate('+(-5*reach)+' '+(-17*reach)+') rotate('+(-13*reach)+' 124 73)')
      } else {
        const look=ease(t,80,260)-ease(t,1140,1350)
        pupils.setAttribute('transform','translate('+(-3*look)+' '+(1.6*look)+')')
        const paddle=beat(432,611,785)-beat(701,846,1050)+.6*beat(981,1124,1290)
        at(feet,76,110,1-.08*push,1-.14*push,-lean+12*paddle)
      }
      return t>=1800 ? 2100-t : 0
    }
  }

  function stackedHeading() {
    const title = section.querySelector("#os-heading");
    title.className = "violet-opening";
    title.querySelector(".ink-label").textContent = "Introducing VioletOS. A brand new operating system. No Android. No Linux.";
    const word = title.querySelector("svg");
    word.classList.add("os-word");
    const defs = mark.querySelector("defs");
    const gestures = [];
    word.prepend(defs);
    const intro = document.createElement("span");
    intro.textContent = "Introducing";
    letter(intro);
    const welcome = intro.querySelector("svg");
    welcome.removeAttribute("style");
    welcome.classList.add("os-welcome");
    word.before(welcome);
    const subtitle = document.createElement("span");
    subtitle.textContent = "A brand new operating system.";
    letter(subtitle);
    const description = subtitle.querySelector("svg");
    description.removeAttribute("style");
    description.classList.add("os-description");
    word.after(description);
    const pair = document.createElement("span");
    pair.className = "os-platforms";
    title.append(pair);
    const lines = [
      {
        name: "android", width: 564,
        strokes: `M170 82Q190 44 213 6Q222 46 231 81M184 57L228 55
        M249 37L244 81C250 48 266 34 278 35Q294 36 284 81
        M345 47C330 19 298 46 303 69C309 98 345 71 355 7Q346 48 344 81
        M374 38L369 82Q381 34 409 36
        M444 35C417 34 405 81 432 82C462 85 472 35 444 35
        M481 37L476 80M484 17L486 13
        M545 45C536 22 502 40 503 65C505 99 544 73 557 6Q548 47 546 82`
      },
      {
        name: "linux", width: 442,
        strokes: `M183 6Q176 40 172 81Q193 78 219 80
        M241 36L235 82M243 17L245 13
        M264 37L259 81C265 49 282 35 296 35Q312 37 300 82
        M327 35C309 99 347 93 366 37Q361 61 360 82
        M389 38Q404 56 429 82M435 34Q413 57 381 82`
      }
    ];
    for (const [i, line] of lines.entries()) {
      drawMark(i * dwell);
      const row = document.createElementNS(word.namespaceURI, "svg");
      row.classList.add("os-" + line.name);
      row.setAttribute("aria-hidden", "true");
      row.setAttribute("viewBox", "0 0 " + line.width + " 91");
      row.innerHTML = '<path filter="url(#os-rough)" d="M6 82Q10 42 15 7Q33 44 55 81Q60 42 69 6 ' + line.strokes + '"/>';
      const symbol = mark.querySelector("g[filter]").cloneNode(true);
      symbol.setAttribute("transform", "translate(72 16) scale(.485)");
      symbol.querySelectorAll('[visibility="hidden"], .os-pop, .os-chomp').forEach((el) => el.remove());
      const cut=i===0?defs.querySelector('#os-cut'):defs.querySelector('#os-cut').cloneNode(true)
      if (i===1) {
        cut.id='os-cut-linux'
        defs.append(cut)
        symbol.querySelector('.os-pose').parentNode.setAttribute('mask','url(#os-cut-linux)')
      }
      gestures.push(bindStruggle(symbol,cut,i))
      row.append(symbol);
      pair.append(row);
    }
    mark.remove();
    gestures.forEach(draw => draw(0));
    // Leave a little stillness between attempts. Reset the previous
    // actor even if a dropped frame or an offscreen reset skips the end.
    let active=-1
    playDrawing(pair,4200,ms=>{
      const current=ms<2100?0:1
      if (active!==current && active>=0) gestures[active](0)
      active=current
      return gestures[current](ms%2100)
    })

  }
  stackedHeading();
  var clock = section.querySelector(".os-clock");
  var digits = clock.querySelectorAll(".os-numbers path");
  var fill = clock.querySelector(".os-fill");
  var readout = clock.querySelector(".os-readout");
  var track = clock.querySelector(".os-track");
  var finish = clock.querySelector(".os-finish");
  var phone = clock.querySelector(".os-phone");
  var phoneRing = clock.querySelector(".os-phone-ring");
  var cheer = clock.querySelector(".os-cheer");
  var pen = clock.querySelectorAll(".os-installed path");
  var strokes = [0, 90, 182, 266, 330, 423, 478, 533, 625, 731, 795];
  var celebration = 2330;
  var previous = "";
  var celebrating = false;
  pen.forEach((path) => {
    path.setAttribute("pathLength", "1");
    path.setAttribute("stroke-dasharray", "1");
  });
  function drawFinish(t) {
    const withdraw = ease(t, 1880, 2230);
    const write = ease(t, 94, 316);
    const land = ease(t, 548, 685) - ease(t, 685, 836);
    const spring = ease(t, 245, 480) - ease(t, 480, 685);
    const settle = ease(t, 692, 798) - ease(t, 798, 935);
    const emerge = ease(t, 218, 418);
    const lift = 12 * spring + 2 * settle;
    const scale = 0.7 + 0.3 * emerge + 0.025 * spring - 0.02 * land;
    phone.setAttribute("transform", `translate(74 ${135-lift}) rotate(${-5*spring+2*land-settle}) scale(${scale}) translate(-74 -135)`);
    const pulse = ease(t, 560, 860) - ease(t, 860, 1200);
    at(phoneRing, 74, 78, .75 + .25 * ease(t, 255, 600) + .12 * pulse);
    cheer.setAttribute("opacity", ease(t, 718, 842) - ease(t, 1240, 1570));
    at(cheer, 176, 96, 0.93 + 0.07 * ease(t, 680, 1005) + 0.04 * ease(t, 1190, 1570));
    pen.forEach((path, i) => {
      const length = clamp((t - 345 - strokes[i]) / (strokes[i + 1] - strokes[i]));
      path.setAttribute("visibility", length ? "visible" : "hidden");
      path.setAttribute("stroke-dashoffset", 1 - length);
    });
    const reenter = ease(t, 2130, celebration);
    const hide = write - reenter;
    readout.setAttribute("opacity", 1 - hide);
    readout.setAttribute("transform", "translate(0 " + (-13 * write * (1 - withdraw) + 10 * (withdraw - reenter)) + ")");
    at(track, 177, 144, 1 - 0.05 * hide, 1 - 0.83 * hide);
    track.setAttribute("opacity", 1 - withdraw + reenter);
    finish.setAttribute("opacity", emerge * (1 - withdraw));
    finish.setAttribute("transform", "translate(0 " + -11 * withdraw + ")");
  }
  const countdownSpeed = 3.6;
  const countdownTime = duration / countdownSpeed;
  function drawCountdown(ms) {
    const end = ms - countdownTime;
    const elapsed = end >= 2130 ? 0 : Math.min(ms * countdownSpeed, duration);
    const value = String(Math.ceil(duration - elapsed)).padStart(5, "0");
    for (let i = 0; i < 5; i++) {
      if (previous[i] !== value[i]) digits[i].setAttribute("d", numerals[value[i]]);
    }
    previous = value;
    fill.setAttribute("stroke-dashoffset", 1 - elapsed / duration);
    if (end >= 0 || celebrating || ms === 0) drawFinish(Math.min(Math.max(0, end) * 1.6, Math.max(1600, end)));
    celebrating = end >= 0;
    if (end >= 1570 && end < 1880) return 1880 - end;
    return 0;
  }
  playDrawing(clock, countdownTime + celebration, drawCountdown, countdownTime + 1280);
  // insert.js
  function insert() {
    const anchor = document.querySelector("#story #open #deploy");
    if (!anchor) return setTimeout(insert, 100);
    anchor.after(section);
    // Draw the underline once, when the visitor reaches the title.
    if (!reduce.matches) {
      const word = section.querySelector(".os-word");
      const reveal = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < 0.65) return;
        word.classList.add("write-underline");
        reveal.disconnect();
      }, {threshold: 0.65});
      reveal.observe(word);
    }
    // Set the width of each line in the same drawing units as the original lettering.
    function writtenLine(text) {
      const line = document.createElement("span");
      line.textContent = text;
      letter(line);
      const svg = line.querySelector("svg");
      svg.removeAttribute("style");
      line.style.setProperty("--units", svg.viewBox.baseVal.width);
      return line;
    }
    const kernel = document.querySelector("#security .kernel-note");
    const proof = document.querySelector("#security .blackboard");
    if (kernel) {
      const block = document.createElement("div");
      block.className = "os-kernel";
      const title = document.createElement("h3");
      title.textContent = "VioletOS is built on seL4.";
      letter(title);
      const sub = document.createElement("p");
      sub.append(document.querySelector("#kernel-caption").content.cloneNode(true));
      block.append(title,sub,kernel);
      section.append(block);
      const parts = document.querySelector("#security .exploded");
      if (parts) {
        parts.setAttribute("aria-label","Violet phone opening into its individual components");
        section.append(parts);
        document.querySelector("#security").classList.add("os-relocated");
      }
      kernel.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;opacity:0";
      kernel.setAttribute("inert","");
      section.append(proof);
      // Retain the original illustration's chip interaction on its new label.
      for (const type of ["pointerenter", "pointerleave"]) {
        block.addEventListener(type, event => kernel.dispatchEvent(new PointerEvent(type,{pointerType:event.pointerType})));
      }
      const ink = sub.querySelector(".writing");
      const bounds = ink.getBBox();
      ink.setAttribute("viewBox", [bounds.x-4, bounds.y-4, bounds.width+8, bounds.height+8].join(" "));
    }
    if (proof) {
      const heading = document.createElement("h3");
      heading.className = "proof-heading";
      heading.setAttribute("aria-label","VioletOS is mathematically verifiable.");
      heading.append(writtenLine("VioletOS is"), " ", writtenLine("mathematically verifiable."));
      const formula = proof.querySelector(".formula");
      formula.setAttribute("aria-label","|O| ≤ 1 and A̅ ∩ P = ∅");
      formula.querySelector(":scope > .note")?.setAttribute("aria-hidden","true");
      formula.before(heading);
      const equation = formula.querySelector(".proof");
      // Leave a visible word space between the two handwritten conditions.
      equation.setAttribute("viewBox", "0 -3 414 72");
      Array.from(equation.children).slice(7).forEach(path => path.setAttribute("transform", "translate(26 0)"));
      proof.id = "verification";
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      let length = 0;
      const strokes = Array.from(equation.querySelectorAll("path"), path => {
        const start = length, size = path.getTotalLength();
        length += size;
        path.setAttribute("pathLength","1");
        path.style.strokeDasharray = "1 1";
        return {path, start, size};
      });
      let pending = false, progress = 0, lastFrame = 0;
      function drawEquation(now = performance.now()) {
        pending = false;
        const y = equation.getBoundingClientRect().top;
        const target = reduced.matches || y < innerHeight * (progress > 0 ? 1 : .94) ? 1 : 0;
        if (!reduced.matches && target > progress && y > -equation.getBoundingClientRect().height) {
          progress = Math.min(target, progress + clamp((now - lastFrame) / 50) * 50 / 710);
          if (progress < target) scheduleEquation();
        } else {
          progress = target;
        }
        lastFrame = now;
        for (const {path,start,size} of strokes) {
          const amount = clamp((progress * length - start) / size);
          path.style.visibility = amount ? "visible" : "hidden";
          path.style.strokeDashoffset = String(1 - amount);
        }
      }
      function scheduleEquation() {
        if (!pending) {pending = true; requestAnimationFrame(drawEquation);}
      }
      addEventListener("scroll", scheduleEquation, {passive:true});
      addEventListener("resize", scheduleEquation);
      reduced.addEventListener("change",scheduleEquation);
      new ResizeObserver(scheduleEquation).observe(section);
      drawEquation();
    }
    const source = document.querySelector("#story #source");
    const github = source?.querySelector(".repo");
    if (github) {
      // Keep the homepage's three animated lines, original code icon and chapter observer.
      source.classList.add("os-source");
      const copy = source.querySelector("#source-heading");
      copy.classList.add("source-copy");
      const title=copy.querySelector("#open-title");
      title.classList.add("open-lines");
      source.setAttribute("aria-labelledby", title.id);
      copy.append(github);
      copy.classList.remove("heading");
      const note = document.createElement("span");
      note.textContent = "Open source on GitHub";
      github.setAttribute("aria-label", note.textContent);
      github.replaceChildren(github.querySelector(".gh-mark"), note, github.querySelector(".repo-ring"));
      const ring = github.querySelector(".repo-ring");
      if (ring) {
        ring.setAttribute("preserveAspectRatio", "none");
        ring.querySelectorAll("path").forEach(path => path.setAttribute("vector-effect", "non-scaling-stroke"));
      }
      section.append(source);
    }
    if (["#violet-os", "#verification", "#source"].includes(location.hash)) {
      const target = document.getElementById(location.hash.slice(1)) || section;
      let stop = false;
      for (let ev of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(ev, () => stop = true, { once: true });
      for (let ms of [0, 350, 1200, 2400]) setTimeout(() => {
        if (stop) return;
        // Show the full explanation below the fixed toolbar when it fits.
        const kernel = section.querySelector(".os-kernel");
        if (target.id === "verification" && kernel && innerWidth < 700 &&
            target.getBoundingClientRect().bottom - kernel.getBoundingClientRect().top < innerHeight - 96) {
          kernel.scrollIntoView({ behavior: "instant", block: "start" });
          return;
        }
        target.scrollIntoView({ behavior: "instant", block: target.id === "verification" ? "center" : "start" });
      }, ms);
    }
  }
  insert();
})();
document.querySelector('#security .exploded')?.setAttribute('aria-label','Violet phone opening into its case, circuitry, battery and display');
