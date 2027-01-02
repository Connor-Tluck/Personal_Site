document.documentElement.classList.add("js");

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------------------
   Galton board: balls fall through rows of pegs, going left or right at each
   one with equal odds, and pile up into a binomial (bell-shaped) distribution.
   --------------------------------------------------------------------------- */

const ROWS = 11;
const STEP_MS = 230; // time for a ball to travel from one row to the next
const SPAWN_MS = 85;
const MAX_ACTIVE = 90;

const canvas = document.querySelector(".board canvas");
const ctx = canvas.getContext("2d");
const nOutput = document.querySelector(".board-n output");
const styles = getComputedStyle(document.documentElement);
const INK = styles.getPropertyValue("--ink").trim();
const HOT = styles.getPropertyValue("--hot").trim();
const COOL = styles.getPropertyValue("--cool").trim();

const counts = new Array(ROWS + 1).fill(0);
let total = 0;
let balls = [];
let geo = null;
let running = false;
let lastSpawn = 0;
let frame = 0;

// Binomial probabilities for each bin, used to draw the expected curve.
const expected = (() => {
  const out = [];
  let c = 1;
  for (let k = 0; k <= ROWS; k++) {
    out.push(c / 2 ** ROWS);
    c = (c * (ROWS - k)) / (k + 1);
  }
  return out;
})();

function measure() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const histH = h * 0.36;
  const pegTop = 18;
  const pegBottom = h - histH - 26;
  const dy = (pegBottom - pegTop) / (ROWS - 1);
  const dx = Math.min(w / (ROWS + 1.5), dy * 1.5);
  geo = { w, h, histH, pegTop, dy, dx, cx: w / 2, floor: h - 1 };
}

const pegX = (row, i) => geo.cx + (i - row / 2) * geo.dx;
const pegY = (row) => geo.pegTop + row * geo.dy;
const binX = (k) => geo.cx + (k - ROWS / 2) * geo.dx;

function spawn(now) {
  balls.push({ row: -1, k: 0, start: now, nextK: 0 });
}

function land(k) {
  counts[k] += 1;
  total += 1;
}

function barScale() {
  return (geo.histH - 8) / Math.max(24, Math.max(...counts) * 1.08);
}

function draw(now) {
  const { w, h, dx, dy, floor } = geo;
  ctx.clearRect(0, 0, w, h);

  // Pegs
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.28;
  const pegR = Math.max(1.6, dx * 0.055);
  for (let row = 0; row < ROWS; row++) {
    for (let i = 0; i <= row; i++) {
      ctx.beginPath();
      ctx.arc(pegX(row, i), pegY(row), pegR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Histogram
  const scale = barScale();
  const barW = dx * 0.72;
  ctx.fillStyle = INK;
  for (let k = 0; k <= ROWS; k++) {
    const bh = counts[k] * scale;
    ctx.fillRect(binX(k) - barW / 2, floor - bh, barW, bh);
  }

  // Expected curve
  if (total > 0) {
    ctx.strokeStyle = COOL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= ROWS; k++) {
      const y = floor - expected[k] * total * scale;
      if (k === 0) ctx.moveTo(binX(k), y);
      else ctx.lineTo(binX(k), y);
    }
    ctx.stroke();
  }

  // Balls in flight
  ctx.fillStyle = HOT;
  const ballR = Math.max(2.6, dx * 0.12);
  for (const ball of balls) {
    const t = Math.max(0, Math.min(1, (now - ball.start) / STEP_MS));
    let x0, y0, x1, y1;
    if (ball.row < 0) {
      x0 = x1 = geo.cx;
      y0 = pegY(0) - dy;
      y1 = pegY(0) - ballR - pegR;
    } else {
      x0 = pegX(ball.row, ball.k);
      y0 = pegY(ball.row) - ballR - pegR;
      if (ball.row === ROWS - 1) {
        x1 = binX(ball.nextK);
        y1 = floor - counts[ball.nextK] * scale - ballR;
      } else {
        x1 = pegX(ball.row + 1, ball.nextK);
        y1 = pegY(ball.row + 1) - ballR - pegR;
      }
    }
    const x = x0 + (x1 - x0) * t;
    const hop = ball.row < 0 ? 0 : Math.sin(Math.PI * t) * dy * 0.22;
    const y = y0 + (y1 - y0) * t * t - hop * (1 - t);
    ctx.beginPath();
    ctx.arc(x, y, ballR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function advance(now) {
  const still = [];
  for (const ball of balls) {
    if (now - ball.start < STEP_MS) {
      still.push(ball);
      continue;
    }
    if (ball.row === ROWS - 1) {
      land(ball.nextK);
      continue;
    }
    ball.row += 1;
    ball.k = ball.nextK;
    ball.nextK = ball.k + (Math.random() < 0.5 ? 0 : 1);
    ball.start = now;
    still.push(ball);
  }
  balls = still;
}

function tick(now) {
  if (!running) return;
  if (now - lastSpawn > SPAWN_MS && balls.length < MAX_ACTIVE) {
    spawn(now);
    lastSpawn = now;
  }
  advance(now);
  draw(now);
  if (frame++ % 12 === 0) nOutput.textContent = total.toLocaleString("en-US");
  requestAnimationFrame(tick);
}

function settleInstantly(n) {
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let row = 0; row < ROWS; row++) if (Math.random() >= 0.5) k += 1;
    land(k);
  }
  nOutput.textContent = total.toLocaleString("en-US");
}

function drop(n) {
  if (reducedMotion) {
    settleInstantly(n);
    draw(0);
    return;
  }
  const now = performance.now();
  for (let i = 0; i < n; i++) balls.push({ row: -1, k: 0, nextK: 0, start: now + i * 22 });
}

function setRunning(next) {
  if (reducedMotion || next === running) return;
  running = next;
  if (running) requestAnimationFrame(tick);
}

measure();
new ResizeObserver(() => {
  measure();
  if (!running) draw(performance.now());
}).observe(canvas);

canvas.addEventListener("click", () => drop(50));
document.querySelector(".board-drop").addEventListener("click", () => drop(50));

if (reducedMotion) {
  settleInstantly(800);
  draw(0);
} else {
  // Only animate while the board is on screen and the tab is visible.
  let onScreen = false;
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    setRunning(onScreen && !document.hidden);
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    setRunning(onScreen && !document.hidden);
  });
}

/* ---------------------------------------------------------------------------
   About paragraph: words darken one by one as the paragraph scrolls up.
   --------------------------------------------------------------------------- */

const scrub = document.querySelector(".scrub");
if (scrub && !reducedMotion) {
  const words = scrub.textContent.trim().split(/\s+/);
  scrub.setAttribute("aria-label", words.join(" "));
  scrub.innerHTML = words
    .map((word) => `<span class="w" aria-hidden="true">${word.replace(/&/g, "&amp;")}</span>`)
    .join(" ");
  const spans = [...scrub.querySelectorAll(".w")];

  let queued = false;
  const update = () => {
    queued = false;
    const rect = scrub.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the paragraph's top is 88% down the screen, 1 when its bottom reaches 55%.
    const progress = (vh * 0.88 - rect.top) / (rect.height + vh * 0.33);
    const lit = Math.max(0, Math.min(1, progress)) * (spans.length + 2);
    spans.forEach((span, i) => {
      span.style.setProperty("--o", Math.max(0.14, Math.min(1, lit - i)).toFixed(2));
    });
  };
  const request = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
}

/* ---------------------------------------------------------------------------
   Numbers count up once, and role dividers draw in, when they come into view.
   --------------------------------------------------------------------------- */

const onceVisible = (elements, callback, threshold) => {
  if (!("IntersectionObserver" in window)) {
    elements.forEach(callback);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        callback(entry.target);
      });
    },
    { threshold }
  );
  elements.forEach((el) => observer.observe(el));
};

onceVisible([...document.querySelectorAll(".role")], (el) => el.classList.add("in"), 0.15);

if (!reducedMotion) {
  const counters = [...document.querySelectorAll("[data-count]")];
  counters.forEach((el) => (el.textContent = "0"));
  onceVisible(
    counters,
    (el) => {
      const target = Number(el.dataset.count);
      const duration = 900 + Math.min(700, target);
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        el.textContent = Math.round(target * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    0.6
  );
}
