/* Hamad Smart Business — programmatic sound engine (Web Audio, no audio files) + narration (Web Speech). */
(() => {
  const KEY = 'hsb-sound';
  let ctx = null, master = null, verb = null, musicBus = null, muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8;
    master.connect(comp).connect(ctx.destination);
    // generated room impulse for a soft, studio-like tail
    const len = ctx.sampleRate * 1.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb = ctx.createConvolver(); verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.22; verb.connect(wet).connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master); musicBus.connect(verb);
    return ctx;
  }
  const out = (send = true) => { const g = ctx.createGain(); g.connect(master); if (send) g.connect(verb); return g; };

  function tone(freq, t0, dur, { type = 'sine', vol = 0.25, attack = 0.005, bend = 0, dest = null, partials = null } = {}) {
    const g = ctx.createGain(); g.connect(dest || out());
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    (partials || [[1, 1]]).forEach(([mul, amp]) => {
      const o = ctx.createOscillator(), pg = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq * mul, t0);
      if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * mul * bend), t0 + dur);
      pg.gain.value = amp; o.connect(pg).connect(g); o.start(t0); o.stop(t0 + dur + 0.05);
    });
  }
  let noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function noiseHit(t0, dur, { type = 'bandpass', f0 = 1200, f1 = null, q = 1, vol = 0.2, loop = false, dest = null } = {}) {
    const s = ctx.createBufferSource(); s.buffer = noise(); s.loop = loop;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.08, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(dest || out()); s.start(t0); s.stop(t0 + dur + 0.05);
    return { s, g, f };
  }
  const bell = [[1, 1], [2.01, 0.35], [3.02, 0.12], [4.2, 0.06]];
  const N = n => 440 * Math.pow(2, (n - 69) / 12);

  const FX = {
    tap(t) { tone(1320, t, 0.07, { vol: 0.12, type: 'triangle' }); },
    pop(t) { tone(380, t, 0.14, { vol: 0.3, bend: 2.6 }); },
    drop(t) { tone(900, t, 0.22, { vol: 0.25, bend: 0.35 }); tone(1700, t + 0.04, 0.12, { vol: 0.06, bend: 0.5 }); },
    success(t) { [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.085, 0.9, { vol: 0.2, partials: bell })); },
    star(t) { [84, 88, 91, 96, 100].forEach((n, i) => tone(N(n), t + i * 0.055, 0.5, { vol: 0.11, partials: bell })); },
    error(t) { tone(N(55), t, 0.22, { vol: 0.22, type: 'triangle', bend: 0.9 }); tone(N(52), t + 0.16, 0.32, { vol: 0.22, type: 'triangle', bend: 0.85 }); },
    whoosh(t) { noiseHit(t, 0.45, { f0: 300, f1: 3200, q: 0.8, vol: 0.22 }); },
    page(t) { noiseHit(t, 0.18, { type: 'highpass', f0: 2500, f1: 6000, vol: 0.12 }); noiseHit(t + 0.08, 0.14, { f0: 1800, vol: 0.06 }); },
    pencil(t, dur = 1) { for (let x = 0; x < dur; x += 0.09) noiseHit(t + x + Math.random() * 0.03, 0.07, { f0: 3800 + Math.random() * 1500, q: 3, vol: 0.045 }); },
    fanfare(t) { [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36]].forEach(([n, d]) => { tone(N(n), t + d, 0.5, { vol: 0.14, type: 'triangle' }); }); [72, 76, 79].forEach(n => tone(N(n), t + 0.5, 1.4, { vol: 0.1, partials: bell })); FX.star(t + 0.55); },
    evaporate(t) { for (let i = 0; i < 9; i++) tone(N(70 + i * 2), t + i * 0.09, 0.6, { vol: 0.06, bend: 1.5, partials: bell }); noiseHit(t, 1.2, { f0: 600, f1: 4000, q: 0.6, vol: 0.05 }); },
    condense(t) { [57, 64, 69, 72].forEach(n => tone(N(n), t, 1.8, { vol: 0.06, attack: 0.5, type: 'sine' })); noiseHit(t, 1.4, { type: 'lowpass', f0: 500, vol: 0.06 }); },
    rain(t, dur = 2.4) { noiseHit(t, dur, { type: 'highpass', f0: 1800, vol: 0.09 }); for (let x = 0; x < dur; x += 0.06) tone(1400 + Math.random() * 2000, t + x + Math.random() * 0.05, 0.05, { vol: 0.03, bend: 0.5 }); },
    flow(t, dur = 2.4) { const n = noiseHit(t, dur, { type: 'lowpass', f0: 380, q: 2, vol: 0.14 }); for (let x = 0; x < dur; x += 0.25) n.f.frequency.linearRampToValueAtTime(300 + Math.random() * 500, t + x); for (let x = 0.1; x < dur; x += 0.3) tone(500 + Math.random() * 400, t + x, 0.12, { vol: 0.04, bend: 1.8 }); },
    hiss(t, dur = 2) { noiseHit(t, dur, { type: 'highpass', f0: 3000, vol: 0.05 }); },
    sparkle(t) { for (let i = 0; i < 6; i++) tone(N(88 + Math.floor(Math.random() * 12)), t + i * 0.07, 0.35, { vol: 0.06, partials: bell }); }
  };

  function play(name, ...args) {
    if (muted || !init() || ctx.state !== 'running') return;
    try { FX[name] && FX[name](ctx.currentTime + 0.01, ...args); } catch (e) {}
  }

  // Gentle generative music bed (pentatonic marimba over a soft pad), ducked under narration.
  let musicTimer = null;
  function music(on) {
    if (!init()) return;
    clearInterval(musicTimer); musicTimer = null;
    if (!on) return;
    const scale = [60, 62, 64, 67, 69, 72, 74, 76], chords = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]];
    let step = 0;
    const tick = () => {
      if (muted) return;
      const t = ctx.currentTime + 0.05;
      if (step % 16 === 0) chords[(step / 16) % 4].forEach(n => tone(N(n), t, 3.6, { vol: 0.035, attack: 0.8, dest: musicBus }));
      if (Math.random() < 0.55) tone(N(scale[Math.floor(Math.random() * scale.length)]), t, 0.6, { vol: 0.05, dest: musicBus, partials: [[1, 1], [4, 0.2], [10, 0.04]] });
      step++;
    };
    tick(); musicTimer = setInterval(tick, 240);
  }
  function duck(on) { if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.15 : 0.5, ctx.currentTime, 0.2); }

  function setMuted(m) {
    muted = m; try { localStorage.setItem(KEY, m ? 'off' : 'on'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05);
    if (m) { speech.stop(); music(false); }
    document.querySelectorAll('[data-sound-toggle]').forEach(b => { b.setAttribute('aria-pressed', String(!m)); b.querySelector('span') && (b.querySelector('span').textContent = m ? 'الصوت متوقف' : 'الصوت يعمل'); });
    document.dispatchEvent(new CustomEvent('hsb-sound', { detail: { muted: m } }));
  }

  // Narration: picks the most natural voice the device offers (neural / natural / premium first).
  const speech = (() => {
    const ss = window.speechSynthesis; let voices = [];
    const load = () => { voices = ss ? ss.getVoices() : []; };
    if (ss) { load(); ss.onvoiceschanged = load; }
    const rank = v => (/(natural|neural|online|premium|enhanced)/i.test(v.name) ? 40 : 0) + (/(google|microsoft (aria|jenny|guy|libby|sonia|hamed|salma|zariyah)|samantha|ava|allison|daniel|serena|maged|majed|laila)/i.test(v.name) ? 20 : 0) + (v.localService ? 2 : 0);
    function pick(lang) {
      const base = lang.slice(0, 2).toLowerCase();
      const list = voices.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(base));
      const exact = list.filter(v => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
      return (exact.length ? exact : list).sort((a, b) => rank(b) - rank(a))[0] || null;
    }
    let token = 0;
    return {
      available: lang => !!(ss && pick(lang)),
      speak(text, { lang = 'en-US', rate = 1, onword, onend, onstart } = {}) {
        this.stop(); const my = ++token;
        if (muted || !ss) { onend && setTimeout(onend, 600); return false; }
        const v = pick(lang);
        if (!v && lang.startsWith('ar')) { onend && setTimeout(onend, 600); return false; }
        const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = rate; u.pitch = 1; if (v) u.voice = v;
        u.onstart = () => { duck(true); onstart && onstart(); };
        u.onboundary = e => { if (my === token && onword && e.name !== 'sentence') onword(e.charIndex); };
        const done = () => { if (my === token) { duck(false); onend && onend(); } };
        u.onend = done; u.onerror = done;
        ss.speak(u); return true;
      },
      stop() { token++; if (ss) ss.cancel(); duck(false); }
    };
  })();

  // QA demo: the same narration-like phrase rendered "defective" (muffled, hiss, late) or "clean" (-14 LUFS-style level). Returns an analyser.
  let sig = null;
  function signal(clean, onend) {
    if (!init()) return null;
    if (sig) { try { sig.stop(); } catch (e) {} }
    const t0 = ctx.currentTime + (clean ? 0.05 : 0.45), an = ctx.createAnalyser(); an.fftSize = 1024;
    const bus = ctx.createGain(); bus.gain.value = muted ? 0 : (clean ? 0.9 : 0.35);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = clean ? 6000 : 520;
    bus.connect(lp).connect(an).connect(master);
    const phrase = [64, 67, 69, 67, 64, 62, 64, 60, 62, 64, 67, 64];
    const oscs = [];
    phrase.forEach((n, i) => {
      const t = t0 + i * 0.22, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(N(n - 12), t); o.frequency.linearRampToValueAtTime(N(n - 12) * 1.02, t + 0.18);
      f.type = 'bandpass'; f.frequency.value = 900 + (i % 3) * 400; f.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + 0.25); oscs.push(o);
    });
    if (!clean) { const h = noiseHit(ctx.currentTime, 3.4, { type: 'highpass', f0: 2500, vol: 0.12, dest: an }); oscs.push(h.s); }
    const end = t0 + phrase.length * 0.22 + 0.2;
    sig = { stop() { oscs.forEach(o => { try { o.stop(); } catch (e) {} }); } };
    setTimeout(() => onend && onend(), (end - ctx.currentTime) * 1000);
    return { analyser: an, start: t0, ctx };
  }

  window.HSB = { play, music, speech, setMuted, signal, get muted() { return muted; }, unlock: init };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-sound-toggle]').forEach(b => b.addEventListener('click', () => { init(); setMuted(!muted); if (!muted) play('tap'); }));
    setMuted(muted);
  });
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => init(), { once: true }));
})();
