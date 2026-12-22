/**
 * Studio V6 — Calm Transparent WebGL Atmosphere Overlay (Three.js, alpha: true)
 * GOLDEN RULE ("Tranh bất động, không khí chuyển động"):
 * - ZERO UV warping, ZERO depth distortion, ZERO bokeh blobs over faces, ZERO dizziness!
 * - Renders ONLY calm, independent air particles above the razor-sharp static <img> artwork:
 *   1. Gentle fine snowflakes (36 delicate small flakes, 1.5–4.5px, calm slow drift)
 *   2. Realistic 100%-round 3D Fireworks in the open upper sky (Willow, Heart, Chrysanthemum, Star)
 *   3. Subtle GLSL Aurora Borealis (10–20% opacity in upper sky ONLY)
 *   4. 1–3 warm slow-drifting golden Sky Lanterns in upper sky (Act IV Y-Fork & Finale)
 *   5. Delicate low-opacity hot cocoa steam wisps (Act III café only)
 *   6. 10 softly twinkling golden star-glints along the Mountain 2026 ridge (Page 16)
 */
import * as THREE from '../vendor/three.module.min.js';

const PALETTES = {
  gold: ['#fff9df', '#ffe082', '#ffb74d', '#ffd54f', '#ff9e40'],
  peach: ['#fff1f4', '#ff9eb5', '#ffd285', '#ff7597', '#ffe2b8'],
  cyan: ['#f0ffff', '#7be8ff', '#a8c8ff', '#ffe28a', '#b69cff'],
  festive: ['#fff8e0', '#ffd468', '#ff82a9', '#7be8ff', '#7bf0a8', '#c69cff'],
};

// Coordinates of the 10 golden trail stars on `15_mountain_2026` (normalized xFrac, yFrac from top)
const MOUNTAIN_STAR_COORDS = [
  [0.54, 0.86],
  [0.62, 0.81],
  [0.46, 0.77],
  [0.35, 0.71],
  [0.47, 0.67],
  [0.59, 0.63],
  [0.66, 0.58],
  [0.57, 0.54],
  [0.50, 0.51],
  [0.52, 0.48],
];

function makeRadialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLanternTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d');
  const halo = ctx.createRadialGradient(64, 82, 6, 64, 82, 58);
  halo.addColorStop(0, 'rgba(255, 224, 130, 0.90)');
  halo.addColorStop(0.45, 'rgba(255, 160, 64, 0.35)');
  halo.addColorStop(1, 'rgba(255, 130, 40, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 160);

  ctx.beginPath();
  ctx.moveTo(44, 44);
  ctx.quadraticCurveTo(64, 34, 84, 44);
  ctx.quadraticCurveTo(92, 74, 78, 108);
  ctx.lineTo(50, 108);
  ctx.quadraticCurveTo(36, 74, 44, 44);
  ctx.closePath();
  const body = ctx.createLinearGradient(64, 36, 64, 110);
  body.addColorStop(0, '#ff983c');
  body.addColorStop(0.5, '#ffd068');
  body.addColorStop(0.9, '#fff7d4');
  body.addColorStop(1, '#ffffff');
  ctx.fillStyle = body;
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSteamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 52);
  g.addColorStop(0, 'rgba(255, 250, 242, 0.22)');
  g.addColorStop(0.6, 'rgba(255, 245, 232, 0.08)');
  g.addColorStop(1, 'rgba(255, 245, 232, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class StorybookAtmosphere3D {
  constructor(scene, playSfx) {
    this.scene = scene;
    this.playSfx = playSfx || (() => {});
    this._aspect = 0.462;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.glowTex = makeRadialTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.24, 'rgba(255,250,235,0.92)'],
      [0.58, 'rgba(255,228,175,0.28)'],
      [1, 'rgba(255,210,140,0)'],
    ]);
    this.flakeTex = makeRadialTexture([
      [0, 'rgba(255,255,255,0.95)'],
      [0.55, 'rgba(240,248,255,0.65)'],
      [1, 'rgba(240,248,255,0)'],
    ], 64);
    this.lanternTex = makeLanternTexture();
    this.steamTex = makeSteamTexture();

    this.maxSparks = 1400;
    this.sparks = [];
    this.rockets = [];
    this.flashes = [];
    this.bursts = [];
    this.lanterns = [];
    this.steamWisps = [];
    this.mountainStars = [];
    this.autoFwTimer = 2.8;
    this.reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    this._buildAurora();
    this._buildFireworks();
    this._buildCalmSnow();
    this._buildLanterns();
    this._buildCocoaSteam();
    this._buildMountainStars();
  }

  _buildAurora() {
    this.auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uGoldMix: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision mediump float;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uGoldMix;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          if (uOpacity <= 0.002) discard;
          // Strictly confined to upper open sky (top 45%) — NEVER touches characters!
          float mask = smoothstep(0.50, 0.78, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          if (mask <= 0.001) discard;

          float t = uTime * 0.075; // Calm 20-30s natural aurora cycle
          float n1 = noise(vec2(vUv.x * 2.4 + t, vUv.y * 1.4));
          float n2 = noise(vec2(vUv.x * 4.2 - t * 0.7, vUv.y * 2.1));
          float w = sin(vUv.x * 4.2 + t * 1.8 + n1 * 2.4);
          float band = exp(-pow((vUv.y - (0.77 + w * 0.055)) * 7.2, 2.0));
          float rays = 0.65 + 0.35 * n2;
          float a = band * rays * mask * uOpacity;

          vec3 col = mix(vec3(0.28, 0.90, 0.74), vec3(0.56, 0.48, 0.98), smoothstep(0.66, 0.92, vUv.y));
          col = mix(col, vec3(1.0, 0.84, 0.48), uGoldMix * 0.62);
          gl_FragColor = vec4(col * a, a);
        }
      `,
    });
    this.auroraMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.auroraMat);
    this.auroraMesh.renderOrder = 2;
    this.root.add(this.auroraMesh);
  }

  _buildFireworks() {
    this.sparkPos = new Float32Array(this.maxSparks * 3);
    this.sparkCol = new Float32Array(this.maxSparks * 3);
    this.sparkSize = new Float32Array(this.maxSparks);

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(this.sparkCol, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(this.sparkSize, 1));
    pGeo.setDrawRange(0, 0);

    const pMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: this.glowTex },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute vec3 color;
        attribute float aSize;
        varying vec3 vColor;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio;
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform sampler2D uMap;
        varying vec3 vColor;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          if (t.a < 0.02) discard;
          gl_FragColor = vec4(vColor * t.rgb, t.a);
        }
      `,
    });
    this.sparkPoints = new THREE.Points(pGeo, pMat);
    this.sparkPoints.frustumCulled = false;
    this.sparkPoints.renderOrder = 14;
    this.root.add(this.sparkPoints);

    this.trailPos = new Float32Array(this.maxSparks * 6);
    this.trailCol = new Float32Array(this.maxSparks * 6);
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    lGeo.setAttribute('color', new THREE.BufferAttribute(this.trailCol, 3));
    lGeo.setDrawRange(0, 0);
    const lMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    this.trailLines = new THREE.LineSegments(lGeo, lMat);
    this.trailLines.frustumCulled = false;
    this.trailLines.renderOrder = 13;
    this.root.add(this.trailLines);

    this.flashPool = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: 0xffdf96,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        })
      );
      sp.visible = false;
      sp.renderOrder = 12;
      this.root.add(sp);
      this.flashPool.push(sp);
    }

    this.burstGroup = new THREE.Group();
    this.burstGroup.renderOrder = 16;
    this.root.add(this.burstGroup);
  }

  _buildCalmSnow() {
    // 38 delicate, small, calm snowflakes (1.5–4.5px!) — NEVER distracting, NEVER obscuring faces!
    this.snowCount = 38;
    const sPos = new Float32Array(this.snowCount * 3);
    const sSize = new Float32Array(this.snowCount);
    const sAlpha = new Float32Array(this.snowCount);
    this.snowData = [];
    for (let i = 0; i < this.snowCount; i++) {
      const depth = Math.random();
      sPos[i * 3] = (Math.random() - 0.5) * 1.1;
      sPos[i * 3 + 1] = (Math.random() - 0.5) * 2.0;
      sPos[i * 3 + 2] = 0.05;
      sSize[i] = 2.6 + depth * 4.4;
      sAlpha[i] = 0.32 + depth * 0.45;
      this.snowData.push({
        vy: 0.032 + depth * 0.052, // Calm 12–28 px/s drift
        phase: Math.random() * Math.PI * 2,
        sway: 0.008 + depth * 0.012,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(sAlpha, 1));
    this.snowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uMap: { value: this.flakeTex },
        uOpacity: { value: 0.65 },
        uColor: { value: new THREE.Color('#f6f9ff') },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main() {
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio;
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform sampler2D uMap;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          if (t.a < 0.03) discard;
          gl_FragColor = vec4(uColor, t.a * vAlpha * uOpacity);
        }
      `,
    });
    this.snowPoints = new THREE.Points(geo, this.snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.renderOrder = 18;
    this.root.add(this.snowPoints);
  }

  _buildLanterns() {
    // 3 quiet, distant warm golden sky lanterns for Y-fork & Finale (never cluttering the sky!)
    const presets = [
      { x: -0.58, y: 0.24, sc: 0.052, vy: 0.016 },
      { x: 0.62,  y: 0.52, sc: 0.044, vy: 0.013 },
      { x: -0.18, y: 0.70, sc: 0.038, vy: 0.011 },
    ];
    for (let i = 0; i < presets.length; i++) {
      const p = presets[i];
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.lanternTex,
          color: 0xffca72,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        })
      );
      sp.scale.set(p.sc, p.sc * 1.25, 1);
      sp.renderOrder = 10;
      this.root.add(sp);
      this.lanterns.push({ sp, ...p, phase: i * 2.1 });
    }
  }

  _buildCocoaSteam() {
    // Subtle translucent steam wisps rising gently above the 2 cocoa mugs in Chapter III
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.steamTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
        })
      );
      sp.renderOrder = 15;
      this.root.add(sp);
      this.steamWisps.push({
        sp,
        side: i % 2 === 0 ? -0.11 : 0.13,
        age: (i / 6) * 3.4,
        life: 3.4,
        phase: i * 1.4,
      });
    }
  }

  _buildMountainStars() {
    // 10 delicate golden star-glints matching the 10 glowing trail stars on Page 16!
    for (let i = 0; i < MOUNTAIN_STAR_COORDS.length; i++) {
      const [xf, yf] = MOUNTAIN_STAR_COORDS[i];
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: 0xffe48e,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        })
      );
      sp.renderOrder = 16;
      this.root.add(sp);
      this.mountainStars.push({ sp, xf, yf, delay: i * 0.16, phase: i * 0.9 });
    }
    this.mountainStarAge = 0;
  }

  _fracToStage(xFrac, yFrac) {
    return {
      x: (xFrac - 0.5) * 2.0 * this._aspect,
      y: (0.5 - yFrac) * 2.0,
    };
  }

  launchFirework(xFrac = 0.5, yFrac = 0.28, opts = {}) {
    const type = opts.type || 'chrysanthemum';
    const palette = opts.palette || 'gold';
    const scale = opts.scale || 1.0;
    const silent = !!opts.silent;

    // Strictly upper open sky so bursts NEVER block faces!
    const cxFrac = Math.min(0.84, Math.max(0.16, xFrac));
    const cyFrac = Math.min(0.45, Math.max(0.15, yFrac));
    const target = this._fracToStage(cxFrac, cyFrac);

    if (opts.instant) {
      this._detonate(target.x, target.y, type, palette, scale, silent);
      return;
    }

    if (!silent) this.playSfx('fireworkLaunch', Math.min(0.9, scale * 0.7));
    this.rockets.push({
      x: target.x + (Math.random() - 0.5) * 0.04,
      y: -0.45,
      targetX: target.x,
      targetY: target.y,
      age: 0,
      dur: 0.36 + Math.random() * 0.12,
      type,
      palette,
      scale,
      silent,
      color: new THREE.Color(PALETTES[palette]?.[1] || '#ffe082'),
    });
  }

  _detonate(cx, cy, type, paletteName, scale, silent) {
    const pal = PALETTES[paletteName] || PALETTES.gold;
    const mainCol = new THREE.Color(pal[1] || pal[0]);
    const secCol = new THREE.Color(pal[2] || pal[0]);
    const hotCol = new THREE.Color('#fffef5');

    if (!silent) this.playSfx('fireworkBoom', Math.min(1.0, scale * 0.82));

    this.flashes.push({
      x: cx,
      y: cy,
      color: mainCol.clone(),
      age: 0,
      life: 0.52,
      maxScale: 0.44 * scale,
    });

    const pushSpark = (vx, vy, col, life, size, drag, grav, twinkle = true) => {
      if (this.sparks.length >= this.maxSparks) return;
      this.sparks.push({
        x: cx, y: cy, px: cx, py: cy,
        vx, vy,
        r: col.r, g: col.g, b: col.b,
        age: 0, life, size, drag, grav, twinkle,
        phase: Math.random() * 16,
      });
    };

    const s = scale * 0.52;
    if (type === 'heart') {
      const n = 68;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const hx = (16 * Math.pow(Math.sin(a), 3)) / 17;
        const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17;
        const spd = (0.52 + (i % 2) * 0.05) * s;
        const col = i % 3 === 0 ? hotCol : i % 2 === 0 ? mainCol : secCol;
        pushSpark(hx * spd, hy * spd, col, 1.85 + Math.random() * 0.35, 11.5 * scale, 0.955, 0.065);
      }
    } else if (type === 'willow') {
      const n = 88;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
        const spd = (0.30 + Math.random() * 0.44) * s;
        const col = new THREE.Color(pal[i % pal.length]);
        pushSpark(Math.cos(a) * spd, Math.sin(a) * spd + 0.05 * s, col, 2.25 + Math.random() * 0.6, 10.5 * scale, 0.964, 0.19);
      }
    } else {
      const nOuter = 70;
      for (let i = 0; i < nOuter; i++) {
        const a = (i / nOuter) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
        const spd = (0.46 + Math.random() * 0.16) * s;
        const col = new THREE.Color(pal[i % pal.length]);
        pushSpark(Math.cos(a) * spd, Math.sin(a) * spd, col, 1.7 + Math.random() * 0.3, 11.2 * scale, 0.958, 0.12);
      }
      const nInner = 28;
      for (let i = 0; i < nInner; i++) {
        const a = (i / nInner) * Math.PI * 2;
        const spd = (0.22 + Math.random() * 0.07) * s;
        pushSpark(Math.cos(a) * spd, Math.sin(a) * spd, hotCol, 1.2, 9.0 * scale, 0.952, 0.09);
      }
    }
  }

  spawnBurst(xFrac, yFrac, kind = 'snow', count = 14) {
    const pos = this._fracToStage(xFrac, yFrac);
    const colors = kind === 'snow' ? ['#ffffff', '#e4f1ff'] : ['#fff7d6', '#ffe082', '#ffb86c'];
    for (let i = 0; i < count; i++) {
      if (this.bursts.length > 48) break;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: kind === 'snow' ? this.flakeTex : this.glowTex,
          color: colors[i % colors.length],
          transparent: true,
          opacity: 0.88,
          blending: kind === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        })
      );
      const sz = 0.020 + Math.random() * 0.022;
      sp.scale.set(sz, sz, 1);
      sp.position.set(pos.x, pos.y, 0.08);
      this.burstGroup.add(sp);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.18 + Math.random() * 0.24;
      this.bursts.push({ sp, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd + 0.08, age: 0, life: 0.8 + Math.random() * 0.45 });
    }
  }

  resetEffects(keepFireworks = false) {
    this.mountainStarAge = 0;
    if (!keepFireworks) {
      this.sparks.length = 0;
      this.rockets.length = 0;
      this.flashes.length = 0;
      for (const f of this.flashPool) f.visible = false;
      this.sparkPoints.geometry.setDrawRange(0, 0);
      this.trailLines.geometry.setDrawRange(0, 0);
    }
    for (const b of this.bursts) {
      this.burstGroup.remove(b.sp);
      b.sp.material.dispose();
    }
    this.bursts.length = 0;
  }

  prestepFireworks(steps = 22, dt = 0.022) {
    for (let i = 0; i < steps; i++) {
      this._stepFireworks(dt, i * dt);
    }
  }

  _stepFireworks(dt, amb) {
    // Ascending rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      const p = Math.min(1, r.age / r.dur);
      const ease = 1 - Math.pow(1 - p, 2.2);
      const prevX = r.x;
      const prevY = r.y;
      r.y = THREE.MathUtils.lerp(-0.45, r.targetY, ease);
      if (this.sparks.length < this.maxSparks) {
        this.sparks.push({
          x: r.x, y: r.y, px: prevX, py: prevY,
          vx: 0, vy: -0.05,
          r: r.color.r, g: r.color.g, b: r.color.b,
          age: 0, life: 0.22, size: 7.0, drag: 0.94, grav: 0.06, twinkle: false, phase: 0,
        });
      }
      if (p >= 1) {
        this._detonate(r.targetX, r.targetY, r.type, r.palette, r.scale, r.silent);
        this.rockets.splice(i, 1);
      }
    }

    // Sparks + trails
    let count = 0;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        const last = this.sparks.pop();
        if (i < this.sparks.length) this.sparks[i] = last;
        continue;
      }
      const dragPow = Math.pow(s.drag, dt * 60);
      s.px = s.x;
      s.py = s.y;
      s.vx *= dragPow;
      s.vy = s.vy * dragPow - s.grav * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const lifeLeft = 1 - s.age / s.life;
      const fade = Math.pow(lifeLeft, 1.35);
      const tw = s.twinkle ? 0.72 + 0.28 * Math.sin(amb * 20 + s.phase) : 1.0;
      const lum = fade * tw;

      this.sparkPos[count * 3] = s.x;
      this.sparkPos[count * 3 + 1] = s.y;
      this.sparkPos[count * 3 + 2] = 0.06;
      this.sparkCol[count * 3] = s.r * lum;
      this.sparkCol[count * 3 + 1] = s.g * lum;
      this.sparkCol[count * 3 + 2] = s.b * lum;
      this.sparkSize[count] = s.size * (0.48 + 0.52 * lifeLeft);

      const tx = s.x - (s.x - s.px) * 6.0;
      const ty = s.y - (s.y - s.py) * 6.0;
      const base = count * 6;
      this.trailPos[base] = s.x;
      this.trailPos[base + 1] = s.y;
      this.trailPos[base + 2] = 0.055;
      this.trailPos[base + 3] = tx;
      this.trailPos[base + 4] = ty;
      this.trailPos[base + 5] = 0.055;
      this.trailCol[base] = s.r * lum;
      this.trailCol[base + 1] = s.g * lum;
      this.trailCol[base + 2] = s.b * lum;
      this.trailCol[base + 3] = s.r * lum * 0.05;
      this.trailCol[base + 4] = s.g * lum * 0.05;
      this.trailCol[base + 5] = s.b * lum * 0.05;
      count++;
    }

    this.sparkPoints.geometry.setDrawRange(0, count);
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    this.sparkPoints.geometry.attributes.color.needsUpdate = true;
    this.sparkPoints.geometry.attributes.aSize.needsUpdate = true;

    this.trailLines.geometry.setDrawRange(0, count * 2);
    this.trailLines.geometry.attributes.position.needsUpdate = true;
    this.trailLines.geometry.attributes.color.needsUpdate = true;

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].age += dt;
      if (this.flashes[i].age >= this.flashes[i].life) this.flashes.splice(i, 1);
    }
    for (let i = 0; i < this.flashPool.length; i++) {
      const sp = this.flashPool[i];
      const f = this.flashes[i];
      if (!f) { sp.visible = false; continue; }
      const p = f.age / f.life;
      const env = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.pow(1 - p, 1.7);
      sp.visible = true;
      sp.position.set(f.x, f.y, 0.05);
      const sc = f.maxScale * (0.45 + p * 0.75);
      sp.scale.set(sc, sc, 1);
      sp.material.color.copy(f.color);
      sp.material.opacity = env * 0.62;
    }
  }

  update(dt, amb, aspect, card) {
    this._aspect = aspect;
    this.auroraMesh.scale.set(aspect, 1, 1);

    // 1. Subtle sky aurora
    const targetAurora = this.reducedMotion ? 0 : (card?.aurora || 0);
    this.auroraMat.uniforms.uTime.value = amb;
    this.auroraMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(this.auroraMat.uniforms.uOpacity.value, targetAurora, Math.min(1, dt * 3));
    this.auroraMat.uniforms.uGoldMix.value = THREE.MathUtils.lerp(this.auroraMat.uniforms.uGoldMix.value, card?.auroraGold || 0, Math.min(1, dt * 3));

    // 2. Calm periodic ambient fireworks ONLY on firework pages (06, 07, 08, 17)
    if (!this.reducedMotion && card?.fireworks) {
      this.autoFwTimer -= dt;
      if (this.autoFwTimer <= 0) {
        const mode = card.fireworks;
        if (mode === 'finale') {
          this.autoFwTimer = 2.6 + Math.random() * 1.4;
          const types = ['willow', 'heart', 'chrysanthemum'];
          const pals = ['gold', 'peach', 'festive', 'cyan'];
          this.launchFirework(0.22 + Math.random() * 0.56, 0.24 + Math.random() * 0.14, {
            type: types[Math.floor(Math.random() * types.length)],
            palette: pals[Math.floor(Math.random() * pals.length)],
            scale: 1.05,
          });
        } else if (mode === 'gentle') {
          this.autoFwTimer = 5.2 + Math.random() * 2.0;
          this.launchFirework(0.28 + Math.random() * 0.44, 0.20 + Math.random() * 0.12, {
            type: Math.random() > 0.45 ? 'heart' : 'willow',
            palette: 'peach',
            scale: 0.92,
            silent: true,
          });
        } else {
          this.autoFwTimer = 3.8 + Math.random() * 1.8;
          const types = ['willow', 'chrysanthemum', 'heart'];
          const pals = ['gold', 'cyan', 'peach'];
          this.launchFirework(0.22 + Math.random() * 0.56, 0.20 + Math.random() * 0.14, {
            type: types[Math.floor(Math.random() * types.length)],
            palette: pals[Math.floor(Math.random() * pals.length)],
            scale: 0.98,
          });
        }
      }
    }

    this._stepFireworks(dt, amb);

    // 3. Calm fine snowflakes (never distracting!)
    const targetSnow = this.reducedMotion ? 0 : (card?.snow ?? 0.4);
    this.snowMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(this.snowMat.uniforms.uOpacity.value, targetSnow, Math.min(1, dt * 3));
    this.snowMat.uniforms.uColor.value.set(card?.warmSnow ? '#fff3dc' : '#f4f8ff');
    const sAttr = this.snowPoints.geometry.attributes.position;
    const sArr = sAttr.array;
    const xBound = aspect * 1.08;
    for (let i = 0; i < this.snowCount; i++) {
      const d = this.snowData[i];
      let x = sArr[i * 3] + Math.sin(amb * 0.8 + d.phase) * d.sway * dt;
      let y = sArr[i * 3 + 1] - d.vy * dt;
      if (y < -1.06) {
        y = 1.06;
        x = (Math.random() - 0.5) * 2.1 * aspect;
      }
      if (x > xBound) x = -xBound;
      if (x < -xBound) x = xBound;
      sArr[i * 3] = x;
      sArr[i * 3 + 1] = y;
    }
    sAttr.needsUpdate = true;

    // 4. Slow distant golden sky lanterns (1–3 max)
    const activeLanterns = this.reducedMotion ? 0 : (card?.lanterns || 0);
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      const on = i < activeLanterns;
      if (on) {
        l.y += l.vy * dt;
        if (l.y > 1.08) l.y = 0.08;
      }
      const flicker = 0.88 + 0.12 * Math.sin(amb * 3.5 + l.phase);
      const fade = THREE.MathUtils.smoothstep(l.y, 0.08, 0.24) * (1 - THREE.MathUtils.smoothstep(l.y, 0.86, 1.06));
      l.sp.position.set(l.x * aspect + Math.sin(amb * 0.5 + l.phase) * 0.015, l.y, 0.05);
      l.sp.material.opacity = THREE.MathUtils.lerp(l.sp.material.opacity, on ? 0.82 * fade * flicker : 0, Math.min(1, dt * 3));
      l.sp.visible = l.sp.material.opacity > 0.004;
    }

    // 5. Delicate cocoa steam (Act III café only, opacity 8–14%)
    const steamOn = this.reducedMotion ? 0 : (card?.steam || 0);
    for (const w of this.steamWisps) {
      w.age += dt;
      if (w.age >= w.life) w.age -= w.life;
      const p = w.age / w.life;
      const env = Math.sin(p * Math.PI);
      w.sp.position.set(w.side * aspect + Math.sin(amb * 1.4 + w.phase + p * 2.5) * 0.018, -0.24 + p * 0.22, 0.06);
      const sz = 0.07 + p * 0.09;
      w.sp.scale.set(sz, sz, 1);
      w.sp.material.opacity = steamOn * env * 0.28;
      w.sp.visible = w.sp.material.opacity > 0.004;
    }

    // 6. 10 twinkling trail stars on Mountain 2026 (Page 16 soft glow -> Page 17 sequential 2.5s climb!)
    const starMode = this.reducedMotion ? null : card?.mountainStars;
    if (starMode === 'climb') this.mountainStarAge += dt;
    for (const st of this.mountainStars) {
      const p = this._fracToStage(st.xf, st.yf);
      st.sp.position.set(p.x, p.y, 0.06);
      const tw = 0.65 + 0.35 * Math.sin(amb * 3.2 + st.phase);
      let targetOp = 0;
      if (starMode === 'soft') {
        targetOp = 0.24 * tw;
      } else if (starMode === 'climb' && this.mountainStarAge >= st.delay * 1.45) {
        targetOp = 0.76 * tw;
      }
      const sz = (starMode === 'climb' ? 0.072 : 0.048) * tw;
      st.sp.scale.set(sz, sz, 1);
      st.sp.material.opacity = THREE.MathUtils.lerp(st.sp.material.opacity, targetOp, Math.min(1, dt * 4));
      st.sp.visible = st.sp.material.opacity > 0.004;
    }

    // 7. Gentle snow/sparkle bursts on page enter
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.burstGroup.remove(b.sp);
        b.sp.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      b.vy -= 0.22 * dt;
      b.sp.position.x += b.vx * dt;
      b.sp.position.y += b.vy * dt;
      b.sp.material.opacity = (1 - b.age / b.life) * 0.85;
    }
  }
}
