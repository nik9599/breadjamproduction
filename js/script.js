var SCREENS = ['home','work','services','about','contact'];

// opts.instant: jump to the top instead of smooth-scrolling (used for back/forward
// and deep links, where a long smooth scroll from the old position feels broken)
function goTo(id, opts){
  if(SCREENS.indexOf(id) === -1) id = 'home';
  opts = opts || {};
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(a=>{
    a.classList.remove('active');
    a.removeAttribute('aria-current');
  });
  document.getElementById(id).classList.add('active');
  var n=document.getElementById('nav-'+id);
  if(n){ n.classList.add('active'); n.setAttribute('aria-current','page'); }
  // the old screen was taller than the new one may be; a smooth scroll from deep in
  // a long page just shows the new page scrolling for a second, so jump when far down
  var far = window.scrollY > vpH() * 1.5;
  window.scrollTo({top:0, behavior:(opts.instant || far || prefersReducedMotion) ? 'instant' : 'smooth'});
  closeNav();
  showNav();
  if(id==='work') loadThumbs();
  document.dispatchEvent(new CustomEvent('screen-change', { detail: id }));
  if(!opts.fromHistory && location.hash !== '#'+id){
    history.pushState(null, '', id === 'home' ? location.pathname + location.search : '#'+id);
  }
  setTimeout(onSharedScroll, 50);
}

function setNavOpen(open){
  var links = document.getElementById('nav-links');
  var ham = document.querySelector('.nav-ham');
  links.classList.toggle('open', open);
  document.querySelector('nav').classList.toggle('menu-open', open);
  if(ham){
    ham.setAttribute('aria-expanded', open ? 'true' : 'false');
    ham.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
}
function toggleNav(){
  setNavOpen(!document.getElementById('nav-links').classList.contains('open'));
}
function closeNav(){ setNavOpen(false); }

// In-page links (#work, #contact…) switch screens instead of jumping to an anchor,
// so every nav link is a real, keyboard-focusable, shareable URL.
document.addEventListener('click', function(e){
  var a = e.target.closest('a[href^="#"]');
  if(a){
    var id = a.getAttribute('href').slice(1);
    if(SCREENS.indexOf(id) !== -1){ e.preventDefault(); goTo(id); return; }
  }
  // tap outside the open mobile menu closes it
  var links = document.getElementById('nav-links');
  if(links.classList.contains('open') && !e.target.closest('#nav-links, .nav-ham')) closeNav();
});
document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeNav(); });
window.addEventListener('popstate', function(){
  goTo(location.hash.slice(1) || 'home', {instant:true, fromHistory:true});
});

function filterWork(cat,btn){
  document.querySelectorAll('.f-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.film-card').forEach(c=>{
    c.style.display=(cat==='all'||c.dataset.cat===cat)?'block':'none';
  });
  onSharedScroll();
}

// Shown when a Vimeo thumbnail can't be fetched: dark tile with the film's initials.
function setPlaceholder(img, id){
  var ph = document.createElement('div');
  ph.className = 'film-thumb-placeholder';
  var init = document.createElement('span');
  init.className = 'thumb-brand-init';
  init.textContent = (img.alt || '').split(/\s+/).filter(Boolean).slice(0,2).map(function(w){ return w[0]; }).join('').toUpperCase();
  ph.appendChild(init);
  img.style.display = 'none';
  img.parentElement.insertBefore(ph, img);
}

function loadThumbs(){
  document.querySelectorAll('img[data-vimeo]').forEach(function(img){
    if(img.src) return;
    var id = img.getAttribute('data-vimeo');
    fetch('https://vimeo.com/api/oembed.json?url=https://vimeo.com/'+id+'&width=640')
      .then(function(r){return r.json()})
      .then(function(d){
        if(d.thumbnail_url){
          img.src = d.thumbnail_url;
          img.style.display='block';
        }
      })
      .catch(function(){
        img.parentElement.querySelector('.film-thumb-placeholder') || setPlaceholder(img,id);
      });
  });

  document.querySelectorAll('img[data-youtube]').forEach(function(img){
    if(img.src) return;
    var id = img.getAttribute('data-youtube');
    img.src = 'https://img.youtube.com/vi/'+id+'/hqdefault.jpg';
    img.style.display = 'block';
    img.onerror = function(){
      img.src = 'https://img.youtube.com/vi/'+id+'/mqdefault.jpg';
    };
  });
}

document.addEventListener('DOMContentLoaded', function(){
  loadThumbs();
});

// Real visible viewport size. window.innerWidth/innerHeight can grow on mobile
// browsers when content overflows (the layout viewport stretches to fit it), and the
// intro square is sized from the viewport, so using them made it grow on every scroll.
function vpW(){ return document.documentElement.clientWidth; }
function vpH(){ return document.documentElement.clientHeight; }

var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;

function initReveal(){
  var targets = document.querySelectorAll(
    '.section-rule, .svc-card, .stat, .team-card, .ai-svc-card, .svc-row-item, ' +
    '.oc-card, .founder-id, .founder-story-quote, .founder-story-body, .ai-box, ' +
    '.cd-box, .film-card, .belief-quote, .contact-body > div'
  );
  targets.forEach(function(el, i){
    el.classList.add('reveal');
    el.style.transitionDelay = (i % 6) * 70 + 'ms';
  });
  if(prefersReducedMotion || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        var el = entry.target;
        el.classList.add('is-visible');
        io.unobserve(el);
        var delay = parseFloat(el.style.transitionDelay) || 0;
        setTimeout(function(){ el.style.transitionDelay = ''; }, delay + 900);
      }
    });
  }, {threshold:0.15, rootMargin:'0px 0px -60px 0px'});
  targets.forEach(function(el){ io.observe(el); });
}

function initMagnets(){
  if(prefersReducedMotion || isCoarsePointer) return;
  var els = document.querySelectorAll('.btn, .play-circle, .soc-btn, .f-btn, .nav-logo');
  els.forEach(function(el){
    el.addEventListener('mousemove', function(e){
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.25;
      var y = (e.clientY - r.top - r.height / 2) * 0.25;
      el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    });
    el.addEventListener('mouseleave', function(){ el.style.transform = ''; });
  });
}

function initCursor(){
  if(prefersReducedMotion || isCoarsePointer) return;
  var dot = document.createElement('div');
  dot.className = 'cursor-dot';
  document.body.appendChild(dot);
  document.body.classList.add('has-custom-cursor');
  var cx = -100, cy = -100, queued = false;
  window.addEventListener('mousemove', function(e){
    cx = e.clientX; cy = e.clientY;
    if(queued) return;
    queued = true;
    requestAnimationFrame(function(){
      queued = false;
      dot.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%)';
    });
  }, { passive: true });
  var growSelector = 'a, button, .film-card, .c-item, input, textarea, select';
  document.addEventListener('mouseover', function(e){
    if(e.target.closest('.hero-image-block')){ dot.classList.add('grow-xl'); return; }
    if(e.target.closest(growSelector)) dot.classList.add('grow');
  });
  document.addEventListener('mouseout', function(e){
    if(e.target.closest('.hero-image-block')){ dot.classList.remove('grow-xl'); return; }
    if(e.target.closest(growSelector)) dot.classList.remove('grow');
  });
}

function initMarquee(){
  document.querySelectorAll('.marquee-track, .hero-slider-inner').forEach(function(track){
    Array.from(track.children).forEach(function(item){
      var clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  });
  // the copies were made before the poster thumbnails arrived; fetch theirs too
  loadThumbs();
}

function initHeroVideos(){
  var blocks = document.querySelectorAll('.hero-image-block');
  blocks.forEach(function(block, i){
    var iframe = block.querySelector('.hero-video');
    var poster = block.querySelector('.hero-poster');
    if(!iframe || !iframe.dataset.src) return;
    // src is set by initVideoVisibility when the card first comes into view

    if(!poster) return;
    var hidden = false;
    var hidePoster = function(){
      if(hidden) return;
      hidden = true;
      poster.classList.add('hero-poster-hide');
    };
    iframe.addEventListener('load', function(){
      setTimeout(hidePoster, 1200);
    }, {once:true});
    // Safety net: reveal the video even if the load event never arrives
    // (e.g. blocked by a CSP, ad blocker, or offline).
    block.addEventListener('video-start', function(){ setTimeout(hidePoster, 4000); }, {once:true});
  });
}

var scrollUpdaters = [];
function registerScrollUpdater(measure, render){
  scrollUpdaters.push({measure:measure, render:render});
}
var scrollTicking = false;
function scrollTick(){
  scrollTicking = false;
  // one failing animation must not stop the others, so each runs in its own try
  var states = scrollUpdaters.map(function(u){ try { return u.measure(); } catch(e){ console.error(e); return null; } });
  scrollUpdaters.forEach(function(u, i){
    if(states[i] === null) return;
    try { u.render(states[i]); } catch(e){ console.error(e); }
  });
}
function onSharedScroll(){
  if(!scrollTicking){ window.requestAnimationFrame(scrollTick); scrollTicking = true; }
}
window.addEventListener('scroll', onSharedScroll, { passive: true });
window.addEventListener('resize', onSharedScroll, { passive: true });

function initHeroReveal(){
  var wrapper = document.getElementById('introWrapper');
  var stage = document.getElementById('introStage');
  var square = document.getElementById('animationSquare');
  var text = document.getElementById('introText');
  if(!wrapper || !stage || !square) return;

  function syncWidth(){ stage.style.width = vpW() + 'px'; }
  syncWidth();
  window.addEventListener('resize', syncWidth, { passive: true });

  var BASE_SIZE = 160;
  var BUFFER = 1.05;
  var MAX_ROTATION = 365;

  var lastProgress = -1;
  var lastState = '';

  function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }

  function measure(){
    return { rect: wrapper.getBoundingClientRect(), viewportH: vpH(), wrapperH: wrapper.offsetHeight };
  }

  function render(m){
    var rect = m.rect, viewportH = m.viewportH;

    // Only switch to position:fixed once the section's natural (in-flow) top has already
    // scrolled to the top of the viewport (rect.top <= 0) — at that instant fixed top:0
    // matches exactly where the element already was, so there's no jump. Pinning any
    // earlier would snap the element from its natural in-flow position straight up to the
    // viewport top, jumping over (and covering) whatever content is still on screen above it.
    var state = rect.top > 0 ? 'before' : (rect.bottom <= viewportH ? 'after' : 'pinned');
    if(state !== lastState){
      stage.classList.toggle('is-pinned', state === 'pinned');
      stage.classList.toggle('is-past', state === 'after');
      lastState = state;
    }

    var scrollDistance = m.wrapperH - viewportH;
    var totalSpan = viewportH + Math.max(scrollDistance, 0);
    var progress = Math.min(1, Math.max(0, (viewportH - rect.top) / totalSpan));
    if(progress === lastProgress) return;
    lastProgress = progress;

    var eased = prefersReducedMotion ? progress : easeOutCubic(progress);

    var diagonal = Math.sqrt(vpW() * vpW() + viewportH * viewportH);
    var maxScale = (diagonal / BASE_SIZE) * BUFFER;
    var rotation = MAX_ROTATION * eased;
    // The wrapper's "before" state (approaching, not yet pinned) always spans about one
    // full viewport height of scroll no matter what — that's just how long it takes an
    // element to scroll from the bottom edge to the top. If the square takes that whole
    // window to grow, you get a long stretch of a half-grown yellow shape floating below
    // the reel with dead space around it. Finish the grow well before that window ends
    // (55% of the way through) so the section reads as solid yellow for the remainder,
    // instead of stretching the "still forming" look out for a full screen of scrolling.
    var SCALE_COMPLETE_AT = 0.55;
    var scaleProgress = Math.min(1, progress / SCALE_COMPLETE_AT);
    var scale = 1 + (maxScale - 1) * scaleProgress;

    square.style.transform = 'translate3d(0,0,0) rotate(' + rotation + 'deg) scale3d(' + scale + ',' + scale + ',1)';

    if(text){
      var textOpacity = Math.max(0, (eased - 0.35) / 0.65);
      text.style.opacity = textOpacity;
      text.style.pointerEvents = textOpacity > 0.5 ? 'auto' : 'none';
    }
  }

  registerScrollUpdater(measure, render);
  render(measure());
}

function initHeroWordRotate(){
  var el = document.getElementById('hero-word');
  if(!el) return;
  var words = el.getAttribute('data-words').split(',');
  var i = 0;
  setInterval(function(){
    el.classList.add('swap');
    setTimeout(function(){
      i = (i + 1) % words.length;
      el.textContent = words[i];
      el.classList.remove('swap');
    }, 400);
  }, 2600);
}

function initCountUp(){
  var els = document.querySelectorAll('.stat-n, .hs-n');
  var targets = [];
  els.forEach(function(el){
    var match = el.textContent.trim().match(/^(\d+)(.*)$/);
    if(!match) return;
    el.dataset.target = match[1];
    el.dataset.suffix = match[2];
    targets.push(el);
  });
  if(targets.length === 0) return;

  function animate(el){
    var target = parseInt(el.dataset.target, 10);
    var suffix = el.dataset.suffix;
    if(prefersReducedMotion){ el.textContent = target + suffix; return; }
    el.textContent = '0' + suffix;
    var duration = 1400;
    var start = null;
    function step(ts){
      if(!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target) + suffix;
      if(progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  if(!('IntersectionObserver' in window)){
    targets.forEach(function(el){ el.textContent = el.dataset.target + el.dataset.suffix; });
    return;
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        animate(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, {threshold:0.4});
  targets.forEach(function(el){ io.observe(el); });
}

function sizeIframeCover(container, iframe, buffer){
  if(!iframe) return;
  var VIDEO_ASPECT = 16 / 9;
  var w = container.clientWidth, h = container.clientHeight;
  if(!w || !h) return;
  var iw, ih;
  if(w / h > VIDEO_ASPECT){ iw = w * buffer; ih = iw / VIDEO_ASPECT; }
  else { ih = h * buffer; iw = ih * VIDEO_ASPECT; }
  iframe.style.width = iw + 'px';
  iframe.style.height = ih + 'px';
}

function initSvcVideos(){
  var BUFFER = 1.15;
  var cards = document.querySelectorAll('.svc-card');
  cards.forEach(function(card){
    var stack = card.querySelector('.svc-stack') || card;
    var iframe = card.querySelector('.svc-video-frame');
    if(!iframe || !iframe.dataset.src) return;
    sizeIframeCover(stack, iframe, BUFFER);
    var loadVideo = function(){
      if(iframe.src) return;
      sizeIframeCover(stack, iframe, BUFFER);
      iframe.src = iframe.dataset.src;
    };
    card.addEventListener('mouseenter', function(){ loadVideo(); vimeoCommand(iframe, 'play'); });
    card.addEventListener('mouseleave', function(){ vimeoCommand(iframe, 'pause'); });
    card.addEventListener('svc-activate', loadVideo, { once: true });
  });

  window.addEventListener('resize', function(){
    cards.forEach(function(card){
      var stack = card.querySelector('.svc-stack') || card;
      sizeIframeCover(stack, card.querySelector('.svc-video-frame'), BUFFER);
    });
  }, { passive: true });
}

function initGridScale(){
  var wrapper = document.getElementById('gridScaleWrapper');
  var stage = document.getElementById('gridScaleStage');
  var grid = document.getElementById('gridScaleGrid');
  if(!wrapper || !stage || !grid) return;

  var cells = grid.querySelectorAll('.grid-scale-cell');

  // narrow viewports make cells tall and narrow, so a 3x zoom-in crops way too
  // tight to read — dial the zoom back instead of disabling the effect outright
  var isMobile = window.matchMedia('(max-width:720px)').matches;
  var SCALE_FROM = isMobile ? 1.6 : 3;

  function syncWidth(){ stage.style.width = vpW() + 'px'; }
  syncWidth();
  window.addEventListener('resize', syncWidth, { passive: true });

  function sizeCells(){
    cells.forEach(function(cell){
      sizeIframeCover(cell, cell.querySelector('.grid-scale-frame'), 1.1);
    });
  }
  sizeCells();
  window.addEventListener('resize', sizeCells, { passive: true });

  // Moving many live video embeds at once is what made this section stutter: scaling all
  // nine Vimeo iframes every scroll frame ran at ~30fps, with only the centre one live it
  // holds 60fps. So while the page is scrolling, the eight outer tiles show a still frame
  // of their own video and the centre stays live; ~0.2s after scrolling stops the live
  // videos fade back in. The zoom itself is unchanged.
  var CENTER = Math.floor(cells.length / 2);
  cells.forEach(function(cell, i){
    if(i === CENTER) return;
    var iframe = cell.querySelector('.grid-scale-frame');
    var m = iframe && iframe.dataset.src && iframe.dataset.src.match(/video\/(\d+)/);
    if(!m) return;
    var still = document.createElement('img');
    still.className = 'grid-scale-still';
    still.alt = '';
    still.decoding = 'async';
    still.loading = 'lazy';
    still.src = 'https://vumbnail.com/' + m[1] + '_large.jpg';
    still.onerror = function(){ still.remove(); cell.classList.remove('has-still'); };
    cell.appendChild(still);
    cell.classList.add('has-still');
  });
  var moving = false, settleTimer = null;
  function setMoving(on){
    if(on === moving) return;
    moving = on;
    grid.classList.toggle('is-moving', on);
  }

  var lastState = '';

  function measure(){
    return { rect: wrapper.getBoundingClientRect(), viewportH: vpH(), wrapperH: wrapper.offsetHeight };
  }

  function render(m){
    var rect = m.rect, viewportH = m.viewportH;

    var state = rect.top > 0 ? 'before' : (rect.bottom <= viewportH ? 'after' : 'pinned');
    if(state !== lastState){
      stage.classList.toggle('is-pinned', state === 'pinned');
      stage.classList.toggle('is-past', state === 'after');
      lastState = state;
    }

    var scrollDistance = m.wrapperH - viewportH;
    var totalSpan = Math.max(scrollDistance, 1);
    var progress = Math.min(1, Math.max(0, -rect.top / totalSpan));
    var eased = prefersReducedMotion ? progress : 1 - Math.pow(1 - progress, 3);
    var scale = SCALE_FROM - (SCALE_FROM - 1) * eased;
    grid.style.transform = 'scale(' + scale + ')';

    var inView = rect.bottom > 0 && rect.top < viewportH;
    if(inView){
      setMoving(true);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function(){ setMoving(false); }, 180);
    } else {
      setMoving(false);
    }
  }

  registerScrollUpdater(measure, render);
  render(measure());
}

// Touch screens (phones, tablets) have no hover, so the hover effects on the
// service cards and Work film cards never ran there. Instead, play the same effect
// on the one card nearest the middle of the screen as you scroll — like hovering it.
// Only play the background videos that are actually on screen. Every Vimeo embed decodes
// video continuously, and with the reel (16), grid (9) and service cards (4) all running the
// page dropped to ~30fps. Videos are loaded the first time they come near the viewport and
// paused/resumed through Vimeo's postMessage player API as they leave/enter it.
function vimeoCommand(iframe, method){
  if(!iframe.src || !iframe.contentWindow) return;
  iframe.contentWindow.postMessage(JSON.stringify({ method: method }), 'https://player.vimeo.com');
}
function initVideoVisibility(){
  var targets = [];
  document.querySelectorAll('.hero-image-block').forEach(function(b){ targets.push({box:b, iframe:b.querySelector('.hero-video'), margin:'200px'}); });
  document.querySelectorAll('.grid-scale-cell').forEach(function(c){ targets.push({box:c, iframe:c.querySelector('.grid-scale-frame'), margin:'600px'}); });
  targets = targets.filter(function(t){ return t.iframe && t.iframe.dataset.src; });

  function load(t){
    if(t.iframe.src) return;
    t.iframe.src = t.iframe.dataset.src;
    t.box.dispatchEvent(new Event('video-start'));
  }
  if(!('IntersectionObserver' in window)){ targets.forEach(load); return; }

  // near the viewport: load (once)
  var preload = {};
  // actually visible: play, otherwise pause
  var playIO = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      var t = entry.target.__video;
      if(entry.isIntersecting){ load(t); vimeoCommand(t.iframe, 'play'); }
      else vimeoCommand(t.iframe, 'pause');
    });
  }, { threshold: 0 });
  targets.forEach(function(t){
    t.box.__video = t;
    var io = preload[t.margin] || (preload[t.margin] = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){ load(entry.target.__video); preload[t.margin].unobserve(entry.target); }
      });
    }, { rootMargin: t.margin + ' 0px' }));
    io.observe(t.box);
    playIO.observe(t.box);
  });
  // a freshly loaded iframe starts playing on its own (autoplay); pause it straight away
  // if it has already left the screen by the time it loads
  targets.forEach(function(t){
    t.iframe.addEventListener('load', function(){
      var r = t.box.getBoundingClientRect();
      var visible = r.bottom > 0 && r.top < vpH() && r.right > 0 && r.left < vpW() && document.getElementById('home').classList.contains('active');
      if(!visible) vimeoCommand(t.iframe, 'pause');
    });
  });
  // leaving the home screen hides these boxes (display:none) without an intersection
  // change being guaranteed in every browser, so pause them explicitly
  // (coming back, the observer reports the visible ones as intersecting again and plays them)
  document.addEventListener('screen-change', function(e){
    if(e.detail !== 'home') targets.forEach(function(t){ vimeoCommand(t.iframe, 'pause'); });
  });
}

function initTouchActivate(){
  if(!isCoarsePointer) return;
  var groups = [
    document.querySelectorAll('.svc-card'),
    document.querySelectorAll('.film-card')
  ];
  var BAND = 0.3; // card centre must be within 30% of the viewport height from the middle

  function measure(){
    var mid = vpH() / 2;
    return groups.map(function(cards){
      var best = null, bestDist = Infinity;
      cards.forEach(function(card){
        var r = card.getBoundingClientRect();
        if(!r.width || !r.height) return; // on a hidden screen or filtered out
        var dist = Math.abs(r.top + r.height / 2 - mid);
        if(dist < bestDist){ bestDist = dist; best = card; }
      });
      return bestDist <= vpH() * BAND ? best : null;
    });
  }
  function render(winners){
    groups.forEach(function(cards, i){
      cards.forEach(function(card){
        var on = card === winners[i];
        if(on === card.classList.contains('is-active')) return;
        card.classList.toggle('is-active', on);
        if(card.classList.contains('svc-card')){
          if(on) card.dispatchEvent(new Event('svc-activate'));
          var f = card.querySelector('.svc-video-frame');
          if(f) vimeoCommand(f, on ? 'play' : 'pause');
        }
      });
    });
  }
  registerScrollUpdater(measure, render);
  render(measure());
}

var navEl = null;
function showNav(){ if(navEl) navEl.classList.remove('nav-hidden'); }

function initNavAutoHide(){
  navEl = document.querySelector('nav');
  if(!navEl) return;
  var lastY = window.scrollY;
  var THRESHOLD = 8;     // ignore tiny jitters (momentum scrolling, address bar)
  var SHOW_AT_TOP = 120; // always visible near the top of the page

  function measure(){ return window.scrollY; }
  function render(y){
    var delta = y - lastY;
    if(Math.abs(delta) < THRESHOLD) return;
    var menuOpen = document.getElementById('nav-links').classList.contains('open');
    var hide = delta > 0 && y > SHOW_AT_TOP && !menuOpen;
    navEl.classList.toggle('nav-hidden', hide);
    lastY = y;
  }

  registerScrollUpdater(measure, render);
}

document.addEventListener('DOMContentLoaded', function(){
  initMarquee();
  initHeroVideos();
  initVideoVisibility();
  initReveal();
  initMagnets();
  initCursor();
  initHeroReveal();
  initHeroWordRotate();
  initCountUp();
  initNavAutoHide();
  initSvcVideos();
  initGridScale();
  initTouchActivate();
  var start = location.hash.slice(1);
  if(start && start !== 'home' && SCREENS.indexOf(start) !== -1) goTo(start, {instant:true, fromHistory:true});
});

function handleForm(e){
  e.preventDefault();
  var btn = e.target.querySelector('.form-submit');
  btn.textContent = "Sent! We'll be in touch shortly.";
  btn.style.borderColor = 'var(--gold)';
  btn.disabled = true;
}
