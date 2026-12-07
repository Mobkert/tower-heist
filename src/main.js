import { startMatrix } from "./matrix.js";
import { play, unlockAudio } from "./audio.js";

const BREACH_MS = 10000;
const WELCOME_MS = 4000;
const INIT_MS = 30000;

const BASE = import.meta.env.BASE_URL;

const ROUNDS = {
  light: {
    url: `${BASE}lights.jpg`,
    crop: { x: 0, y: 0, w: 682, h: 1024 },
    cols: 3,
    rows: 3,
    cells: new Set([0, 5]),
  },
  pigeon: {
    url: `${BASE}pigeons.jpg`,
    crop: { x: 30, y: 0, w: 860, h: 682 },
    cols: 4,
    rows: 3,
    cells: new Set([1, 5, 6, 7, 9, 10, 11]),
  },
};

for (const spec of Object.values(ROUNDS)) {
  spec.image = new Image();
  spec.image.src = spec.url;
}
const EXTRA = [
  "handshake complete",
  "clock drift nominal",
  "archive index warm",
  "perimeter sensors idle",
  "relay 4 answering",
  "noise floor steady",
  "local cache warm",
];

const $ = (id) => document.getElementById(id);

let captchaBusy = false;
let round = "light";
let tiles = [];
let flowStarted = false;
let awaitingReady = false;
let loginMisses = 0;
let matrix;

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function show(id) {
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === id);
  });
}

function runMeter(ms, onFrame) {
  return new Promise((resolve) => {
    let start = 0;
    const tick = (now) => {
      if (!start) start = now;
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      onFrame(t);
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

function compact(value) {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function acceptUser(value) {
  return compact(value) === "agentwalter";
}

function acceptSecret(user, pass) {
  return compact(user) === "frauwalter" && compact(pass) === "pinkpanther";
}

function acceptPass(value) {
  const typed = value.trim().replace(/\s+/g, "");
  return (
    typed === "07.12.1978" ||
    typed === "7.12.1978" ||
    typed === "07/12/1978" ||
    typed === "7/12/1978"
  );
}

function acceptCommand(value) {
  return value.trim().toLowerCase().replace(/\s+/g, " ") === "/breach initialize";
}

function acceptReady(value) {
  return value.trim().toLowerCase().replace(/\s+/g, " ") === "/ready";
}

function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function promptFor(kind) {
  return kind === "light"
    ? "Select all squares with traffic lights"
    : "Select all squares with pigeons";
}

function paintTile(canvas, index) {
  const spec = ROUNDS[round];
  const col = index % spec.cols;
  const row = Math.floor(index / spec.cols);
  const cw = Math.floor(spec.crop.w / spec.cols);
  const ch = Math.floor(spec.crop.h / spec.rows);
  canvas.width = cw;
  canvas.height = ch;
  if (!spec.image.complete) return;
  canvas.getContext("2d").drawImage(
    spec.image,
    spec.crop.x + col * cw,
    spec.crop.y + row * ch,
    cw,
    ch,
    0,
    0,
    cw,
    ch
  );
}

function mountGrid() {
  const spec = ROUNDS[round];
  const grid = $("captcha-grid");
  const card = $("human-card");
  grid.replaceChildren();
  grid.classList.toggle("cols-4", spec.cols === 4);
  card.classList.toggle("wide", spec.cols === 4);
  card.classList.toggle("tall", spec.rows === spec.cols && spec.crop.h > spec.crop.w);
  tiles = Array.from({ length: spec.cols * spec.rows }, (_, index) => ({
    kind: spec.cells.has(index) ? round : "empty",
    on: false,
  }));
  if (!spec.image.complete) {
    spec.image.addEventListener(
      "load",
      () => {
        if (ROUNDS[round] === spec) mountGrid();
      },
      { once: true }
    );
  }
  const cw = Math.floor(spec.crop.w / spec.cols);
  const ch = Math.floor(spec.crop.h / spec.rows);
  tiles.forEach((tile, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "picture");
    const canvas = document.createElement("canvas");
    button.style.aspectRatio = `${cw} / ${ch}`;
    paintTile(canvas, index);
    const tick = document.createElement("span");
    tick.className = "tick";
    tick.textContent = "✓";
    button.append(canvas, tick);
    button.addEventListener("click", () => {
      if (captchaBusy) return;
      tile.on = !tile.on;
      button.classList.toggle("selected", tile.on);
      button.setAttribute("aria-pressed", tile.on ? "true" : "false");
      $("captcha-error").textContent = "";
      play("tick");
    });
    grid.append(button);
  });
}

function clearSelection() {
  tiles.forEach((tile) => {
    tile.on = false;
  });
  document.querySelectorAll("#captcha-grid .tile").forEach((button) => {
    button.classList.remove("selected");
    button.setAttribute("aria-pressed", "false");
  });
}

function selectionIsRight() {
  return tiles.every((tile) => (tile.kind === round) === tile.on);
}

async function onVerify() {
  if (captchaBusy) return;
  if (!selectionIsRight()) {
    play("deny");
    $("captcha-error").textContent = "Please try again.";
    $("captcha-note").textContent = "HUMAN CHECK";
    shake($("human-card"));
    clearSelection();
    return;
  }

  captchaBusy = true;
  play("ok");
  $("captcha-error").textContent = "";
  $("captcha-note").textContent = "Checking those pictures...";
  $("captcha-verify").textContent = "VERIFYING...";
  $("captcha-verify").disabled = true;
  $("human-card").classList.add("checking");
  await wait(900);

  if (round === "light") {
    round = "pigeon";
    $("captcha-prompt").textContent = promptFor(round);
    $("captcha-note").textContent = "HUMAN CHECK";
    $("captcha-verify").textContent = "VERIFY";
    $("captcha-verify").disabled = false;
    $("human-card").classList.remove("checking");
    mountGrid();
    captchaBusy = false;
    return;
  }

  await wait(350);
  show("screen-welcome");
  runWelcome();
}

function withCaret(el) {
  el.replaceChildren();
  const text = document.createElement("span");
  text.className = "typed";
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  el.append(text, caret);
  return text;
}

function dropCaret(el) {
  el.querySelector(":scope > .caret")?.remove();
}

async function writeChars(textEl, text, pace, alive, scroller) {
  for (const ch of text) {
    if (alive && !alive()) return;
    textEl.textContent += ch;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    play("key");
    await wait(ch === " " ? pace * 0.65 : pace);
  }
}

async function typeLine(container, text, className) {
  const line = document.createElement("div");
  line.className = className ? `term-line ${className}` : "term-line";
  container.append(line);
  const typed = withCaret(line);
  await writeChars(typed, text, text.length > 40 ? 14 : 18, null, container);
  dropCaret(line);
}

async function typeText(el, text, pace = 72) {
  const typed = withCaret(el);
  await writeChars(typed, text, pace);
  dropCaret(el);
}

function lineWriter() {
  let chain = Promise.resolve();
  return {
    push(container, text, className) {
      chain = chain.then(async () => {
        const line = document.createElement("div");
        if (className) line.className = className;
        container.append(line);
        const typed = withCaret(line);
        await writeChars(typed, text, 36, null, container);
        dropCaret(line);
      });
    },
    finished() {
      return chain;
    },
  };
}

function typeStatus(el, text, token) {
  const id = ++token.current;
  const typed = withCaret(el);
  return (async () => {
    await writeChars(typed, text, 36, () => token.current === id);
    if (token.current === id) dropCaret(el);
  })();
}

async function typeIntro() {
  await typeText($("title-kicker"), "TOWER HEIST", 85);
  await wait(220);
  await typeText($("start-label"), "START HACK", 85);
}

function wireKeyNoise(input) {
  input.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Enter" || event.key === "Tab") return;
    if (event.key.length === 1 || event.key === "Backspace") play("key");
  });
}

async function runBreach() {
  const log = $("load-log");
  log.replaceChildren();
  const marks = [
    [0, "establishing uplink"],
    [0.16, "link established"],
    [0.34, "cipher synced"],
    [0.52, "floor nodes mapped"],
    [0.7, "clearance pending"],
    [0.88, "channel open"],
  ];
  let next = 0;
  const writer = lineWriter();
  await runMeter(BREACH_MS, (t) => {
    $("load-fill").style.transform = `scaleX(${t})`;
    $("load-pct").textContent = `${Math.floor(t * 100)}%`;
    while (next < marks.length && t >= marks[next][0]) {
      writer.push(log, marks[next][1]);
      next += 1;
    }
  });
  await writer.finished();
  $("load-fill").style.transform = "scaleX(1)";
  $("load-pct").textContent = "100%";
  await wait(400);
  show("screen-login");
  setTimeout(() => $("user-input").focus(), 560);
}

async function runWelcome() {
  const marks = [
    [0, "loading workstation"],
    [0.35, "syncing clearance"],
    [0.72, "opening the terminal"],
  ];
  let next = 0;
  const token = { current: 0 };
  let pending = Promise.resolve();
  await runMeter(WELCOME_MS, (t) => {
    $("welcome-fill").style.transform = `scaleX(${t})`;
    while (next < marks.length && t >= marks[next][0]) {
      pending = typeStatus($("welcome-status"), marks[next][1], token);
      next += 1;
    }
  });
  await pending;
  show("screen-terminal");
  runTerminal();
}

async function runTerminal() {
  const log = $("term-log");
  const extras = shuffle([...EXTRA]).slice(0, 2);
  const lines = [
    ["operator fingerprint accepted", ""],
    ["WELCOME, AGENT WALTER", "greet"],
    [extras[0], ""],
    [extras[1], ""],
    ["session is live", ""],
    ["IN THE KITCHEN, INSIDE FRAU WALTER'S FAVORITE ARTISAN MUG", "clue"],
  ];
  for (const [text, className] of lines) {
    await typeLine(log, text, className);
    await wait(240);
  }
  $("term-hint").classList.add("show");
  const input = $("term-input");
  input.disabled = false;
  input.focus();
}

async function startInit() {
  const input = $("term-input");
  input.disabled = true;
  $("term-hint").classList.remove("show");
  $("init-block").classList.add("show");
  const log = $("term-log");
  const marks = [
    [0.04, "initializing"],
    [0.18, "opening a private channel"],
    [0.36, "syncing the floor map"],
    [0.54, "resolving the marker"],
    [0.74, "signal holding"],
    [0.9, "rendering the location"],
  ];
  let next = 0;
  const writer = lineWriter();
  await runMeter(INIT_MS, (t) => {
    $("init-fill").style.transform = `scaleX(${t})`;
    $("init-pct").textContent = `${Math.round(t * 100)}%`;
    while (next < marks.length && t >= marks[next][0]) {
      writer.push(log, marks[next][1], "term-line");
      next += 1;
    }
  });
  await writer.finished();
  $("init-fill").style.transform = "scaleX(1)";
  $("init-pct").textContent = "100%";
  await wait(400);
  await typeLine(log, "ready?", "greet");
  awaitingReady = true;
  const hint = $("term-hint");
  hint.textContent = 'type "/ready" when ready';
  hint.classList.add("show");
  input.disabled = false;
  input.focus();
}

async function runFinale(matrix) {
  await typeText($("finale-kicker"), "LOCATION", 58);
  await typeText($("finale-title"), "YELLOW LEGOS", 78);
  await typeText($("finale-sub"), "marker locked", 58);
  const count = $("countdown");
  for (let n = 3; n >= 0; n -= 1) {
    const started = performance.now();
    count.classList.remove("pop");
    void count.offsetWidth;
    count.classList.add("pop");
    await typeText(count, String(n), 40);
    if (n === 0) {
      matrix.setTone("red");
      document.body.classList.add("alert");
      play("alarm");
      break;
    }
    play("tock");
    await wait(Math.max(0, 1000 - (performance.now() - started)));
  }

  await wait(700);
  $("finale-place").hidden = true;
  $("finale-luck").hidden = false;
  await typeText($("finale-luck"), "GOODLUCK", 78);
  await wait(2000);

  document.body.classList.add("shutoff");
  play("powerdown");
  await wait(800);
  document.body.classList.add("blackout");
  matrix.setTone("green");
  await wait(3000);

  $("finale-luck").hidden = true;
  document.body.classList.remove("alert", "shutoff");
  await wait(40);
  $("finale-done").hidden = false;
  document.body.classList.remove("blackout");
  play("reveal");
  await typeText($("finale-done"), "HACK FINISHED", 72);
}

async function runSecret() {
  matrix.setTone("blue");
  document.body.classList.add("secret");
  play("secret");
  await wait(900);
  $("screen-login").style.transition = "none";
  $("finale-place").hidden = true;
  $("finale-luck").hidden = true;
  $("finale-done").hidden = true;
  $("finale-secret").hidden = false;
  show("screen-reveal");
  await typeText($("finale-secret"), "YOU WERE NEVER SUPPOSED TO FIND THIS", 48);
  await wait(2200);
  document.body.classList.add("shutoff");
  play("powerdown");
  await wait(800);
  document.body.classList.add("blackout");
}

function boot() {
  matrix = startMatrix($("rain"));
  const wake = () => unlockAudio();
  window.addEventListener("pointerdown", wake);
  window.addEventListener("keydown", wake);
  typeIntro();
  wireKeyNoise($("user-input"));
  wireKeyNoise($("pass-input"));
  wireKeyNoise($("term-input"));

  $("start-btn").addEventListener("click", () => {
    if (flowStarted) return;
    flowStarted = true;
    unlockAudio();
    play("start");
    show("screen-load");
    runBreach();
  });

  $("login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const user = $("user-input").value;
    const pass = $("pass-input").value;
    if (acceptSecret(user, pass)) {
      $("login-error").textContent = "";
      event.target.querySelector("button").disabled = true;
      runSecret();
      return;
    }
    if (acceptUser(user) && acceptPass(pass)) {
      play("ok");
      $("login-error").textContent = "";
      round = "light";
      captchaBusy = false;
      $("captcha-prompt").textContent = promptFor(round);
      $("captcha-error").textContent = "";
      $("captcha-note").textContent = "HUMAN CHECK";
      $("captcha-verify").textContent = "VERIFY";
      $("captcha-verify").disabled = false;
      $("human-card").classList.remove("checking");
      mountGrid();
      show("screen-captcha");
      return;
    }
    play("deny");
    loginMisses += 1;
    $("login-error").textContent = "ACCESS DENIED";
    if (loginMisses >= 3) $("login-hint").hidden = false;
    shake($("login-form"));
  });

  $("user-input").addEventListener("input", () => {
    $("login-error").textContent = "";
  });
  $("pass-input").addEventListener("input", () => {
    $("login-error").textContent = "";
  });

  $("captcha-verify").addEventListener("click", onVerify);

  $("term-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("term-input");
    if (input.disabled) return;
    const value = input.value;
    input.value = "";
    if (awaitingReady) {
      if (acceptReady(value)) {
        awaitingReady = false;
        play("reveal");
        input.disabled = true;
        $("term-hint").classList.remove("show");
        show("screen-reveal");
        runFinale(matrix);
        return;
      }
    } else if (acceptCommand(value)) {
      play("ok");
      startInit();
      return;
    }
    play("deny");
    const line = document.createElement("div");
    line.className = "term-line bad";
    line.textContent = "command not recognized";
    const log = $("term-log");
    log.append(line);
    log.scrollTop = log.scrollHeight;
    input.focus();
  });

  $("term-form").addEventListener("click", () => {
    const input = $("term-input");
    if (!input.disabled) input.focus();
  });

  $("term-input").addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (!$("term-input").disabled) $("term-form").requestSubmit();
  });
}

boot();
