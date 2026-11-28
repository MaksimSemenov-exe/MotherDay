/* =========================================================
   Сайт-подарок для мамы Светланы — логика
   Без зависимостей, работает офлайн (file://)
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------------------------------------------
     1. Лепестки на фоне
     ------------------------------------------------------- */
  var petalLayer = document.getElementById('petals');
  if (petalLayer && !reduceMotion) {
    var PETALS = window.innerWidth < 640 ? 10 : 18;
    for (var p = 0; p < PETALS; p++) {
      var petal = document.createElement('span');
      petal.className = 'petal';
      var size = 7 + Math.random() * 9;
      petal.style.left = (Math.random() * 100) + 'vw';
      petal.style.width = size + 'px';
      petal.style.height = size + 'px';
      petal.style.opacity = (0.25 + Math.random() * 0.4).toFixed(2);
      petal.style.animationDuration = (11 + Math.random() * 12).toFixed(1) + 's';
      petal.style.animationDelay = (-Math.random() * 18).toFixed(1) + 's';
      petal.style.setProperty('--sway', (Math.random() * 160 - 80).toFixed(0) + 'px');
      if (p % 4 === 0) petal.style.background = 'linear-gradient(135deg,#f6dcb8,#e8bd8a)';
      petalLayer.appendChild(petal);
    }
  }

  /* -------------------------------------------------------
     2. Появление секций при прокрутке
     ------------------------------------------------------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* -------------------------------------------------------
     3. Музыка
     ------------------------------------------------------- */
  var audio      = document.getElementById('audio');
  var soundBtn   = document.getElementById('sound');
  var soundLabel = document.getElementById('soundLabel');
  var playBtn    = document.getElementById('playBtn');
  var barFill    = document.getElementById('barFill');
  var musicCard  = document.querySelector('.music-card');
  var trackStatus = document.getElementById('trackStatus');
  var trackNote   = document.getElementById('trackNote');
  var trackModal  = document.getElementById('trackModal');

  // Сюда можно вписать название трека, который положишь в assets/pesnya.mp3
  var TRACK_TITLE = '';

  var source = null;    // playable URL
  var hasTrack = false;

  function setPlaying(isPlaying) {
    soundBtn.setAttribute('aria-pressed', String(isPlaying));
    soundLabel.textContent = isPlaying ? 'Пауза' : 'Музыка';
    soundBtn.title = isPlaying ? 'Поставить на паузу' : 'Включить музыку';
    if (musicCard) musicCard.classList.toggle('is-playing', isPlaying);
    if (playBtn) playBtn.textContent = isPlaying ? '❚❚ Пауза' : '▶ Включить';
  }

  function useTrack(url) {
    source = url;
    hasTrack = true;
    audio.src = url;
    soundLabel.textContent = 'Музыка';
    if (trackStatus) {
      trackStatus.textContent = TRACK_TITLE
        ? '«' + TRACK_TITLE + '» — Стас Пьеха'
        : 'Твоя любимая песня включается одним касанием.';
    }
    if (trackNote) {
      trackNote.textContent = 'Нажми «Включить» — и пусть играет громче. ❤';
    }
  }

  // Ищем файл рядом: сначала .mp3, потом .ogg / .m4a / .wav
  var CANDIDATES = [
    'assets/pesnya.mp3',
    'assets/pesnya.m4a',
    'assets/pesnya.ogg',
    'assets/pesnya.wav'
  ];

  var isFileProtocol = window.location.protocol === 'file:';

  function tryCandidates(index) {
    if (index >= CANDIDATES.length) {
      if (!hasTrack && !isFileProtocol) showNoTrackState();
      return;
    }
    var url = CANDIDATES[index];

    // При открытии двойным кликом (file://) fetch запрещён — проверяем через <audio>
    if (isFileProtocol) {
      probeWithAudio(url, function (ok) {
        if (ok) useTrack(url);
        else tryCandidates(index + 1);
      });
      return;
    }

    fetch(url, { method: 'HEAD' })
      .then(function (res) {
        if (res.ok) useTrack(url);
        else tryCandidates(index + 1);
      })
      .catch(function () { tryCandidates(index + 1); });
  }

  function probeWithAudio(url, done) {
    var probe = new Audio();
    var settled = false;
    function finish(ok) {
      if (settled) return;
      settled = true;
      probe.removeAttribute('src');
      probe.load();
      done(ok);
    }
    probe.addEventListener('loadedmetadata', function () { finish(true); });
    probe.addEventListener('error', function () { finish(false); });
    setTimeout(function () { finish(false); }, 4000);
    probe.preload = 'metadata';
    probe.src = url;
  }

  function showNoTrackState() {
    hasTrack = false;
    if (playBtn) playBtn.textContent = '♪ Где песня?';
    if (trackStatus) {
      trackStatus.textContent = 'Здесь зазвучит песня, которую ты любишь.';
    }
  }

  function playAudio() {
    if (!hasTrack) {
      trackModal.hidden = false;
      return;
    }
    var promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(function () {
        setPlaying(false);
      });
    }
  }

  function toggleAudio() {
    if (!hasTrack) { trackModal.hidden = false; return; }
    if (audio.paused) playAudio();
    else audio.pause();
  }

  audio.addEventListener('play', function () { setPlaying(true); });
  audio.addEventListener('pause', function () { setPlaying(false); });
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration || !isFinite(audio.duration)) return;
    if (barFill) barFill.style.width = ((audio.currentTime / audio.duration) * 100).toFixed(2) + '%';
  });
  audio.addEventListener('ended', function () {
    if (barFill) barFill.style.width = '0%';
  });

  soundBtn.addEventListener('click', toggleAudio);
  if (playBtn) playBtn.addEventListener('click', toggleAudio);

  tryCandidates(0);

  /* -------------------------------------------------------
     4. Кнопка на обложке: «Открыть подарок»
     ------------------------------------------------------- */
  var startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.addEventListener('click', function () {
      var target = document.getElementById('photo');
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      // Пробуем запустить музыку «в продолжение» клика
      if (hasTrack && audio.paused) playAudio();
    });
  }

  /* -------------------------------------------------------
     5. Конверт с письмом
     ------------------------------------------------------- */
  var envelope = document.getElementById('envelope');
  var envelopeHint = document.getElementById('envelopeHint');
  var letterPaper = document.getElementById('letterPaper');
  var foldBtn = document.getElementById('foldBtn');

  function openLetter() {
    if (envelope.classList.contains('is-open')) return;
    envelope.classList.add('is-open');
    envelope.setAttribute('aria-expanded', 'true');
    envelope.setAttribute('aria-label', 'Закрыть письмо');
    if (envelopeHint) envelopeHint.classList.add('is-hidden');

    letterPaper.hidden = false;
    // даём браузеру отрисовать, затем запускаем плавное появление
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        letterPaper.classList.add('is-shown');
        letterPaper.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });
    burst(window.innerWidth / 2, window.innerHeight * 0.45, 26);
  }

  function closeLetter() {
    letterPaper.classList.remove('is-shown');
    envelope.classList.remove('is-open');
    envelope.setAttribute('aria-expanded', 'false');
    envelope.setAttribute('aria-label', 'Открыть письмо');
    if (envelopeHint) envelopeHint.classList.remove('is-hidden');
    setTimeout(function () {
      if (!envelope.classList.contains('is-open')) letterPaper.hidden = true;
    }, 500);
    if (envelope) envelope.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }

  if (envelope) {
    envelope.addEventListener('click', function () {
      if (envelope.classList.contains('is-open')) closeLetter();
      else openLetter();
    });
  }
  if (foldBtn) foldBtn.addEventListener('click', closeLetter);

  /* -------------------------------------------------------
     6. Кнопка «Обнять» + счётчик
     ------------------------------------------------------- */
  var hugBtn = document.getElementById('hugBtn');
  var hugModal = document.getElementById('hugModal');
  var hugClose = document.getElementById('hugClose');
  var hugAgain = document.getElementById('hugAgain');
  var hugCount = document.getElementById('hugCount');
  var hugs = 0;

  var STORAGE_KEY = 'mama-hugs';

  try {
    var saved = parseInt(window.localStorage.getItem(STORAGE_KEY) || '0', 10);
    if (!isNaN(saved) && saved > 0) hugs = saved;
  } catch (e) { /* localStorage может быть недоступен на file:// */ }

  function renderHugs() {
    if (hugCount) hugCount.textContent = hugs;
  }
  renderHugs();

  function sendHug() {
    hugs++;
    renderHugs();
    try { window.localStorage.setItem(STORAGE_KEY, String(hugs)); } catch (e) {}

    var rect = hugBtn.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 70);

    var box = hugModal.querySelector('.modal__box');
    if (box) {
      box.style.animation = 'none';
      void box.offsetWidth;
      box.style.animation = '';
    }
  }

  if (hugBtn) {
    hugBtn.addEventListener('click', function () {
      hugModal.hidden = false;
      sendHug();
    });
  }
  if (hugAgain) hugAgain.addEventListener('click', sendHug);
  if (hugClose) hugClose.addEventListener('click', function () { hugModal.hidden = true; });
  if (hugModal) {
    hugModal.addEventListener('click', function (e) {
      if (e.target === hugModal) hugModal.hidden = true;
    });
  }

  /* -------------------------------------------------------
     7. Модалка «где песня»
     ------------------------------------------------------- */
  var trackClose = document.getElementById('trackClose');
  if (trackClose) trackClose.addEventListener('click', function () { trackModal.hidden = true; });
  if (trackModal) {
    trackModal.addEventListener('click', function (e) {
      if (e.target === trackModal) trackModal.hidden = true;
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!hugModal.hidden) hugModal.hidden = true;
      if (!trackModal.hidden) trackModal.hidden = true;
    }
  });

  /* -------------------------------------------------------
     8. Конфетти из сердечек на canvas
     ------------------------------------------------------- */
  var canvas = document.getElementById('confetti');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var particles = [];
  var rafId = null;
  var COLORS = ['#e2a9a2', '#c17a5e', '#c9a15b', '#f3c9bd', '#b96f6a', '#f6dcb8'];

  function resizeCanvas() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  if (canvas) {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function drawHeart(x, y, size, rotation, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(0, 1, -3, -4, -8, -4);
    ctx.bezierCurveTo(-16, -4, -16, 5, -16, 5);
    ctx.bezierCurveTo(-16, 11, -9, 16, 0, 22);
    ctx.bezierCurveTo(9, 16, 16, 11, 16, 5);
    ctx.bezierCurveTo(16, 5, 16, -4, 8, -4);
    ctx.bezierCurveTo(3, -4, 0, 1, 0, 4);
    ctx.closePath();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.vy += pt.g;
      pt.vx *= 0.995;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.rot += pt.vr;
      pt.life -= 1;
      var alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      drawHeart(pt.x, pt.y, pt.size, pt.rot, pt.color, alpha);
      if (pt.life <= 0 || pt.y > window.innerHeight + 60) particles.splice(i, 1);
    }
    if (particles.length) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function burst(x, y, count) {
    if (!ctx) return;
    var n = reduceMotion ? 8 : count;
    for (var i = 0; i < n; i++) {
      var angle = (-Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 1.5;
      var speed = 3 + Math.random() * 9;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        g: 0.16 + Math.random() * 0.12,
        size: 8 + Math.random() * 16,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 90 + Math.random() * 60,
        maxLife: 150
      });
    }
    particles.forEach(function (pt) { if (pt.maxLife < pt.life) pt.maxLife = pt.life; });
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------
     9. Мелочи: фото не загрузилось — показываем заглушку
     ------------------------------------------------------- */
  var mamaPhoto = document.getElementById('mamaPhoto');
  if (mamaPhoto) {
    mamaPhoto.addEventListener('error', function () {
      var frame = mamaPhoto.parentNode;
      frame.classList.add('is-empty');
      frame.innerHTML = '<div class="photo-fallback">Положи фото<br><code>assets/mama.jpg</code></div>';
    });
  }
})();
