/* The Dhun download page. No cookies, and nothing personal is sent anywhere: the only request this page makes is a
   visit count (section 0), and only once COUNTER is set. */
(function () {
  'use strict';

  /* 0. Counting: GoatCounter (open source, no cookies, no personal data) counts visits, where they came from, and
        clicks on anything with data-goatcounter-click. Off while COUNTER is empty; count.js skips localhost itself.
        Set it to the site's count URL: 'https://<code>.goatcounter.com/count'. */
  var COUNTER = '';
  if (COUNTER && /^https?:$/.test(location.protocol)) {
    var gc = document.createElement('script');
    gc.async = true;
    gc.src = 'https://gc.zgo.at/count.js';
    gc.setAttribute('data-goatcounter', COUNTER);
    document.head.appendChild(gc);
  }

  var html = document.documentElement;
  var os = (/\bis-(windows|mac|phone|other)\b/.exec(html.className) || [])[1] || 'other';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* Copy text, with the old way for browsers (and in-app browsers) without the clipboard API. */
  function copyText(text) {
    function legacy() {
      var a = document.createElement('textarea');
      a.value = text; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(a); return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, legacy);
    }
    return Promise.resolve(legacy());
  }

  /* iOS Safari applies :active (the switch's press) only when a touch listener exists. */
  document.addEventListener('touchstart', function () {}, { passive: true });

  /* 1. The hero switch starts on, then flicks off once the type has loaded. Click it to flip it yourself. */
  var card = $('.hero-card');
  var sw = card && $('.hero-switch', card);
  function endIntro() { html.classList.remove('intro'); }
  if (html.classList.contains('intro')) {
    var go = function () { setTimeout(endIntro, 650); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
  }
  if (sw) sw.addEventListener('click', function () {
    endIntro();
    var on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    card.setAttribute('data-state', on ? 'on' : 'off');
  });

  /* 2. The main button fits the computer. */
  var get = $('.js-get'), meta = $('.js-get-meta');
  if (get && os === 'mac') {
    get.textContent = 'Get the Mac beta';
    get.setAttribute('href', '#mac');
    get.setAttribute('data-goatcounter-click', 'mac-beta-hero');
    meta.innerHTML = 'Apple Silicon, macOS 14 or later. Also on <a href="#windows">Windows</a>.';
    var win = $('.js-dl-win'), mac = $('.js-dl-mac');
    if (win && mac) { win.className = win.className.replace('btn-ink', 'btn-line'); mac.className = mac.className.replace('btn-line', 'btn-ink'); }
  } else if (meta && os === 'other') {
    meta.innerHTML = 'Dhun runs on Windows, and there’s a <a href="#mac">Mac beta</a>.';
  }

  /* 3. When the Windows download starts, say what Windows is about to ask. */
  var status = $('.hero .status');
  if (get && status) get.addEventListener('click', function () {
    if (get.getAttribute('href').charAt(0) === '#') return;
    status.textContent = 'Downloading. If Windows says “Windows protected your PC”, click More info, then Run anyway.';
  });

  /* 4. Phones: send this page to a computer. Each [data-send] block has a share button, a copy button and a status line.
        The link carries ?ref=phone, so the counter can tell how many phone visits come back on a computer. */
  var url = location.protocol === 'file:' ? location.href.split(/[?#]/)[0] : location.origin + location.pathname + '?ref=phone';
  $$('[data-send]').forEach(function (box) {
    var share = $('.js-share', box), copy = $('.js-copy', box), said = $('.status', box);
    if (!share || !copy) return;
    function copyLink() {
      copyText(url).then(function (ok) {
        said.textContent = ok ? 'Link copied. Send it to yourself and open it on your computer.' : 'Copy this link: ' + url;
      });
    }
    if (navigator.share) {
      share.addEventListener('click', function () {
        navigator.share({ title: 'Dhun: free, open source voice typing', text: 'Open this on your computer: Dhun, free and open source voice typing for Windows and Mac.', url: url })
          .catch(function (e) { if (!e || e.name !== 'AbortError') copyLink(); });
      });
    } else {
      share.hidden = true;                         /* no share sheet here (most in-app browsers): copying is the way */
      copy.className = copy.className.replace('btn-line', 'btn-ink');
    }
    copy.addEventListener('click', copyLink);
  });

  /* 5. Copy buttons on commands. */
  $$('[data-copy]').forEach(function (b) {
    var label = b.textContent;
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy')).then(function (ok) {
        b.textContent = ok ? 'Copied' : 'Select it';
        setTimeout(function () { b.textContent = label; }, 1600);
      });
    });
  });

  /* 6. The demo: hold the key (on screen, or the real one) and it listens; let go and the clean text lands.
        It moves only while someone holds the key. */
  var stage = $('[data-demo]');
  if (!stage) return;
  var key = $('.js-key', stage), hint = $('.try-hint', stage);
  var words = $$('.said-text .w', stage), bars = $$('.demo-pill .bars i', stage);
  var keyName = os === 'mac' ? 'Right Option' : 'Right Ctrl';
  var keyCode = os === 'mac' ? 'AltRight' : 'ControlRight';
  var hintText = os === 'phone' ? 'Try it: press and hold the key' : 'Try it: hold ' + keyName + ' on your keyboard, or this key';
  key.textContent = keyName;
  hint.textContent = hintText;

  var held = false, shown = 0, wordTimer = 0, barTimer = 0, hintTimer = 0, inView = false;
  function setPhase(p) { stage.setAttribute('data-phase', p); }
  function press() {
    if (held) return;
    held = true; shown = 0;
    key.classList.add('is-down');
    stage.classList.remove('played');
    words.forEach(function (w) { w.classList.remove('on'); });
    setPhase('listen');
    wordTimer = setInterval(function () { if (shown < words.length) words[shown++].classList.add('on'); }, 190);
    if (!reduce) barTimer = setInterval(function () {
      bars.forEach(function (b) { b.style.height = (4 + Math.random() * 13).toFixed(1) + 'px'; });
    }, 100);
  }
  function release(cancelled) {
    if (!held) return;
    held = false;
    key.classList.remove('is-down');
    clearInterval(wordTimer); clearInterval(barTimer);
    bars.forEach(function (b) { b.style.height = ''; });
    words.forEach(function (w) { w.classList.add('on'); });
    if (cancelled || shown === 0) {
      setPhase('done');
      if (!cancelled) {
        hint.textContent = 'Keep holding while you talk';
        clearTimeout(hintTimer);
        hintTimer = setTimeout(function () { hint.textContent = hintText; }, 1800);
      }
      return;
    }
    stage.classList.add('played');
    setPhase('done');
  }

  key.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    if (key.setPointerCapture) key.setPointerCapture(e.pointerId);
    press();
  });
  key.addEventListener('pointerup', function () { release(false); });
  key.addEventListener('pointercancel', function () { release(true); });
  key.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  key.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); }
  });
  key.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(false); }
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: 0.35 }).observe(stage);
  }
  document.addEventListener('keydown', function (e) {
    if (e.target === key) return;
    if (e.code === keyCode) { if (!e.repeat && inView) press(); }
    else if (held) release(true);                  /* another key means a shortcut, not a dictation */
  });
  document.addEventListener('keyup', function (e) {
    if (e.target !== key && e.code === keyCode) release(false);
  });
  window.addEventListener('blur', function () { release(true); });
})();
