(function () {
  const C = window.WEDDING_CONFIG, $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);
  document.querySelectorAll('[data-cfg]').forEach(el => { const v = get(C, el.dataset.cfg); if (v) el.textContent = v; });

  // --- automatic background music (loads & starts before loader arrives; silent gesture fallback if blocked) ---
  const audio = $('#bgm'); let fade, started = !!(audio && !audio.paused);
  function ramp(to, done, ms = 800) {
    clearInterval(fade);
    const step = C.music.volume / Math.max(1, ms / 50);
    fade = setInterval(() => {
      const v = audio.volume + (to > audio.volume ? step : -step);
      audio.volume = Math.min(1, Math.max(0, v));
      if (Math.abs(audio.volume - to) < step) { audio.volume = to; clearInterval(fade); done && done(); }
    }, 50);
  }
  function startMusic() {
    if (!audio) return;
    if (!audio.paused) { started = true; audio.volume = C.music.volume; return; }
    if (started) return;
    audio.volume = 0.25;
    const p = audio.play();
    if (p && p.then) {
      p.then(() => {
        started = true;
        ramp(C.music.volume);
      }).catch(() => { });
    }
  }
  if (audio) {
    audio.volume = C.music.volume;
    ['loadedmetadata', 'canplay', 'canplaythrough'].forEach(ev => audio.addEventListener(ev, startMusic, { once: true }));
    startMusic();
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, startMusic, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !audio.paused) audio.pause();
      else if (!document.hidden && started && audio.paused) audio.play().catch(() => { });
    });
  }

  // --- loader (waits for audio buffer before arriving, holds ~3.6s, fades 1s), floaters, heart ---
  const fl = PetalEngine.Floaters($('#floaters'), C.petals.floating), hero = $('#hero'), loader = $('#loader');
  const heart = PetalEngine.HeartEngine($('#heart'), C.petals, {
    onTouch() {
      hero.classList.add('touched');
      startMusic();
    },
    onReveal() { hero.classList.add('done'); fl.setCount(C.petals.floatingAfterReveal); }
  });
  $('#skip').addEventListener('click', () => heart.reveal());
  if (reduce) heart.reveal();

  const audioReady = !audio || audio.readyState >= 3
    ? Promise.resolve()
    : Promise.race([
        new Promise(r => { audio.addEventListener('canplay', r, { once: true }); audio.addEventListener('error', r, { once: true }); }),
        new Promise(r => setTimeout(r, 800))
      ]);
  const imgs = [...document.querySelectorAll('#loader img')].map(i => new Promise(r => { i.complete ? r() : (i.onload = i.onerror = r); }));
  const fonts = Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 2000))]);

  Promise.all([audioReady, ...imgs, fonts]).then(() => {
    startMusic();
    loader.classList.add('ready');
    setTimeout(() => {
      loader.classList.add('out');
      setTimeout(() => loader.remove(), 1000);
    }, reduce ? 100 : 3600);
  });
})();
