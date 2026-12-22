/**
 * Studio V8 — Official YouTube IFrame Piano BGM + Acoustic Web Audio SFX Engine
 * - Streams real studio-recorded YouTube piano music via official YouTube IFrame Player API
 * - Default: "Nơi Này Có Anh — Sơn Tùng M-TP (An Coong Piano Cover)" (`ZzRKtUK-hlw`)
 * - Easy URL switching: ?song=noinay | ?song=phepmau | ?song=firstsnow | ?song=thanhxuan | ?song=muadong | ?yt=<VIDEO_ID>
 * - Automatic fallback chain across verified embeddable YouTube tracks -> local MP3 (`./assets/bgm-winter-2027.mp3`)
 * - Smooth per-chapter volume shaping + Page 08 ("Anh ngắm em.") intimate ducking
 */

export const YT_TRACKS = {
  phepmau: {
    id: '_jJi6k3CThM',
    title: 'Phép Màu — Piano Cover (Yuriko Piano)',
    start: 0,
  },
  firstsnow: {
    id: 'U3JBMiIDFmE',
    title: 'The First Snow (EXO) — Piano Cover (Reynah)',
    start: 0,
  },
  thanhxuan: {
    id: 'kRt5CB3Fouc',
    title: 'Có Hẹn Với Thanh Xuân — Piano Cover (An Coong)',
    start: 0,
  },
  muadong: {
    id: '9LdrUwL7ywM',
    title: 'Chuyện Của Mùa Đông — Piano Cover (Juno)',
    start: 0,
  },
  noinay: {
    id: 'ZzRKtUK-hlw',
    title: 'Nơi Này Có Anh — Piano Cover (An Coong)',
    start: 0,
  },
};

const FALLBACK_ORDER = ['noinay', 'phepmau', 'thanhxuan', 'firstsnow', 'muadong'];

const CHAPTER_MIX = {
  1: { vol: 76, gain: 0.72, lpFreq: 5200 }, // Crisp winter daylight
  2: { vol: 84, gain: 0.80, lpFreq: 6400 }, // Starry fireworks swell
  3: { vol: 68, gain: 0.66, lpFreq: 2600 }, // Warm cozy cocoa café
  4: { vol: 56, gain: 0.56, lpFreq: 2000 }, // Intimate hushed letter
  5: { vol: 88, gain: 0.84, lpFreq: 7200 }, // Radiant New Year 2027 finale
};

const NOTE_FREQ = {
  D3: 146.83, E3: 164.81, 'F#3': 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
  'C#4': 277.18, D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
  'C#5': 554.37, D5: 587.33, E5: 659.25, 'F#5': 739.99, A5: 880.00,
};

function resolveInitialTracks() {
  const params = new URLSearchParams(window.location.search);
  const customYt = params.get('yt')?.trim();
  const songKey = params.get('song')?.trim().toLowerCase();

  const queue = [];
  if (customYt && /^[a-zA-Z0-9_-]{11}$/.test(customYt)) {
    queue.push({ id: customYt, title: `YouTube (${customYt})`, start: 0 });
  } else if (songKey && YT_TRACKS[songKey]) {
    queue.push(YT_TRACKS[songKey]);
  }

  for (const key of FALLBACK_ORDER) {
    const t = YT_TRACKS[key];
    if (!queue.some((q) => q.id === t.id)) queue.push(t);
  }
  return queue;
}

export class WinterAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGainNode = null;
    this.musicFilter = null;
    this.sfxBus = null;
    this.reverbSend = null;
    this.noiseBuf = null;

    // Local MP3 fallback state
    this.bgmEl = null;
    this.bgmSource = null;
    this.bgmUsingElement = false;
    this.usingFallbackMp3 = false;

    // Official YouTube IFrame Player state
    this.trackQueue = resolveInitialTracks();
    this.trackIndex = 0;
    this.ytPlayer = null;
    this.ytReady = false;
    this.ytPlaying = false;
    this.ytPendingPlay = false;
    this.ytApiRequested = false;
    this.ytCurrentVol = 76;
    this.ytTargetVol = 76;
    this.ytLastSentVol = -1;
    this.ytVolTimer = 0;
    this.ytWatchdog = null;

    this.muted = false;
    this.started = false;
    this.chapter = 1;
    this.pageGainMul = 1.0;
  }

  getActiveTrack() {
    return this.trackQueue[this.trackIndex] || this.trackQueue[0];
  }

  getAudioStatus() {
    let ytState = null;
    try {
      ytState = this.ytPlayer && this.ytReady ? this.ytPlayer.getPlayerState() : null;
    } catch {}
    return {
      mode: this.usingFallbackMp3 ? 'local-mp3-fallback' : 'youtube-iframe',
      track: this.getActiveTrack(),
      ytReady: this.ytReady,
      ytState,
      ytPlaying: this.ytPlaying || ytState === 1,
      muted: this.muted,
      started: this.started,
      volume: Math.round(this.ytCurrentVol),
    };
  }

  /**
   * Pre-initialize the official YouTube IFrame API on page load so that when
   * the user taps "Mở thư cùng anh ♥", ytPlayer is already ready for synchronous unmuted playback!
   */
  preloadYouTube() {
    if (this.ytApiRequested) return;
    this.ytApiRequested = true;

    const mountPlayer = () => {
      if (this.ytPlayer || !window.YT || !window.YT.Player) return;
      const hostEl = document.getElementById('yt-bgm-player');
      if (!hostEl) return;

      const track = this.getActiveTrack();
      const playerVars = {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        loop: 1,
        playlist: track.id,
        playsinline: 1,
        rel: 0,
      };
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        playerVars.origin = window.location.origin;
      }

      try {
        this.ytPlayer = new window.YT.Player('yt-bgm-player', {
          width: '200',
          height: '200',
          videoId: track.id,
          playerVars,
          events: {
            onReady: () => {
              this.ytReady = true;
              if (this.ytPendingPlay && !this.muted && !this.usingFallbackMp3) {
                this._playYouTubeNow();
              }
            },
            onStateChange: (e) => {
              if (!window.YT) return;
              if (e.data === window.YT.PlayerState.PLAYING) {
                this.ytPlaying = true;
                this._clearWatchdog();
                this._stopFallbackMp3();
              } else if (e.data === window.YT.PlayerState.ENDED) {
                const cur = this.getActiveTrack();
                try {
                  e.target.seekTo(cur.start || 0, true);
                  e.target.playVideo();
                } catch {}
              } else if (e.data === window.YT.PlayerState.PAUSED) {
                this.ytPlaying = false;
              }
            },
            onError: () => {
              this._tryNextYouTubeOrFallback();
            },
          },
        });
      } catch {
        this._activateFallbackMp3();
      }
    };

    if (window.YT && window.YT.Player) {
      mountPlayer();
      return;
    }

    const prevCb = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCb === 'function') prevCb();
      mountPlayer();
    };

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      if (this.started && !this.muted) this._activateFallbackMp3();
    };
    document.head.appendChild(script);
  }

  _playYouTubeNow() {
    if (!this.ytPlayer || !this.ytReady || this.muted || this.usingFallbackMp3) return;
    try {
      const mix = CHAPTER_MIX[this.chapter] || CHAPTER_MIX[1];
      const vol = Math.round(Math.max(10, Math.min(100, mix.vol * this.pageGainMul)));
      this.ytTargetVol = vol;
      this.ytCurrentVol = vol;
      this.ytLastSentVol = vol;
      this.ytPlayer.unMute();
      this.ytPlayer.setVolume(vol);
      this.ytPlayer.playVideo();
      this._armWatchdog();
    } catch {
      this._activateFallbackMp3();
    }
  }

  _armWatchdog() {
    this._clearWatchdog();
    // If YouTube hasn't reached PLAYING or BUFFERING within 5.5s (e.g., offline / blocked), seamlessly start local fallback MP3
    this.ytWatchdog = setTimeout(() => {
      if (this.muted || this.usingFallbackMp3 || !this.started) return;
      let st = -1;
      try {
        st = this.ytPlayer && this.ytReady ? this.ytPlayer.getPlayerState() : -1;
      } catch {}
      if (st !== 1 && st !== 3) {
        this._activateFallbackMp3();
      }
    }, 5500);
  }

  _clearWatchdog() {
    if (this.ytWatchdog) {
      clearTimeout(this.ytWatchdog);
      this.ytWatchdog = null;
    }
  }

  _tryNextYouTubeOrFallback() {
    this.trackIndex++;
    if (this.trackIndex < this.trackQueue.length && this.ytPlayer && this.ytReady) {
      const next = this.getActiveTrack();
      try {
        this.ytPlayer.loadVideoById({ videoId: next.id, startSeconds: next.start || 0 });
        if (!this.muted && this.started) {
          this.ytPlayer.unMute();
          this.ytPlayer.setVolume(Math.round(this.ytTargetVol));
          this._armWatchdog();
        }
        return;
      } catch {}
    }
    this._activateFallbackMp3();
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 18;
          comp.ratio.value = 3.5;

          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.90;

          this.musicFilter = this.ctx.createBiquadFilter();
          this.musicFilter.type = 'lowpass';
          this.musicFilter.frequency.value = CHAPTER_MIX[this.chapter].lpFreq;

          this.musicGainNode = this.ctx.createGain();
          this.musicGainNode.gain.value = 0.001;

          this.sfxBus = this.ctx.createGain();
          this.sfxBus.gain.value = 0.68;

          const reverb = this.ctx.createConvolver();
          reverb.buffer = this._createReverbIR(2.0, 2.6);
          const revWet = this.ctx.createGain();
          revWet.gain.value = 0.28;

          this.reverbSend = this.ctx.createGain();
          this.reverbSend.gain.value = 1.0;

          this.musicFilter.connect(this.musicGainNode);
          this.musicGainNode.connect(comp);
          this.sfxBus.connect(comp);
          this.reverbSend.connect(reverb);
          reverb.connect(revWet);
          revWet.connect(comp);

          comp.connect(this.master);
          this.master.connect(this.ctx.destination);
          this.noiseBuf = this._createNoiseBuffer(1.6);
        }
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      this.started = true;
      this.preloadYouTube();

      if (!this.muted) {
        if (this.usingFallbackMp3) {
          this._startFallbackMp3();
        } else if (this.ytReady && this.ytPlayer) {
          this._playYouTubeNow();
        } else {
          this.ytPendingPlay = true;
          this._armWatchdog();
        }
      }
    } catch {
      // Fail-safe: never block storybook if audio is restricted
    }
  }

  /**
   * Called inside subsequent user taps (Next / Prev / Chapter tab) so if mobile
   * autoplay deferred unmuted YouTube start before onReady, the very next tap starts it cleanly.
   */
  ensurePlaying() {
    if (!this.started || this.muted) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.usingFallbackMp3) {
      if (this.bgmEl && this.bgmEl.paused) this.bgmEl.play().catch(() => {});
      return;
    }
    if (this.ytReady && this.ytPlayer) {
      let st = -1;
      try { st = this.ytPlayer.getPlayerState(); } catch {}
      if (st !== 1 && st !== 3) {
        this._playYouTubeNow();
      }
    }
  }

  _activateFallbackMp3() {
    this._clearWatchdog();
    this.usingFallbackMp3 = true;
    try { this.ytPlayer?.pauseVideo?.(); } catch {}
    if (this.started && !this.muted) {
      this._startFallbackMp3();
    }
  }

  _stopFallbackMp3() {
    if (this.bgmEl && !this.bgmEl.paused) {
      this.bgmEl.pause();
    }
  }

  _startFallbackMp3() {
    if (this.bgmEl) {
      if (!this.muted && this.bgmEl.paused) {
        this.bgmEl.play().catch(() => {});
      }
      return;
    }

    const el = new Audio('./assets/bgm-winter-2027.mp3');
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    this.bgmEl = el;

    if (this.ctx && this.musicFilter) {
      try {
        this.bgmSource = this.ctx.createMediaElementSource(el);
        this.bgmSource.connect(this.musicFilter);
        this.bgmUsingElement = true;
        this._applyMix(1.6);
      } catch {
        el.volume = this.muted ? 0 : 0.72;
        this.bgmUsingElement = false;
      }
    } else {
      el.volume = this.muted ? 0 : 0.72;
    }

    el.play().catch(() => {});
  }

  _applyMix(fadeSec = 1.5) {
    const mix = CHAPTER_MIX[this.chapter] || CHAPTER_MIX[1];
    this.ytTargetVol = this.muted ? 0 : Math.max(8, Math.min(100, mix.vol * this.pageGainMul));

    const targetGain = this.muted ? 0 : mix.gain * this.pageGainMul;
    if (this.bgmUsingElement && this.ctx && this.musicGainNode && this.musicFilter) {
      const now = this.ctx.currentTime;
      this.musicGainNode.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, fadeSec * 0.35);
      this.musicFilter.frequency.setTargetAtTime(mix.lpFreq, now, fadeSec * 0.4);
    } else if (this.bgmEl) {
      this.bgmEl.volume = Math.max(0, Math.min(1, targetGain));
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.90, this.ctx.currentTime, 0.08);
    }

    if (this.ytPlayer && this.ytReady && !this.usingFallbackMp3) {
      try {
        if (muted) {
          this.ytPlayer.mute();
          this.ytPlayer.pauseVideo();
        } else if (this.started) {
          this.ytPlayer.unMute();
          this.ytPlayer.setVolume(Math.round(this.ytTargetVol || 76));
          this.ytPlayer.playVideo();
        }
      } catch {}
    }

    if (this.bgmEl) {
      if (muted) {
        this.bgmEl.pause();
      } else if (this.started && this.usingFallbackMp3) {
        this.bgmEl.play().catch(() => {});
      }
    }
    this._applyMix(0.2);
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMood(chapterId, gainMultiplier = 1.0) {
    // NEVER restart YouTube track when switching chapters — ONLY glide volume smoothly!
    this.chapter = chapterId;
    this.pageGainMul = gainMultiplier;
    this._applyMix(1.8);
  }

  update(dt) {
    if (this.muted || this.usingFallbackMp3 || !this.ytReady || !this.ytPlayer) return;
    const diff = this.ytTargetVol - this.ytCurrentVol;
    if (Math.abs(diff) < 0.35) return;

    this.ytCurrentVol += diff * Math.min(1, dt * 2.2);
    this.ytVolTimer += dt;
    if (this.ytVolTimer >= 0.12) {
      this.ytVolTimer = 0;
      const rounded = Math.round(this.ytCurrentVol);
      if (rounded !== this.ytLastSentVol) {
        this.ytLastSentVol = rounded;
        try { this.ytPlayer.setVolume(rounded); } catch {}
      }
    }
  }

  _createReverbIR(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * 0.4;
      }
    }
    return buf;
  }

  _createNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _playSoftBell(noteName, time, dur, vol) {
    const freq = NOTE_FREQ[noteName];
    if (!freq || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    g.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  playSfx(name, intensity = 1.0) {
    if (!this.started || !this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const now = this.ctx.currentTime + 0.005;

    switch (name) {
      case 'envelopeOpen':
        ['D4', 'F#4', 'A4', 'E5'].forEach((n, i) => this._playSoftBell(n, now + i * 0.08, 1.3, 0.075));
        break;
      case 'pageTurn':
        this._playFilteredNoise(now, 0.11, 2100, 'bandpass', 0.05);
        break;
      case 'clink':
        [1480, 2220].forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.012);
          g.gain.setValueAtTime(0.075, now + i * 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
          osc.connect(g);
          g.connect(this.sfxBus);
          g.connect(this.reverbSend);
          osc.start(now + i * 0.012);
          osc.stop(now + 0.36);
        });
        break;
      case 'snowThud': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(132, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.18);
        g.gain.setValueAtTime(0.16 * intensity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + 0.24);
        this._playFilteredNoise(now, 0.20, 680, 'lowpass', 0.12 * intensity);
        break;
      }
      case 'springPop': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(294, now);
        osc.frequency.exponentialRampToValueAtTime(587, now + 0.09);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      }
      case 'snowballHit':
        this._playFilteredNoise(now, 0.15, 1150, 'bandpass', 0.15 * intensity);
        this.playSfx('snowThud', 0.45);
        break;
      case 'sparkle':
        ['F#5', 'A5', 'D5'].forEach((n, i) => this._playSoftBell(n, now + i * 0.06, 0.85, 0.045 * intensity));
        break;
      case 'fireworkLaunch': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(1060, now + 0.34);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.032 * intensity, now + 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + 0.38);
        break;
      }
      case 'fireworkBoom': {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(112 + Math.random() * 20, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.40);
        sg.gain.setValueAtTime(0.16 * intensity, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
        sub.connect(sg);
        sg.connect(this.sfxBus);
        sg.connect(this.reverbSend);
        sub.start(now);
        sub.stop(now + 0.48);
        this._playFilteredNoise(now, 0.28, 480, 'lowpass', 0.12 * intensity);
        for (let k = 0; k < 3; k++) {
          this._playFilteredNoise(now + 0.12 + k * 0.08, 0.07, 3600 + Math.random() * 1800, 'highpass', 0.028 * intensity);
        }
        break;
      }
      case 'paperRustle':
        this._playFilteredNoise(now, 0.19, 1850, 'bandpass', 0.085);
        break;
      default:
        break;
    }
  }

  _playFilteredNoise(time, dur, freq, type, vol) {
    if (!this.noiseBuf || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxBus);
    g.connect(this.reverbSend);
    src.start(time);
    src.stop(time + dur + 0.02);
  }
}
