const GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789Z".split(
  ""
);

const FONT = '"DotGothic16", "MS Gothic", monospace';

function pick() {
  return GLYPHS[(Math.random() * GLYPHS.length) | 0];
}

export function startMatrix(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let width = 0;
  let height = 0;
  let dpr = 1;
  let fontSize = 18;
  let pitch = 18;
  let columns = [];
  let running = true;
  let tone = "green";
  let last = performance.now();
  let raf = 0;

  function glyphColor(hot) {
    if (tone === "red") return hot ? "#ff7a72" : "#e01212";
    if (tone === "blue") return hot ? "#7eb6ff" : "#1f6fe0";
    return hot ? "#7dffa6" : "#14e060";
  }

  function trailColor(fade) {
    const alpha = 0.25 + fade * 0.75;
    if (tone === "red") {
      const r = Math.floor(70 + 170 * fade);
      return `rgba(${r}, ${Math.floor(16 + 18 * fade)}, ${Math.floor(14 + 14 * fade)}, ${alpha})`;
    }
    if (tone === "blue") {
      const b = Math.floor(80 + 160 * fade);
      return `rgba(${Math.floor(16 + 24 * fade)}, ${Math.floor(50 + 80 * fade)}, ${b}, ${alpha})`;
    }
    const g = Math.floor(40 + 180 * fade);
    return `rgba(0, ${g}, ${Math.floor(50 + 40 * fade)}, ${alpha})`;
  }

  function recolor() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const bright = Math.max(data[i], data[i + 1], data[i + 2]);
      if (tone === "red") {
        data[i] = bright;
        data[i + 1] = Math.floor(bright * 0.16);
        data[i + 2] = Math.floor(bright * 0.12);
      } else if (tone === "blue") {
        data[i] = Math.floor(bright * 0.22);
        data[i + 1] = Math.floor(bright * 0.5);
        data[i + 2] = bright;
      } else {
        data[i] = Math.floor(bright * 0.18);
        data[i + 1] = bright;
        data[i + 2] = Math.floor(bright * 0.42);
      }
    }
    ctx.putImageData(image, 0, 0);
    ctx.restore();
  }

  function measurePitch() {
    ctx.font = `${fontSize}px ${FONT}`;
    let widest = fontSize;
    const sample = ["M", "8", "ア", "ン", "ワ", "Z"];
    for (const ch of sample) {
      widest = Math.max(widest, ctx.measureText(ch).width);
    }
    pitch = Math.ceil(widest + 2);
  }

  function makeColumn(i, scatter) {
    const y = scatter ? Math.random() * height : -Math.random() * height * 0.5;
    return {
      x: i * pitch,
      y,
      row: Math.floor(y / fontSize),
      speed: Math.random() < 0.16 ? 260 + Math.random() * 180 : 80 + Math.random() * 150,
      char: pick(),
      bright: Math.random(),
    };
  }

  function stamp(col, y) {
    if (y < -fontSize || y > height + fontSize) return;
    if (Math.random() < 0.14) col.char = pick();
    const hot = Math.random() < 0.1 || col.bright > 0.92;
    ctx.fillStyle = glyphColor(hot);
    ctx.fillText(col.char, col.x, y);
    col.char = pick();
  }

  function prefill() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${fontSize}px ${FONT}`;
    ctx.textBaseline = "top";
    for (const col of columns) {
      const trail = 8 + ((Math.random() * 16) | 0);
      for (let i = trail; i >= 0; i--) {
        const y = col.row * fontSize - i * fontSize;
        if (y < -fontSize || y > height) continue;
        const fade = 1 - i / (trail + 1);
        ctx.fillStyle = trailColor(fade);
        ctx.fillText(pick(), col.x, y);
      }
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    fontSize = Math.max(16, Math.round(width / 108));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measurePitch();
    const count = Math.ceil(width / pitch) + 1;
    const next = [];
    for (let i = 0; i < count; i++) {
      next.push(columns[i] ?? makeColumn(i, true));
      next[i].x = i * pitch;
    }
    columns = next;
    prefill();
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fade = 1 - Math.exp(-dt * 5.2);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(0, 0, 0, ${fade})`;
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${fontSize}px ${FONT}`;
    ctx.textBaseline = "top";

    for (const col of columns) {
      col.y += col.speed * dt;
      const row = Math.floor(col.y / fontSize);
      while (col.row < row) {
        col.row += 1;
        stamp(col, col.row * fontSize);
        ctx.fillStyle = "#000";
        ctx.fillRect(col.x, (col.row - 7) * fontSize, pitch, fontSize + 1);
      }
      if (col.y > height + fontSize * 4) {
        col.y = -Math.random() * height * 0.45;
        col.row = Math.floor(col.y / fontSize);
        col.speed = Math.random() < 0.16 ? 260 + Math.random() * 180 : 80 + Math.random() * 150;
      }
    }

    raf = requestAnimationFrame(frame);
  }

  function onVisibility() {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
      return;
    }
    if (!running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(frame);

  if (document.fonts) {
    document.fonts.load('16px "DotGothic16"').then(() => {
      if (running) resize();
    });
  }

  return {
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    },
    setTone(next) {
      const toneNext = next === "red" || next === "blue" ? next : "green";
      if (toneNext === tone) return;
      tone = toneNext;
      recolor();
    },
  };
}
