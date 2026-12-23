/**
 * Studio V6 — Interactive Storybook Controller ("Tặng Em Một Trời Pháo Hoa — 2027")
 * - 5 Chapters · 17 Interactive Pages · Tap-to-Next & Swipe Navigation (ZERO auto-video timer!)
 * - Razor-sharp static <img> illustrations (ZERO underwater UV warp, ZERO depth wobble, ZERO dizziness!)
 * - Calm transparent Three.js WebGL atmosphere overlay (fine snow, 3D fireworks, subtle aurora, cocoa steam)
 * - Direct relative imports (zero importmap, works on root `/`, GitHub Pages subpaths, Safari, WebViews)
 */
import * as THREE from '../vendor/three.module.min.js';
import { CHAPTERS, CARDS, getChapterForCard } from './story.js?v=14';
import { WinterAudioEngine } from './audio.js?v=14';
import { StorybookAtmosphere3D } from './fireworks3d.js?v=14';

const stageFrame = document.getElementById('stage-frame');
const artA = document.getElementById('art-layer-a');
const artB = document.getElementById('art-layer-b');
const chapterVeil = document.getElementById('chapter-veil');
const canvas = document.getElementById('stage-canvas');

const introGate = document.getElementById('intro-gate');
const btnOpenEnvelope = document.getElementById('btn-open-envelope');
const btnOpenCta = document.getElementById('btn-open-cta');
const btnOpenCtaLabel = document.getElementById('btn-open-cta-label');
const introHint = document.getElementById('intro-hint');
const countdownPanel = document.getElementById('countdown-panel');
const countdownLabel = document.getElementById('countdown-label');
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMins = document.getElementById('cd-mins');
const cdSecs = document.getElementById('cd-secs');
const loaderBar = document.getElementById('loader-bar');
const loaderFill = document.getElementById('loader-fill');

const topNav = document.getElementById('top-nav');
const chapterBar = document.getElementById('chapter-bar');
const btnMute = document.getElementById('btn-mute');

const storyStage = document.getElementById('story-stage');
const storyCard = document.getElementById('story-card');
const storyText = document.getElementById('story-text');
const storySub = document.getElementById('story-sub');
const storySig = document.getElementById('story-sig');
const skyHint = document.getElementById('sky-hint');

const bottomNav = document.getElementById('bottom-nav');
const navFirstHint = document.getElementById('nav-first-hint');
const pageCounter = document.getElementById('page-counter');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnNextLabel = document.getElementById('btn-next-label');
const finaleNav = document.getElementById('finale-nav');
const btnFirework = document.getElementById('btn-firework');
const btnReplay = document.getElementById('btn-replay');

// ==================== TRANSPARENT CALM WEBGL OVERLAY (FAIL-SAFE!) ====================
let renderer = null;
let scene = null;
let camera = null;
let atmo = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'default',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-0.462, 0.462, 1, -1, 0.01, 10);
  camera.position.z = 2;
} catch {
  renderer = null;
  canvas.style.display = 'none';
}

const audio = new WinterAudioEngine();
audio.preloadYouTube();
if (scene) {
  atmo = new StorybookAtmosphere3D(scene, (name, i) => audio.playSfx(name, i));
}

// ==================== STORYBOOK STATE ====================
const state = {
  isOpened: false,
  pageIndex: 0,
  isTransitioning: false,
  activeArtSlot: 'A',
  currentImageId: null,
  visitedChapters: new Set([1]),
  preloadedImages: 0,
  failedImages: 0,
  totalUniqueImages: 0,
};

let aspect = 0.462;
let ambientTime = 0;
let lastFrameMs = performance.now();
let lastNavMs = 0;
let lastFireworkTapMs = 0;

function resize() {
  const r = stageFrame.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width));
  const h = Math.max(1, Math.round(r.height));
  aspect = Math.max(0.35, w / h);
  if (camera && renderer) {
    camera.left = -aspect;
    camera.right = aspect;
    camera.top = 1;
    camera.bottom = -1;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
}
window.addEventListener('resize', resize);
resize();

// ==================== IMAGE PRELOADER (REAL READY STATE) ====================
const UNIQUE_IMAGES = [...new Set(CARDS.map((c) => c.image))];
state.totalUniqueImages = UNIQUE_IMAGES.length;

const ASSET_VER = '14';
function preloadImage(id) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      state.preloadedImages++;
      resolve(true);
    };
    img.onerror = () => {
      state.failedImages++;
      resolve(false);
    };
    img.src = `./assets/cinema/${id}.jpg?v=${ASSET_VER}`;
  });
}

async function bootAssets() {
  const total = UNIQUE_IMAGES.length;
  let done = 0;
  const tickProg = () => {
    done++;
    loaderFill.style.width = `${Math.round(10 + (done / total) * 90)}%`;
  };

  // Load first 3 pages immediately so opening the envelope is crisp & instant
  await Promise.all(UNIQUE_IMAGES.slice(0, 3).map((id) => preloadImage(id).then(tickProg)));
  // Guard against race condition: ONLY seed Page 01 if user has NOT already opened & navigated!
  if (!state.isOpened && !state.currentImageId) {
    artA.src = `./assets/cinema/${CARDS[0].image}.jpg?v=${ASSET_VER}`;
    artA.style.objectPosition = CARDS[0].objectPos || '50% 50%';
    state.currentImageId = CARDS[0].image;
  }

  // Gently stream the rest in background batches of 4
  for (let i = 3; i < UNIQUE_IMAGES.length; i += 4) {
    await Promise.all(UNIQUE_IMAGES.slice(i, i + 4).map((id) => preloadImage(id).then(tickProg)));
  }
  loaderBar.classList.add('is-hidden');
}
bootAssets();

// ==================== PAGE TRANSITION ENGINE ====================
let swapToken = 0;
const pendingSalvoTimeouts = [];

function clearPendingSalvos() {
  while (pendingSalvoTimeouts.length) clearTimeout(pendingSalvoTimeouts.pop());
}

function setArtImage(card, transition, instant = false) {
  if (card.image === state.currentImageId && transition === 'textOnly') {
    return;
  }

  const token = ++swapToken;
  const incoming = state.activeArtSlot === 'A' ? artB : artA;
  const outgoing = state.activeArtSlot === 'A' ? artA : artB;
  const isMatch = transition === 'matchCut';

  incoming.classList.toggle('is-match-cut', isMatch);
  outgoing.classList.toggle('is-match-cut', isMatch);
  incoming.style.objectPosition = card.objectPos || '50% 50%';
  incoming.src = `./assets/cinema/${card.image}.jpg?v=${ASSET_VER}`;

  const reveal = () => {
    if (token !== swapToken) return;
    if (instant) {
      chapterVeil.classList.remove('is-flash');
      incoming.style.transition = 'none';
      outgoing.style.transition = 'none';
      incoming.classList.add('is-active');
      outgoing.classList.remove('is-active');
      void incoming.offsetWidth;
      incoming.style.transition = '';
      outgoing.style.transition = '';
    } else if (transition === 'chapterFade') {
      chapterVeil.classList.add('is-flash');
      setTimeout(() => {
        if (token !== swapToken) {
          chapterVeil.classList.remove('is-flash');
          return;
        }
        incoming.classList.add('is-active');
        outgoing.classList.remove('is-active');
        setTimeout(() => chapterVeil.classList.remove('is-flash'), 120);
      }, 150);
    } else {
      chapterVeil.classList.remove('is-flash');
      incoming.classList.add('is-active');
      outgoing.classList.remove('is-active');
    }
    state.activeArtSlot = state.activeArtSlot === 'A' ? 'B' : 'A';
    state.currentImageId = card.image;
  };

  if (instant || !incoming.decode) {
    reveal();
  } else {
    incoming.decode().then(reveal, reveal);
  }
}

function updateChapterBar(card) {
  const ch = getChapterForCard(card);
  state.visitedChapters.add(ch.id);

  for (const btn of chapterBar.querySelectorAll('.chap-tab')) {
    const id = Number(btn.dataset.chapter);
    btn.classList.toggle('is-active', id === ch.id);
    btn.classList.toggle('is-visited', state.visitedChapters.has(id) && id !== ch.id);
  }
}

function updateCardText(card, instant = false) {
  // Synchronous update + non-zero opacity keyframe (NEVER sets opacity: 0 — 100% immune to iOS Safari blank-text bug!)
  const baseClass = `story-card theme-${card.theme}${card.italicAccent ? ' is-italic-accent' : ''}`;
  storyCard.className = baseClass;
  storyText.innerHTML = card.text.replace(/\n/g, '<br>');

  if (card.sub) {
    storySub.textContent = card.sub;
    storySub.classList.remove('is-hidden');
  } else {
    storySub.textContent = '';
    storySub.classList.add('is-hidden');
  }

  if (card.signature) {
    storySig.textContent = card.signature;
    storySig.classList.remove('is-hidden');
  } else {
    storySig.textContent = '';
    storySig.classList.add('is-hidden');
  }

  skyHint.classList.toggle('is-hidden', !card.hintSky);
  if (card.hintSky) skyHint.textContent = `✦ ${card.hintSky}`;

  if (!instant) {
    // Force clean WebKit repaint and play gentle 0.78 -> 1.0 entrance
    void storyCard.offsetWidth;
    storyCard.classList.add('is-entering');
  }
}

function updateBottomNav(card, idx) {
  if (card.isFinale) {
    bottomNav.classList.add('is-hidden');
    finaleNav.classList.remove('is-hidden');
  } else {
    finaleNav.classList.add('is-hidden');
    bottomNav.classList.remove('is-hidden');
    btnPrev.classList.toggle('is-disabled', idx === 0);
    if (pageCounter) pageCounter.textContent = `${idx + 1} / ${CARDS.length}`;
    // Keep the Next button ultra-clean & simple ("Tiếp"), keeping only the 1 iconic 2-word tease on Page 07!
    if (btnNextLabel) {
      btnNextLabel.textContent = card.id === 7 ? 'Còn anh… ♥' : 'Tiếp';
    }
    // Show subtle guidance hint ONLY on Page 01 so user immediately knows how to navigate, then hide!
    if (navFirstHint) {
      navFirstHint.classList.toggle('is-hidden', idx !== 0);
    }
  }
}

function goToPage(targetIdx, opts = {}) {
  const idx = Math.max(0, Math.min(CARDS.length - 1, targetIdx));
  const now = performance.now();
  if (!opts.instant && now - lastNavMs < 160) return;
  lastNavMs = now;

  const prevCard = CARDS[state.pageIndex];
  const card = CARDS[idx];
  const isChapterChange = prevCard && prevCard.chapter !== card.chapter;
  const transition = opts.instant
    ? 'instant'
    : card.transition === 'textOnly' && prevCard?.image === card.image
      ? 'textOnly'
      : isChapterChange
        ? 'chapterFade'
        : card.transition || 'crossfade';

  state.pageIndex = idx;

  setArtImage(card, transition, !!opts.instant);
  updateChapterBar(card);
  updateCardText(card, !!opts.instant);
  updateBottomNav(card, idx);

  // Music mood smoothly follows Chapter + Page 08 intimate ducking
  audio.setMood(card.chapter, card.musicGain ?? 1.0);
  if (!opts.silent) {
    if (card.onEnterSfx) audio.playSfx(card.onEnterSfx, 1.0);
    else audio.playSfx('pageTurn', 0.8);
  }

  // Atmosphere effects (preserve live fireworks during 07→08 matchCut!)
  clearPendingSalvos();
  if (atmo) {
    const keepFw = !!card.preserveEffects && !opts.instant;
    atmo.resetEffects(keepFw);

    if (card.onEnterBurst && !opts.instant && !atmo.reducedMotion) {
      const b = card.onEnterBurst;
      atmo.spawnBurst(b.x, b.y, b.kind, b.count);
    }

    if (card.onEnterSalvo && (!atmo.reducedMotion || opts.instant)) {
      for (const fw of card.onEnterSalvo) {
        atmo.launchFirework(fw.x, fw.y, {
          type: fw.type,
          palette: fw.palette,
          scale: fw.scale,
          instant: !!opts.instant || card.id === 8,
          silent: !!opts.silent,
        });
      }
      if (opts.instant) {
        atmo.prestepFireworks(24, 0.022);
      }
    }
  }
}

// ==================== COUNTDOWN GATE TO LAST DAY OF 2026 (00:00 · 31.12.2026 UTC+7) ====================
const TARGET_UNLOCK_MS = new Date('2026-12-31T00:00:00+07:00').getTime();
const URL_PARAMS = new URLSearchParams(window.location.search);
const PREVIEW_BYPASS = URL_PARAMS.get('preview') === '1';
const DEMO_SECONDS_RAW = Number(URL_PARAMS.get('demo'));
const EFFECTIVE_UNLOCK_MS = PREVIEW_BYPASS
  ? 0
  : Number.isFinite(DEMO_SECONDS_RAW) && DEMO_SECONDS_RAW > 0
    ? Date.now() + Math.min(3600, DEMO_SECONDS_RAW) * 1000
    : TARGET_UNLOCK_MS;

const LOCKED_WHISPERS = [
  'Chưa tới ngày cuối năm đâu em ơi… Đợi thêm chút nữa nhé ♥',
  'Niêm phong sẽ mở đúng 00:00 ngày 31.12.2026 nhé ✦',
  'Món quà của Tú vẫn đang giữ ấm chờ em ngày cuối 2026 ♥',
];

let isTimeLocked = !PREVIEW_BYPASS && Date.now() < EFFECTIVE_UNLOCK_MS;
let whisperIndex = 0;
let whisperResetTimer = null;
let countdownTimer = null;

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function renderCountdownTick() {
  const remainingMs = Math.max(0, EFFECTIVE_UNLOCK_MS - Date.now());
  const wasLocked = isTimeLocked;
  isTimeLocked = !PREVIEW_BYPASS && remainingMs > 0;

  if (isTimeLocked) {
    const totalSec = Math.ceil(remainingMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    if (cdDays) cdDays.textContent = pad2(days);
    if (cdHours) cdHours.textContent = pad2(hours);
    if (cdMins) cdMins.textContent = pad2(mins);
    if (cdSecs) cdSecs.textContent = pad2(secs);

    countdownPanel?.classList.remove('is-hidden');
    countdownPanel?.classList.toggle('is-imminent', totalSec <= 10);
    btnOpenCta?.classList.add('is-locked');
    btnOpenCta?.setAttribute('aria-disabled', 'true');
    if (btnOpenCtaLabel) btnOpenCtaLabel.textContent = '🔒 Hẹn em 00:00 · 31.12.2026';
  } else {
    // Unlocked (either already >= 01.01.2027 OR just crossed 00:00:00 live!)
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    btnOpenCta?.classList.remove('is-locked');
    btnOpenCta?.removeAttribute('aria-disabled');
    if (btnOpenCtaLabel) btnOpenCtaLabel.textContent = 'Mở thư cùng anh ♥';

    if (wasLocked) {
      // Live midnight unlock celebration!
      if (cdDays) cdDays.textContent = '00';
      if (cdHours) cdHours.textContent = '00';
      if (cdMins) cdMins.textContent = '00';
      if (cdSecs) cdSecs.textContent = '00';
      countdownPanel?.classList.add('is-imminent');
      if (countdownLabel) countdownLabel.textContent = '✦ Ngày cuối 2026 · Đã mở niêm phong ✦';
      btnOpenCta?.classList.add('is-just-unlocked');
      if (introHint) {
        introHint.classList.add('is-whisper');
        introHint.textContent = 'Đến giờ rồi! Chạm vào phong bì để mở quà của Tú nhé ♥';
      }
      audio.playSfx('sparkle', 1.0);
    } else {
      countdownPanel?.classList.add('is-hidden');
    }
  }
}

function handleLockedTap() {
  btnOpenEnvelope.classList.remove('is-sealed-shake');
  btnOpenCta.classList.remove('is-sealed-shake');
  void btnOpenEnvelope.offsetWidth;
  btnOpenEnvelope.classList.add('is-sealed-shake');
  btnOpenCta.classList.add('is-sealed-shake');

  if (introHint) {
    introHint.classList.add('is-whisper');
    introHint.textContent = LOCKED_WHISPERS[whisperIndex % LOCKED_WHISPERS.length];
    whisperIndex++;
    clearTimeout(whisperResetTimer);
    whisperResetTimer = setTimeout(() => {
      if (isTimeLocked && introHint) {
        introHint.classList.remove('is-whisper');
        introHint.textContent = 'Đeo tai nghe nhé. Hẹn em ngày cuối cùng của 2026.';
      }
    }, 3200);
  }
}

renderCountdownTick();
if (isTimeLocked) {
  if (introHint) introHint.textContent = 'Đeo tai nghe nhé. Hẹn em ngày cuối cùng của 2026.';
  countdownTimer = setInterval(renderCountdownTick, 250);
}

// ==================== OPEN ENVELOPE & USER INTERACTIONS ====================
function openStorybook() {
  if (state.isOpened) return;
  if (isTimeLocked) {
    handleLockedTap();
    return;
  }
  state.isOpened = true;
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  audio.unlock();
  audio.playSfx('envelopeOpen', 1.0);
  introGate.classList.add('is-opening');
  topNav.classList.remove('is-hidden');
  storyStage.classList.remove('is-hidden');
  goToPage(0, { instant: true, silent: true });
  audio.setMood(1, 1.0);
  setTimeout(() => introGate.classList.add('is-hidden'), 560);
}

btnOpenEnvelope.addEventListener('click', openStorybook);
btnOpenCta.addEventListener('click', openStorybook);

btnNext.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensurePlaying();
  if (state.pageIndex < CARDS.length - 1) goToPage(state.pageIndex + 1);
});

btnPrev.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensurePlaying();
  if (state.pageIndex > 0) goToPage(state.pageIndex - 1);
});

btnFirework.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensurePlaying();
  if (!atmo) return;
  const types = ['willow', 'heart', 'chrysanthemum'];
  const pals = ['gold', 'peach', 'festive', 'cyan'];
  for (let i = 0; i < 3; i++) {
    const tid = setTimeout(() => {
      atmo.launchFirework(0.22 + i * 0.28 + (Math.random() - 0.5) * 0.08, 0.24 + Math.random() * 0.14, {
        type: types[Math.floor(Math.random() * types.length)],
        palette: pals[Math.floor(Math.random() * pals.length)],
        scale: 1.08,
      });
    }, i * 210);
    pendingSalvoTimeouts.push(tid);
  }
});

btnReplay.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensurePlaying();
  goToPage(0);
});

btnMute.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!audio.started) audio.unlock();
  const muted = audio.toggleMute();
  btnMute.classList.toggle('is-muted', muted);
});

chapterBar.addEventListener('click', (e) => {
  const tab = e.target.closest('.chap-tab');
  if (!tab) return;
  e.stopPropagation();
  audio.ensurePlaying();
  const chId = Number(tab.dataset.chapter);
  const ch = CHAPTERS.find((c) => c.id === chId);
  if (ch) goToPage(ch.startPage);
});

// ==================== SWIPE NAVIGATION & SKY FIREWORK TAP ====================
let ptrDown = null;

stageFrame.addEventListener('pointerdown', (e) => {
  if (!state.isOpened || ptrDown) return;
  if (e.target.closest('.top-nav') || e.target.closest('.bottom-nav') || e.target.closest('.intro-gate')) return;
  ptrDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
});

stageFrame.addEventListener('pointercancel', () => {
  ptrDown = null;
});

stageFrame.addEventListener('pointerup', (e) => {
  if (!ptrDown || ptrDown.id !== e.pointerId || !state.isOpened) return;
  const dx = e.clientX - ptrDown.x;
  const dy = e.clientY - ptrDown.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const dt = performance.now() - ptrDown.t;
  ptrDown = null;

  // 1. Clean horizontal swipe (>= 42px, ratio >= 1.25x) -> Prev / Next page (snappy one-thumb mobile swipe!)
  if (absX >= 42 && absX >= absY * 1.25) {
    audio.ensurePlaying();
    if (dx < 0 && state.pageIndex < CARDS.length - 1) {
      goToPage(state.pageIndex + 1);
    } else if (dx > 0 && state.pageIndex > 0) {
      goToPage(state.pageIndex - 1);
    }
    return;
  }

  // 2. Clean tap on upper sky (<= 46% height, cleanly above heads!) during Firework pages (06, 07, 08, 17)
  const card = CARDS[state.pageIndex];
  if (atmo && card?.tapSkyFirework && absX <= 12 && absY <= 12 && dt <= 320) {
    const now = performance.now();
    if (now - lastFireworkTapMs < 320) return;
    const r = stageFrame.getBoundingClientRect();
    const xFrac = (e.clientX - r.left) / Math.max(1, r.width);
    const yFrac = (e.clientY - r.top) / Math.max(1, r.height);
    if (yFrac <= 0.46) {
      lastFireworkTapMs = now;
      audio.unlock();
      const types = ['willow', 'heart', 'chrysanthemum'];
      const pals = ['gold', 'peach', 'cyan', 'festive'];
      atmo.launchFirework(xFrac, yFrac, {
        type: types[Math.floor(Math.random() * types.length)],
        palette: pals[Math.floor(Math.random() * pals.length)],
        scale: 1.05,
      });
    }
  }
});

// Keyboard shortcuts for desktop preview (preventDefault on Space to avoid double-triggering focused buttons!)
window.addEventListener('keydown', (e) => {
  if (!state.isOpened) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openStorybook();
    }
    return;
  }
  if (e.key === 'ArrowRight' || e.key === ' ') {
    if (e.key === ' ') e.preventDefault();
    if (state.pageIndex < CARDS.length - 1) goToPage(state.pageIndex + 1);
  } else if (e.key === 'ArrowLeft') {
    if (state.pageIndex > 0) goToPage(state.pageIndex - 1);
  }
});

canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => resize());

// ==================== CALM 60FPS ATMOSPHERE RENDER LOOP ====================
function tick(nowMs) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
  lastFrameMs = nowMs;
  ambientTime += dt;

  if (state.isOpened) {
    audio.update(dt);
    if (renderer && scene && camera && atmo) {
      const activeCard = CARDS[state.pageIndex];
      atmo.update(dt, ambientTime, aspect, activeCard);
      renderer.render(scene, camera);
    }
  }
}
requestAnimationFrame(tick);

// ==================== DETERMINISTIC QA HOOK ====================
window.__NY2027_3D = {
  openPage(pageNum1Based) {
    if (!state.isOpened) {
      state.isOpened = true;
      introGate.classList.add('is-hidden');
      topNav.classList.remove('is-hidden');
      storyStage.classList.remove('is-hidden');
    }
    const idx = Math.max(0, Math.min(CARDS.length - 1, pageNum1Based - 1));
    goToPage(idx, { instant: true, silent: true });
    if (renderer && scene && camera && atmo) {
      if (CARDS[idx].mountainStars) atmo.mountainStarAge = 3.0;
      atmo.update(0.02, ambientTime + 0.02, aspect, CARDS[idx]);
      renderer.render(scene, camera);
    }
  },
  getState() {
    const card = CARDS[state.pageIndex];
    return {
      isOpened: state.isOpened,
      pageNumber: state.pageIndex + 1,
      totalPages: CARDS.length,
      chapter: card.chapter,
      image: card.image,
      preloadedImages: state.preloadedImages,
      failedImages: state.failedImages,
      totalUniqueImages: state.totalUniqueImages,
      sparks3D: atmo ? atmo.sparks.length : 0,
      drawCalls: renderer ? renderer.info.render.calls : 0,
      textures: renderer ? renderer.info.memory.textures : 0,
      audio: audio.getAudioStatus(),
      countdown: {
        isTimeLocked,
        remainingMs: Math.max(0, EFFECTIVE_UNLOCK_MS - Date.now()),
        unlockIso: new Date(EFFECTIVE_UNLOCK_MS || TARGET_UNLOCK_MS).toISOString(),
        previewBypass: PREVIEW_BYPASS,
      },
      engine: 'Studio-V11-EuropeanLetter-CountdownGate',
    };
  },
};
