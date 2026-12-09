// Intensity: 0 = off, 1 = normal, 2 = twice as strong (in-between values allowed)
const CONFIG = {
  backgroundRain: 0, //2.0, // falling streaks
  glassRain: 0, //0.3,      // droplets and runnels on the "glass"
  imageMotion: 0.0,    // slow zoom/pan of the background image
  lightning: 0,//2.0,      // lightning frequency
};

const rand = (min, range = 0) => min + Math.random() * range;

// ── Rain ───────────────────────────────────────────

function initRain(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const DRIFT = 1;
  const STREAK_RGB = '218,228,230';
  const BEAD_RGB = '232,240,242';

  let width = 0;
  let height = 0;

  function resize() {
    width = canvas.offsetWidth;
    height = canvas.offsetHeight;
    canvas.width = Math.max(1, width * dpr);
    canvas.height = Math.max(1, height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const createStreak = (randomY) => ({
    x: rand(0, width),
    y: randomY ? rand(0, height) : -16,
    len: rand(14, 26),
    speed: rand(7, 9),
    width: Math.random() < 0.15 ? 1.4 : 0.7,
    alpha: rand(0.05, 0.11),
  });

  const createBead = () => ({ x: rand(0, width), y: rand(0, height), r: rand(1.1, 3) });

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const streakCount = CONFIG.backgroundRain <= 0
    ? 0
    : Math.max(12, Math.round((width * height / 13000) * CONFIG.backgroundRain));
  const beadMax = CONFIG.glassRain <= 0
    ? 0
    : Math.max(6, Math.round((width * height / 34000) * CONFIG.glassRain));

  const streaks = Array.from({ length: streakCount }, () => createStreak(true));
  const beads = Array.from({ length: beadMax }, createBead);
  const runners = [];

  function drawBead({ x, y, r }, elongated) {
    const gradient = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 1.25);
    gradient.addColorStop(0, `rgba(${BEAD_RGB},0.4)`);
    gradient.addColorStop(0.6, `rgba(${BEAD_RGB},0.1)`);
    gradient.addColorStop(1, `rgba(${BEAD_RGB},0)`);

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, elongated ? r * 1.5 : r, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${BEAD_RGB},0.5)`;
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.4, Math.max(0.4, r * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  function updateStreak(s) {
    ctx.strokeStyle = `rgba(${STREAK_RGB},${s.alpha})`;
    ctx.lineWidth = s.width;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - DRIFT, s.y - s.len);
    ctx.stroke();

    s.y += s.speed;
    s.x += DRIFT * 0.32;
    if (s.y - s.len > height) {
      s.y = -16;
      s.x = rand(0, width);
    }
  }

  function spawnRunner() {
    if (Math.random() >= 0.035 || runners.length >= 5 || !beads.length) return;
    const bead = beads[Math.floor(Math.random() * beads.length)];
    runners.push({ x: bead.x, y: bead.y, r: bead.r + 1.3, vy: rand(0.4, 0.6) });
  }

  function updateRunner(runner, index) {
    runner.vy += 0.05;
    runner.y += runner.vy;

    if (Math.random() < 0.35) {
      beads.push({ x: runner.x + rand(-1, 2), y: runner.y - runner.r, r: rand(0.7, 1) });
    }
    const limit = Math.round(beadMax * 1.8);
    if (beads.length > limit) beads.splice(0, beads.length - limit);

    drawBead(runner, true);
    if (runner.y - runner.r > height) runners.splice(index, 1);
  }

  let frameId = 0;
  function frame() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';

    streaks.forEach(updateStreak);
    beads.forEach((bead) => drawBead(bead, false));

    spawnRunner();
    for (let i = runners.length - 1; i >= 0; i--) updateRunner(runners[i], i);

    frameId = requestAnimationFrame(frame);
  }
  frame();

  return () => {
    cancelAnimationFrame(frameId);
    observer.disconnect();
  };
}

// ── Lightning ──────────────────────────────────────

function flash(el) {
  const setOpacity = (value, ms, easing = 'ease') => {
    el.style.transition = `opacity ${ms}ms ${easing}`;
    el.style.opacity = value;
  };
  const intensity = (min, range) => rand(min, range).toFixed(2);

  el.style.transition = 'none';
  el.style.opacity = '0';

  requestAnimationFrame(() => {
    setOpacity(intensity(0.4, 0.3), 100, 'ease-out');
    setTimeout(() => setOpacity(0, 260, 'ease-in'), 110);
    setTimeout(() => setOpacity(intensity(0.25, 0.25), 70), 250);
    setTimeout(() => setOpacity(0, 620, 'ease-in'), 330);
  });
}

function startLightning(el) {
  if (CONFIG.lightning <= 0) return;

  const schedule = () => {
    const delay = rand(9000, 16000) / CONFIG.lightning;
    setTimeout(() => {
      flash(el);
      schedule();
    }, delay);
  };
  schedule();
}

// ── Background motion ──────────────────────────────

function configureImageMotion(img) {
  if (CONFIG.imageMotion <= 0) {
    img.style.animation = 'none';
  } else {
    img.style.setProperty('--ken-duration', `${48 / CONFIG.imageMotion}s`);
  }
}

// ── Init ───────────────────────────────────────────

configureImageMotion(document.getElementById('bg'));
initRain(document.getElementById('rain'));
startLightning(document.getElementById('flash'));
