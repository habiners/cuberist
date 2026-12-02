
"use strict";

const cases = {
  Cross: [
    ["Four-edge cross", "F2 R2 B2 L2", "Solve the four bottom edges and match the side centers. Try planning every move before you start."]
  ],
  F2L: [
    ["Right-slot insertion", "R U' R'", "Insert the paired corner and edge in the front-right slot."],
    ["Left-slot insertion", "L' U L", "Insert the paired corner and edge in the front-left slot."],
    ["Right-slot split pair", "U R U' R' U' F' U F", "Bring together the separated front-right corner and edge, then insert."],
    ["Left-slot split pair", "U' L' U L U F U' F'", "Bring together the separated front-left corner and edge, then insert."]
  ],
  "OLL · edges": [
    ["Line", "F R U R' U' F'", "Hold the yellow line horizontally."],
    ["L shape", "f R U R' U' f'", "Match the two upward yellow edge stickers to the diagram."],
    ["Dot", "F R U R' U' F' f R U R' U' f'", "No yellow edge stickers face up. The two edge triggers make a cross."]
  ],
  "OLL · corners": [
    ["Sune · OLL 27", "R U R' U R U2 R'", "One yellow corner faces up. Match its position and the side stickers."],
    ["Anti-Sune · OLL 26", "R U2 R' U' R U' R'", "One yellow corner faces up, with the opposite twist pattern from Sune."],
    ["H · OLL 21", "R U R' U R U' R' U R U2 R'", "No yellow corners face up. Find two opposite pairs of yellow side stickers."],
    ["Pi · OLL 22", "R U2 R2 U' R2 U' R2 U2 R", "No yellow corners face up. Find the one side with two yellow corners."],
    ["Headlights · OLL 23", "R2 D R' U2 R D' R' U2 R'", "Two adjacent yellow corners face up. The other two form headlights."],
    ["T · OLL 24", "r U R' U' r' F R F'", "Two adjacent yellow corners face up. The other yellow stickers face away from each other."],
    ["L · OLL 25", "R U2 R D R' U2 R D' R2", "Two diagonal yellow corners face up."]
  ],
  "PLL · corners": [
    ["T perm", "R U R' U' R' F R2 U' R' U' R U R' F'", "Swap adjacent corners. Hold the matching corner pair on the left."],
    ["Y perm", "F R U' R' U' R U R' F' R U R' U' R' F R F'", "Swap diagonal corners when there is no matching corner pair."]
  ],
  "PLL · edges": [
    ["Ua perm", "M2 U M U2 M' U M2", "Three edges cycle. Hold the solved edge at the back and match the diagram."],
    ["Ub perm", "M2 U' M U2 M' U' M2", "The same three edges cycle in the opposite direction from Ua."],
    ["H perm", "M2 U M2 U2 M2 U M2", "Swap both pairs of opposite edges."],
    ["Z perm", "M2 U M2 U M' U2 M2 U2 M'", "Swap two pairs of adjacent edges. Match the grip shown in the diagram."]
  ]
};

const faces = {
  U: [1, 1, "#ffdc50", "yellow"], D: [1, -1, "#f4f4f5", "white"],
  L: [0, -1, "#fa8b32", "orange"], R: [0, 1, "#ee4e54", "red"],
  F: [2, 1, "#4ecb76", "green"], B: [2, -1, "#4c8ffc", "blue"]
};

function inverse(moves) {
  return moves.split(" ").reverse().map(move => move.endsWith("2") ? move
    : move.endsWith("'") ? move.slice(0, -1) : move + "'").join(" ");
}

function solvedCube() {
  return Object.entries(faces).flatMap(([color, [axis, side]]) =>
    [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => {
      const pos = [a, b];
      pos.splice(axis, 0, side);
      const normal = [0, 0, 0];
      normal[axis] = side;
      return { color, pos, normal };
    })));
}

function rotate(vector, axis, direction) {
  const first = (axis + 1) % 3;
  const second = (axis + 2) % 3;
  [vector[first], vector[second]] = [-direction * vector[second], direction * vector[first]];
}

function describeTurn(move) {
  const face = move[0];
  const [axis, side] = faces[face === "M" ? "L" : face.toUpperCase()];
  const layers = face === "M" ? [0] : face === face.toLowerCase() ? [0, side] : [side];
  const direction = move.endsWith("'") ? side : -side;
  const turns = move.endsWith("2") ? 2 : 1;
  return { axis, layers, direction, turns };
}

function applyMoves(stickers, moves) {
  for (const move of moves.split(" ")) {
    const { axis, layers, direction, turns } = describeTurn(move);
    for (const sticker of stickers) {
      if (!layers.includes(sticker.pos[axis])) continue;
      for (let count = 0; count < turns; count++) {
        rotate(sticker.pos, axis, direction);
        rotate(sticker.normal, axis, direction);
      }
    }
  }
  return stickers;
}

const query = selector => document.querySelector(selector);
const stage = query("#stage");
const caseSelect = query("#case");
const nextCase = query("#next-case");
const newScramble = query("#scramble-next");
const diagram = query("#diagram");
const reveal = query("#reveal");
let currentPage = "solve";
let spaceArmed = false;
let spaceDown = false;

function showDiagram(setup) {
  const stickers = applyMoves(solvedCube(), setup);
  const locations = {
    U: ([x, , z]) => [z, x], D: ([x, , z]) => [-z, x],
    F: ([x, y]) => [-y, x], B: ([x, y]) => [-y, -x],
    L: ([, y, z]) => [-y, z], R: ([, y, z]) => [-y, -z]
  };
  const labels = [];
  diagram.replaceChildren();
  for (const face of ["U", "L", "F", "R", "B", "D"]) {
    const [axis, side] = faces[face];
    const cells = Array(9);
    for (const sticker of stickers.filter(s => s.normal[axis] === side)) {
      const [row, col] = locations[face](sticker.pos);
      cells[(row + 1) * 3 + col + 1] = faces[sticker.color];
    }
    const group = document.createElement("div");
    group.className = "face face-" + face;
    group.setAttribute("aria-hidden", "true");
    for (const [, , hex, color] of cells) {
      const cell = document.createElement("i");
      cell.style.backgroundColor = hex;
      cell.title = color;
      group.append(cell);
    }
    labels.push(face + ": " + cells.map(cell => cell[3]).join(", "));
    diagram.append(group);
  }
  diagram.setAttribute("aria-label", "Cube net, each face read row by row. " + labels.join(". "));
}

const moveNames = {
  U: "Up face", D: "Down face", R: "Right face", L: "Left face",
  F: "Front face", B: "Back face",
  r: "Right two layers", f: "Front two layers", M: "Middle slice (L direction)"
};

function cubeRenderer(canvas, state, move, fixedView = false) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const { axis, layers, direction, turns } = move ? describeTurn(move) : { axis: 0, layers: [], direction: 0, turns: 0 };
  const first = (axis + 1) % 3;
  const second = (axis + 2) % 3;
  const camera = fixedView ? [3, 2.5, 4] : [
    move?.[0] === "L" ? -3 : 3,
    move?.[0] === "D" ? -2.5 : 2.5,
    move?.[0] === "B" ? -4 : 4
  ];
  const normalize = vector => {
    const length = Math.hypot(...vector);
    return vector.map(value => value / length);
  };
  const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
  const view = normalize(camera);
  const right = normalize([view[2], 0, -view[0]]);
  const up = [-view[1] * right[2], view[2] * right[0] - view[0] * right[2], view[1] * right[0]];
  const stickers = state.map(({ color, pos, normal }) => {
    const faceAxis = normal.findIndex(value => value !== 0);
    const side = normal[faceAxis];
    const fill = faces[color][2];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const point = pos.slice();
      point[faceAxis] += side * .5;
      point[(faceAxis + 1) % 3] += a * .49;
      point[(faceAxis + 2) % 3] += b * .49;
      return point;
    });
    return { corners, normal, fill, moving: layers.includes(pos[axis]) };
  });
  function draw(progress) {
    const angle = progress * direction * turns * Math.PI / 2;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    function rotatePreview(vector) {
      const point = vector.slice();
      point[first] = cosine * vector[first] - sine * vector[second];
      point[second] = sine * vector[first] + cosine * vector[second];
      return point;
    }
    const visible = [];
    for (const { corners, normal, fill, moving } of stickers) {
      if (dot(moving ? rotatePreview(normal) : normal, view) <= 0) continue;
      const points = moving ? corners.map(rotatePreview) : corners;
      const depth = points.reduce((sum, point) => sum + dot(point, view), 0) / points.length;
      visible.push({ points, depth, fill, moving });
    }
    visible.sort((a, b) => a.depth - b.depth);
    context.clearRect(0, 0, 320, 240);
    context.lineWidth = 4;
    context.lineJoin = "round";
    context.strokeStyle = "#101310";
    for (const { points, fill, moving } of visible) {
      context.beginPath();
      points.forEach((point, index) => {
        const x = 160 + 46 * dot(point, right);
        const y = 120 - 46 * dot(point, up);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.fillStyle = fill;
      context.globalAlpha = fixedView || moving ? 1 : .48;
      context.fill();
      context.globalAlpha = 1;
      context.stroke();
    }
  }
  return draw;
}

function addTurnPreview(token, tooltip, move) {
  let canvas;
  let frame;
  function play() {
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "turn-preview";
      canvas.width = 320;
      canvas.height = 240;
      tooltip.prepend(canvas);
    }
    cancelAnimationFrame(frame);
    const draw = cubeRenderer(canvas, solvedCube(), move);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(1);
      return;
    }
    draw(0);
    const start = performance.now();
    function animate(now) {
      const progress = Math.min(1, Math.max(0, (now - start - 180) / 600));
      draw(progress * progress * (3 - 2 * progress));
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }
  token.addEventListener("pointerenter", play);
  token.addEventListener("focus", play);
}

function showMoves(element, sequence) {
  element.replaceChildren();
  const tokens = [];
  for (const move of sequence.split(" ")) {
    const description = move.endsWith("2") ? "180°"
      : move.endsWith("'") ? "90° counterclockwise" : "90° clockwise";
    const token = document.createElement("span");
    token.className = "move tooltip-anchor";
    token.tabIndex = 0;
    token.setAttribute("aria-label", move + ", " + moveNames[move[0]] + " " + description);
    token.textContent = move;
    const tooltip = document.createElement("span");
    tooltip.className = "tooltip";
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.textContent = moveNames[move[0]] + " · " + description;
    addTurnPreview(token, tooltip, move);
    token.append(tooltip);
    element.append(token, " ");
    tokens.push(token);
  }
  return tokens;
}
const drillPlayback = {};

function showDrillSequence(id, sequence, initialSetup) {
  drillPlayback[id]?.();
  const notation = query("#" + id);
  const tokens = showMoves(notation, sequence);
  const canvas = query("#" + id + "-cube");
  const button = query("#" + id + "-play");
  const moves = sequence.split(" ");
  const initialState = () => initialSetup ? applyMoves(solvedCube(), initialSetup) : solvedCube();
  let frame;
  let activeToken;
  function highlight(index) {
    activeToken?.classList.remove("current-move");
    activeToken = tokens[index];
    activeToken?.classList.add("current-move");
  }

  function reset() {
    cancelAnimationFrame(frame);
    highlight(-1);
    cubeRenderer(canvas, initialState(), null, true)(0);
    button.textContent = "Play " + id;
  }

  button.onclick = () => {
    reset();
    button.textContent = "Replay " + id;
    const state = initialState();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const turnDuration = reducedMotion ? 500 : 420;
    let index = 0;
    function nextTurn() {
      highlight(index);
      if (index === moves.length) {
        cubeRenderer(canvas, state, null, true)(0);
        return;
      }
      const move = moves[index];
      const draw = cubeRenderer(canvas, state, move, true);
      const start = performance.now();
      function animate(now) {
        const progress = Math.max(0, Math.min(1, (now - start) / turnDuration));
        draw(reducedMotion ? 0 : progress * progress * (3 - 2 * progress));
        if (progress < 1) frame = requestAnimationFrame(animate);
        else {
          applyMoves(state, move);
          index++;
          nextTurn();
        }
      }
      frame = requestAnimationFrame(animate);
    }
    nextTurn();
  };
  drillPlayback[id] = reset;
  reset();
}

function selectedCase() {
  return cases[stage.value][caseSelect.selectedIndex];
}

function showCase() {
  const [name, solution, tip] = selectedCase();
  const setup = inverse(solution);
  const caseLabel = query("#case-label");
  caseLabel.textContent = name;
  const isPermutation = stage.value.startsWith("PLL");
  caseLabel.className = isPermutation ? "tooltip-anchor" : "";
  if (isPermutation) {
    caseLabel.tabIndex = 0;
    caseLabel.setAttribute("aria-describedby", "case-tip");
    const tooltip = document.createElement("span");
    tooltip.className = "tooltip";
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.textContent = tip;
    caseLabel.append(tooltip);
  } else {
    caseLabel.removeAttribute("tabindex");
    caseLabel.removeAttribute("aria-describedby");
  }
  query("#case-tip").textContent = tip;
  showDrillSequence("setup", setup);
  showDrillSequence("solution", solution, setup);
  showDiagram(setup);
  setReveal(false);
  resetDisplay(timers.drills);
  renderResults("drills");
}

function setReveal(visible) {
  if (!visible) drillPlayback.solution?.();
  query("#answer").hidden = !visible;
  reveal.setAttribute("aria-expanded", String(visible));
  reveal.textContent = visible ? "Hide solution" : "Show solution";
}

function scramble() {
  const axes = ["RL", "UD", "FB"];
  const moves = [];
  let lastAxis = -1;
  for (let i = 0; i < 20; i++) {
    const offset = 1 + Math.floor(Math.random() * (i ? 2 : 3));
    lastAxis = (lastAxis + offset) % 3;
    const face = axes[lastAxis][Math.floor(Math.random() * 2)];
    moves.push(face + ["", "'", "2"][Math.floor(Math.random() * 3)]);
  }
  showMoves(query("#scramble"), moves.join(" "));
}

const storageKey = "cuberist.times.v1";
let history = {};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === "object" && !Array.isArray(saved)) history = saved;
} catch {
  query(".footer").textContent = "Browser storage is unavailable. Times last until you close or reload this page.";
}

function format(ms) {
  const hundredths = Math.floor(ms / 10);
  const seconds = Math.floor(hundredths / 100);
  const fraction = String(hundredths % 100).padStart(2, "0");
  return seconds < 60 ? seconds + "." + fraction
    : Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + "." + fraction;
}

function resultKey(mode) {
  return mode === "solve" ? "solve" : "drills:" + stage.value + ":" + selectedCase()[0];
}

function timesFor(key) {
  return Array.isArray(history[key]) ? history[key] : [];
}

function renderResults(mode) {
  const panel = query('[data-results="' + mode + '"]');
  const times = timesFor(resultKey(mode));
  const best = times.length ? Math.min(...times) : null;
  const five = times.slice(0, 5).sort((a, b) => a - b);
  const ao5 = five.length === 5 ? (five[1] + five[2] + five[3]) / 3 : null;
  const stats = panel.querySelector(".stats");
  const list = panel.querySelector(".history");
  stats.replaceChildren();
  list.replaceChildren();
  for (const [label, value] of [["Best", best], ["Ao5", ao5]]) {
    const stat = document.createElement("div");
    stat.className = "stat";
    stat.textContent = label;
    if (label === "Ao5") stat.title = "Average of the latest five with the fastest and slowest removed";
    const metric = document.createElement("strong");
    metric.textContent = value === null ? "—" : format(value);
    stat.append(metric);
    stats.append(stat);
  }
  if (!times.length) {
    const item = document.createElement("li");
    item.className = "empty";
    item.textContent = "No times yet.";
    list.append(item);
  }
  times.slice(0, 12).forEach((ms, index) => {
    const item = document.createElement("li");
    item.textContent = "#" + (times.length - index);
    const value = document.createElement("span");
    value.textContent = format(ms);
    item.append(value);
    list.append(item);
  });
}

const timers = Object.fromEntries(["solve", "drills"].map(mode => {
  const panel = query('[data-timer="' + mode + '"]');
  return [mode, {
    mode, panel, display: panel.querySelector(".clock"), state: panel.querySelector(".state"),
    button: panel.querySelector(".timer-button"), started: null, frame: 0
  }];
}));

function resetDisplay(timer) {
  timer.display.textContent = "0.00";
  timer.state.textContent = "Ready";
}

function toggleTimer(timer) {
  const now = performance.now();
  const running = timer.started === null;
  const isSolve = timer.mode === "solve";
  if (running) {
    timer.started = now;
    timer.display.textContent = "0.00";
    function tick() {
      timer.display.textContent = format(performance.now() - timer.started);
      timer.frame = requestAnimationFrame(tick);
    }
    timer.frame = requestAnimationFrame(tick);
  } else {
    const elapsed = now - timer.started;
    cancelAnimationFrame(timer.frame);
    timer.started = null;
    timer.display.textContent = format(elapsed);
    const key = resultKey(timer.mode);
    history[key] = [elapsed, ...timesFor(key)].slice(0, 1000);
    try {
      localStorage.setItem(storageKey, JSON.stringify(history));
    } catch {
      query(".footer").textContent = "Times are available for this session. The browser could not save them.";
    }
    renderResults(timer.mode);
    if (isSolve) scramble();
  }
  timer.panel.classList.toggle("running", running);
  timer.state.textContent = running ? "Running" : "Saved";
  timer.button.textContent = running ? "Stop timer" : isSolve ? "Start timer" : "Start drill";
  const controls = isSolve ? [newScramble] : [stage, caseSelect, nextCase];
  for (const control of controls) control.disabled = running;
}

function route() {
  const hash = window.location.hash.slice(1);
  currentPage = ["solve", "drills", "guide", "notation"].includes(hash) ? hash : "solve";
  if (spaceArmed) {
    for (const timer of Object.values(timers)) {
      if (timer.state.textContent === "Release to start") timer.state.textContent = "Ready";
    }
  }
  spaceArmed = false;
  for (const page of document.querySelectorAll("[data-page]")) page.hidden = page.id !== currentPage;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + currentPage) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const timer = timers[currentPage];
  if (!timer || event.target.closest("button:not(.timer-button), select, input, textarea, summary, a, [contenteditable]")) return;
  event.preventDefault();
  if (event.repeat || spaceDown) return;
  spaceDown = true;
  if (timer.started !== null) toggleTimer(timer);
  else {
    spaceArmed = true;
    timer.state.textContent = "Release to start";
  }
});

document.addEventListener("keyup", event => {
  if (event.code !== "Space" || !spaceDown) return;
  event.preventDefault();
  spaceDown = false;
  if (!spaceArmed) return;
  spaceArmed = false;
  const timer = timers[currentPage];
  if (timer?.started === null) toggleTimer(timer);
});

window.addEventListener("blur", () => {
  if (spaceArmed && timers[currentPage]?.started === null) timers[currentPage].state.textContent = "Ready";
  spaceArmed = false;
  spaceDown = false;
});

function fillCases() {
  caseSelect.replaceChildren(...cases[stage.value].map(([name]) => new Option(name)));
  showCase();
}

for (const timer of Object.values(timers)) timer.button.addEventListener("click", () => toggleTimer(timer));
stage.replaceChildren(...Object.keys(cases).map(name => new Option(name)));
stage.addEventListener("change", fillCases);
caseSelect.addEventListener("change", showCase);
nextCase.addEventListener("click", () => {
  if (caseSelect.selectedIndex === caseSelect.length - 1) {
    stage.selectedIndex = (stage.selectedIndex + 1) % stage.length;
    fillCases();
  } else {
    caseSelect.selectedIndex += 1;
    showCase();
  }
});
reveal.addEventListener("click", () => setReveal(query("#answer").hidden));
newScramble.addEventListener("click", scramble);
window.addEventListener("hashchange", route);
stage.value = "OLL · corners";
fillCases();
scramble();
renderResults("solve");
route();
