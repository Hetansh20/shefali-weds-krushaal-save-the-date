(function () {
  const C = window.WEDDING_CONFIG, $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);
  document.querySelectorAll('[data-cfg]').forEach(el => { const v = get(C, el.dataset.cfg); if (v) el.textContent = v; });

  // --- music (starts from loading screen with seamless first-gesture fallback) ---
  const mb = $('#music'), ls = $('#loaderSound'); let audio, fade, started = false;
  function ramp(to, done, ms = C.music.fadeMs) { clearInterval(fade); const step = C.music.volume / Math.max(1, ms / 50); fade = setInterval(() => { const v = audio.volume + (to > audio.volume ? step : -step); audio.volume = Math.min(1, Math.max(0, v)); if (Math.abs(audio.volume - to) < step) { audio.volume = to; clearInterval(fade); done && done(); } }, 50); }
  function play(fast) {
    if (!audio) return;
    audio.volume = fast ? 0.15 : 0;
    return audio.play().then(() => {
      started = true;
      if (ls) ls.hidden = true;
      mb.hidden = false;
      mb.classList.add('on');
      mb.setAttribute('aria-pressed', 'true');
      ramp(C.music.volume, null, fast ? 650 : C.music.fadeMs);
    }).catch(() => { if (ls && !started) ls.hidden = false; });
  }
  function pause() {
    if (!audio) return;
    mb.classList.remove('on');
    mb.setAttribute('aria-pressed', 'false');
    ramp(0, () => audio.pause());
  }
  const unlock = e => {
    if (!audio || started || mb.dataset.user) return;
    if (e && e.target && e.target.closest && e.target.closest('#music')) return;
    play(true);
  };
  try {
    audio = new Audio();
    audio.loop = true;
    audio.autoplay = true;
    audio.preload = 'auto';
    audio.addEventListener('loadedmetadata', () => { mb.hidden = false; if (!started && !mb.dataset.user) play(true); });
    audio.addEventListener('canplay', () => { if (!started && !mb.dataset.user) play(true); }, { once: true });
    audio.addEventListener('error', () => { mb.hidden = true; audio = null; });
    audio.src = C.music.src;
    play(true);
  } catch (e) { }
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { passive: true, capture: true }));
  mb.addEventListener('click', () => { if (!audio) return; mb.dataset.user = 1; audio.paused ? play() : pause(); });
  document.addEventListener('visibilitychange', () => { if (audio && document.hidden && !audio.paused) audio.pause(); else if (audio && mb.classList.contains('on')) audio.play().catch(() => { }); });

  // --- loader, floaters, heart ---
  const fl = PetalEngine.Floaters($('#floaters'), C.petals.floating), hero = $('#hero');
  const heart = PetalEngine.HeartEngine($('#heart'), C.petals, {
    onTouch() {
      hero.classList.add('touched');
      if (audio && !mb.dataset.user && audio.paused && !audio.error) play();
    },
    onReveal() { hero.classList.add('done'); fl.setCount(C.petals.floatingAfterReveal); }
  });
  $('#skip').addEventListener('click', () => heart.reveal());
  if (reduce) heart.reveal();
  const imgs = [...document.querySelectorAll('#loader img')].map(i => new Promise(r => { i.complete ? r() : (i.onload = i.onerror = r); }));
  const fonts = Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 2000))]);
  Promise.all([...imgs, fonts]).then(() => setTimeout(() => { $('#loader').classList.add('out'); setTimeout(() => $('#loader').remove(), 1100); }, reduce ? 100 : 1800));
})();
