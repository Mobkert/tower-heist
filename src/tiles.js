function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function sky(ctx, w, h, rand) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.75);
  const roll = rand();
  if (roll < 0.22) {
    g.addColorStop(0, "#f0b27a");
    g.addColorStop(0.55, "#f6d7b0");
    g.addColorStop(1, "#d5e4ef");
  } else if (roll < 0.4) {
    g.addColorStop(0, "#8ea0ad");
    g.addColorStop(1, "#e4ebf0");
  } else {
    g.addColorStop(0, "#6eafdf");
    g.addColorStop(0.62, "#d7eefb");
    g.addColorStop(1, "#f4f8fb");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = roll < 0.22 ? "rgba(120, 90, 100, 0.28)" : "rgba(90, 130, 155, 0.28)";
  let x = -8;
  const base = h * 0.58;
  while (x < w) {
    const bw = 22 + rand() * 48;
    const bh = 18 + rand() * 70;
    ctx.fillRect(x, base - bh, bw, bh);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    for (let wy = base - bh + 8; wy < base - 8; wy += 12) {
      for (let wx = x + 6; wx < x + bw - 6; wx += 10) {
        if (rand() > 0.35) ctx.fillRect(wx, wy, 5, 6);
      }
    }
    ctx.fillStyle = roll < 0.22 ? "rgba(120, 90, 100, 0.28)" : "rgba(90, 130, 155, 0.28)";
    x += bw + 4 + rand() * 8;
  }
}

function pavement(ctx, w, h) {
  const g = ctx.createLinearGradient(0, h * 0.62, 0, h);
  g.addColorStop(0, "#d4cfc3");
  g.addColorStop(1, "#b7b1a4");
  ctx.fillStyle = g;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);
  ctx.fillStyle = "#8d867a";
  ctx.fillRect(0, h * 0.66, w, 4);
  ctx.strokeStyle = "rgba(90, 80, 70, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.82);
  ctx.lineTo(w, h * 0.8);
  ctx.moveTo(w * 0.46, h * 0.66);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();
}

function road(ctx, w, h) {
  ctx.fillStyle = "#4e545c";
  ctx.fillRect(0, h * 0.86, w, h * 0.14);
  ctx.fillStyle = "#f2d15a";
  ctx.fillRect(w * 0.1, h * 0.92, w * 0.16, 4);
  ctx.fillRect(w * 0.42, h * 0.92, w * 0.16, 4);
  ctx.fillRect(w * 0.74, h * 0.92, w * 0.16, 4);
}

function backdrop(ctx, w, h, rand) {
  sky(ctx, w, h, rand);
  pavement(ctx, w, h);
  road(ctx, w, h);
}

function lamp(ctx, x, y, r, color, lit) {
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = lit ? color : "#32373c";
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fill();
  }
}

function drawLight(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.34 + rand() * 0.28);
  const top = h * (0.08 + rand() * 0.06);
  const housingW = w * 0.22;
  const housingH = h * 0.52;
  ctx.fillStyle = "#2b3034";
  ctx.fillRect(x - housingW * 0.08, top + housingH * 0.15, housingW * 0.16, h * 0.78);
  shadow(ctx, x, h * 0.9, housingW * 0.7, 10);
  roundRect(ctx, x - housingW / 2, top, housingW, housingH, 12);
  ctx.fillStyle = "#1c2126";
  ctx.fill();
  ctx.strokeStyle = "#3c434a";
  ctx.lineWidth = 3;
  ctx.stroke();
  const lit = (rand() * 3) | 0;
  const colors = ["#ff3b30", "#ffcc00", "#30d158"];
  for (let i = 0; i < 3; i++) {
    const cy = top + housingH * (0.2 + i * 0.3);
    ctx.fillStyle = "#111417";
    ctx.fillRect(x - housingW * 0.42, cy - housingW * 0.22, housingW * 0.84, housingW * 0.12);
    lamp(ctx, x, cy, housingW * 0.26, colors[i], i === lit);
  }
}

function pigeonBody(ctx, cx, cy, s) {
  shadow(ctx, cx, cy + s * 1.05, s * 1.15, s * 0.22);
  ctx.fillStyle = "#8e9398";
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.55, cy + s * 0.05);
  ctx.lineTo(cx - s * 1.2, cy - s * 0.22);
  ctx.lineTo(cx - s * 1.05, cy + s * 0.2);
  ctx.lineTo(cx - s * 1.25, cy + s * 0.38);
  ctx.lineTo(cx - s * 0.5, cy + s * 0.32);
  ctx.fill();

  const body = ctx.createLinearGradient(cx, cy - s, cx, cy + s);
  body.addColorStop(0, "#d5d8da");
  body.addColorStop(0.4, "#a8aeb3");
  body.addColorStop(1, "#6a7076");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.12, s * 0.92, s * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#7d848b";
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.02, cy + s * 0.1, s * 0.55, s * 0.34, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 46, 52, 0.35)";
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.02, cy + s * 0.08, s * 0.36, s * 0.18, -0.45, 0.4, 2.5);
  ctx.stroke();

  ctx.fillStyle = "#c5c9cc";
  ctx.beginPath();
  ctx.arc(cx + s * 0.72, cy - s * 0.28, s * 0.36, 0, Math.PI * 2);
  ctx.fill();

  const neck = ctx.createLinearGradient(cx + s * 0.3, cy - s * 0.3, cx + s * 0.85, cy + s * 0.15);
  neck.addColorStop(0, "#3f8f78");
  neck.addColorStop(0.55, "#7464a8");
  neck.addColorStop(1, "#8b949a");
  ctx.fillStyle = neck;
  ctx.beginPath();
  ctx.ellipse(cx + s * 0.42, cy - s * 0.02, s * 0.26, s * 0.32, 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e07a2f";
  ctx.beginPath();
  ctx.moveTo(cx + s * 1.0, cy - s * 0.34);
  ctx.lineTo(cx + s * 1.42, cy - s * 0.18);
  ctx.lineTo(cx + s * 1.0, cy - s * 0.1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(cx + s * 0.84, cy - s * 0.36, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(cx + s * 0.87, cy - s * 0.36, s * 0.048, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e28b98";
  ctx.lineWidth = Math.max(2, s * 0.055);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const fx of [cx - s * 0.1, cx + s * 0.32]) {
    ctx.beginPath();
    ctx.moveTo(fx, cy + s * 0.62);
    ctx.lineTo(fx, cy + s * 1.02);
    ctx.lineTo(fx - s * 0.16, cy + s * 1.14);
    ctx.moveTo(fx, cy + s * 1.02);
    ctx.lineTo(fx + s * 0.02, cy + s * 1.16);
    ctx.moveTo(fx, cy + s * 1.02);
    ctx.lineTo(fx + s * 0.18, cy + s * 1.12);
    ctx.stroke();
  }
}

function drawPigeon(ctx, w, h, rand) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#e7e2d6");
  g.addColorStop(1, "#b7b09f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(80, 70, 55, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * (0.38 + rand() * 0.08));
  ctx.lineTo(w, h * (0.42 + rand() * 0.08));
  ctx.moveTo(w * (0.3 + rand() * 0.4), 0);
  ctx.lineTo(w * (0.34 + rand() * 0.4), h);
  ctx.stroke();

  ctx.save();
  if (rand() < 0.5) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  const s = w * (0.2 + rand() * 0.03);
  pigeonBody(ctx, w * (0.48 + rand() * 0.08), h * 0.46, s);
  if (rand() < 0.55) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    pigeonBody(ctx, w * 0.28, h * 0.58, s * 0.62);
    ctx.restore();
  }
  ctx.restore();
}

function drawCar(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const colors = ["#d64545", "#3a6fbf", "#f4f4f4", "#2f3438", "#e0a03a"];
  const body = colors[(rand() * colors.length) | 0];
  const y = h * 0.62;
  const x = w * 0.08;
  const bw = w * 0.84;
  const bh = h * 0.22;
  shadow(ctx, w * 0.5, y + bh + 8, bw * 0.42, 10);
  roundRect(ctx, x, y, bw, bh, 16);
  ctx.fillStyle = body;
  ctx.fill();
  roundRect(ctx, x + bw * 0.22, y - bh * 0.7, bw * 0.48, bh * 0.78, 12);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.fillStyle = "#b9e4f5";
  roundRect(ctx, x + bw * 0.28, y - bh * 0.55, bw * 0.16, bh * 0.5, 4);
  ctx.fill();
  roundRect(ctx, x + bw * 0.48, y - bh * 0.55, bw * 0.16, bh * 0.5, 4);
  ctx.fill();
  const wheel = (wx) => {
    ctx.beginPath();
    ctx.arc(wx, y + bh, bh * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = "#222";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, y + bh, bh * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#d0d4d8";
    ctx.fill();
  };
  wheel(x + bw * 0.24);
  wheel(x + bw * 0.76);
  ctx.fillStyle = body === "#f4f4f4" ? "#222" : "#fff6d0";
  ctx.fillRect(x + bw * 0.9, y + bh * 0.28, bw * 0.06, bh * 0.22);
}

function drawBus(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * 0.06;
  const y = h * 0.48;
  const bw = w * 0.88;
  const bh = h * 0.32;
  shadow(ctx, w * 0.5, y + bh + 6, bw * 0.4, 10);
  roundRect(ctx, x, y, bw, bh, 10);
  ctx.fillStyle = rand() < 0.5 ? "#e2b33a" : "#d3544a";
  ctx.fill();
  ctx.fillStyle = "#9fd8ef";
  const windows = 5;
  const gap = bw * 0.03;
  const ww = (bw * 0.7 - gap * (windows - 1)) / windows;
  for (let i = 0; i < windows; i++) {
    roundRect(ctx, x + bw * 0.22 + i * (ww + gap), y + bh * 0.16, ww, bh * 0.32, 3);
    ctx.fill();
  }
  ctx.fillStyle = "#1d242b";
  roundRect(ctx, x + bw * 0.04, y + bh * 0.18, bw * 0.12, bh * 0.42, 3);
  ctx.fill();
  const wheel = (wx) => {
    ctx.beginPath();
    ctx.arc(wx, y + bh, bh * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#222";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, y + bh, bh * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "#ddd";
    ctx.fill();
  };
  wheel(x + bw * 0.22);
  wheel(x + bw * 0.78);
}

function drawTree(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.4 + rand() * 0.2);
  const ground = h * 0.8;
  shadow(ctx, x, ground, w * 0.22, 12);
  ctx.fillStyle = "#6b4a32";
  roundRect(ctx, x - w * 0.035, h * 0.48, w * 0.07, h * 0.34, 6);
  ctx.fill();
  const greens = ["#2f8a45", "#3ea354", "#23723a"];
  const blobs = [
    [0, -0.02, 0.22],
    [-0.16, 0.08, 0.18],
    [0.16, 0.1, 0.18],
    [0.02, -0.16, 0.16],
  ];
  blobs.forEach((blob, i) => {
    ctx.beginPath();
    ctx.arc(x + w * blob[0], h * 0.4 + h * blob[1], w * blob[2], 0, Math.PI * 2);
    ctx.fillStyle = greens[i % greens.length];
    ctx.fill();
  });
}

function drawHydrant(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.42 + rand() * 0.16);
  const y = h * 0.42;
  shadow(ctx, x, h * 0.84, w * 0.16, 10);
  ctx.fillStyle = "#c62828";
  roundRect(ctx, x - w * 0.11, y + h * 0.28, w * 0.22, h * 0.12, 4);
  ctx.fill();
  roundRect(ctx, x - w * 0.09, y, w * 0.18, h * 0.36, 8);
  ctx.fill();
  ctx.fillStyle = "#dedee2";
  ctx.beginPath();
  ctx.arc(x, y + 4, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, x - w * 0.2, y + h * 0.12, w * 0.12, h * 0.07, 4);
  ctx.fill();
  roundRect(ctx, x + w * 0.08, y + h * 0.12, w * 0.12, h * 0.07, 4);
  ctx.fill();
  ctx.fillStyle = "#ff8a80";
  roundRect(ctx, x - w * 0.03, y + h * 0.08, w * 0.035, h * 0.2, 3);
  ctx.fill();
}

function drawBike(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const y = h * 0.72;
  const x1 = w * 0.28;
  const x2 = w * 0.72;
  const r = w * 0.13;
  shadow(ctx, w * 0.5, y + r, w * 0.36, 10);
  ctx.strokeStyle = "#2a2f34";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const wheel = (x) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  wheel(x1);
  wheel(x2);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(w * 0.48, y);
  ctx.lineTo(w * 0.58, y - r * 1.5);
  ctx.lineTo(x2, y);
  ctx.moveTo(w * 0.48, y);
  ctx.lineTo(w * 0.46, y - r * 1.35);
  ctx.moveTo(w * 0.58, y - r * 1.5);
  ctx.lineTo(w * 0.7, y - r * 1.7);
  ctx.stroke();
  ctx.fillStyle = "#2a2f34";
  roundRect(ctx, w * 0.4, y - r * 1.55, w * 0.1, h * 0.035, 3);
  ctx.fill();
}

function drawStop(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.48 + rand() * 0.08);
  const y = h * 0.36;
  const r = w * 0.2;
  shadow(ctx, x, h * 0.84, r, 10);
  ctx.fillStyle = "#9aa0a6";
  ctx.fillRect(x - 5, y, 10, h * 0.48);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#e53935";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.floor(r * 0.48)}px "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STOP", x, y + 2);
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

function drawCat(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.42 + rand() * 0.12);
  const y = h * 0.58;
  const s = w * 0.16;
  shadow(ctx, x, y + s * 1.7, s * 1.4, 12);
  ctx.fillStyle = "#e08a3c";
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.7, s * 1.05, s * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + s * 0.15, y - s * 0.15, s * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.35, y - s * 0.45);
  ctx.lineTo(x - s * 0.55, y - s * 1.25);
  ctx.lineTo(x + s * 0.05, y - s * 0.55);
  ctx.moveTo(x + s * 0.45, y - s * 0.5);
  ctx.lineTo(x + s * 0.85, y - s * 1.2);
  ctx.lineTo(x + s * 0.7, y - s * 0.35);
  ctx.fill();
  ctx.fillStyle = "#f3c08a";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.15, y + s * 0.15, s * 0.28, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath();
  ctx.arc(x - s * 0.05, y - s * 0.2, s * 0.08, 0, Math.PI * 2);
  ctx.arc(x + s * 0.38, y - s * 0.2, s * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c46a28";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.9, y + s * 0.9);
  ctx.quadraticCurveTo(x - s * 1.5, y + s * 0.1, x - s * 0.7, y - s * 0.2);
  ctx.stroke();
}

function drawMailbox(ctx, w, h, rand) {
  backdrop(ctx, w, h, rand);
  const x = w * (0.46 + rand() * 0.1);
  const y = h * 0.4;
  shadow(ctx, x, h * 0.84, w * 0.16, 10);
  ctx.fillStyle = "#8d8f92";
  ctx.fillRect(x - 6, y + h * 0.12, 12, h * 0.42);
  roundRect(ctx, x - w * 0.16, y, w * 0.32, h * 0.2, 8);
  ctx.fillStyle = "#3a6fbf";
  ctx.fill();
  ctx.fillStyle = "#f2d15a";
  ctx.fillRect(x + w * 0.12, y + 8, 8, h * 0.08);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - w * 0.08, y + h * 0.08, w * 0.16, 6);
}

const DRAW = {
  light: drawLight,
  pigeon: drawPigeon,
  car: drawCar,
  bus: drawBus,
  tree: drawTree,
  hydrant: drawHydrant,
  bike: drawBike,
  stop: drawStop,
  cat: drawCat,
  mailbox: drawMailbox,
};

export function drawTile(ctx, kind, seed, w, h) {
  const rand = rng(seed);
  ctx.clearRect(0, 0, w, h);
  const draw = DRAW[kind] || drawTree;
  ctx.save();
  draw(ctx, w, h, rand);
  ctx.restore();
}
