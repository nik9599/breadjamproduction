function goTo(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(a=>a.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  var n=document.getElementById('nav-'+id);
  if(n)n.classList.add('active');
  window.scrollTo({top:0,behavior:'smooth'});
  document.getElementById('nav-links').classList.remove('open');
  if(id==='work') loadThumbs();
}
function toggleNav(){
  document.getElementById('nav-links').classList.toggle('open');
}

function filterWork(cat,btn){
  document.querySelectorAll('.f-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.film-card').forEach(c=>{
    c.style.display=(cat==='all'||c.dataset.cat===cat)?'block':'none';
  });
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
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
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
  window.addEventListener('mousemove', function(e){
    dot.style.left = e.clientX + 'px';
    dot.style.top = e.clientY + 'px';
  });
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
}

function initHeroVideos(){
  var blocks = document.querySelectorAll('.hero-image-block');
  blocks.forEach(function(block, i){
    var iframe = block.querySelector('.hero-video');
    var poster = block.querySelector('.hero-poster');
    if(!iframe || !iframe.dataset.src) return;
    setTimeout(function(){
      iframe.src = iframe.dataset.src;
    }, i * 150);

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
    // Safety net: reveal the video even if the poster thumbnail never loads
    // (e.g. the oEmbed fetch is blocked by a CSP, ad blocker, or offline).
    setTimeout(hidePoster, i * 150 + 4000);
  });
}

var scrollUpdaters = [];
function registerScrollUpdater(measure, render){
  scrollUpdaters.push({measure:measure, render:render});
}
var scrollTicking = false;
function scrollTick(){
  scrollTicking = false;
  var states = scrollUpdaters.map(function(u){ return u.measure(); });
  scrollUpdaters.forEach(function(u, i){ u.render(states[i]); });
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

  function syncWidth(){ stage.style.width = window.innerWidth + 'px'; }
  syncWidth();
  window.addEventListener('resize', syncWidth, { passive: true });

  var BASE_SIZE = 160;
  var BUFFER = 1.05;
  var MAX_ROTATION = 365;

  var lastProgress = -1;
  var lastState = '';

  function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }

  function measure(){
    return { rect: wrapper.getBoundingClientRect(), viewportH: window.innerHeight, wrapperH: wrapper.offsetHeight };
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

    var diagonal = Math.sqrt(window.innerWidth * window.innerWidth + window.innerHeight * window.innerHeight);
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
    card.addEventListener('mouseenter', function(){
      if(iframe.src) return;
      iframe.src = iframe.dataset.src;
    }, { once: true });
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
  var iframes = grid.querySelectorAll('.grid-scale-frame');
  var loaded = false;

  // narrow viewports make cells tall and narrow, so a 3x zoom-in crops way too
  // tight to read — dial the zoom back instead of disabling the effect outright
  var isMobile = window.matchMedia('(max-width:720px)').matches;
  var SCALE_FROM = isMobile ? 1.6 : 3;

  function syncWidth(){ stage.style.width = window.innerWidth + 'px'; }
  syncWidth();
  window.addEventListener('resize', syncWidth, { passive: true });

  function sizeCells(){
    cells.forEach(function(cell){
      sizeIframeCover(cell, cell.querySelector('.grid-scale-frame'), 1.1);
    });
  }
  sizeCells();
  window.addEventListener('resize', sizeCells, { passive: true });

  function load(){
    if(loaded) return;
    loaded = true;
    iframes.forEach(function(iframe, i){
      setTimeout(function(){ iframe.src = iframe.dataset.src; }, i * 100);
    });
  }
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){ load(); io.disconnect(); }
      });
    }, { rootMargin: '600px 0px' });
    io.observe(wrapper);
  } else {
    load();
  }

  var lastState = '';

  function measure(){
    return { rect: wrapper.getBoundingClientRect(), viewportH: window.innerHeight, wrapperH: wrapper.offsetHeight };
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
  }

  registerScrollUpdater(measure, render);
  render(measure());
}

function initNavAutoHide(){
  var nav = document.querySelector('nav');
  if(!nav) return;

  function measure(){
    return window.scrollY;
  }
  function render(scrollY){
    nav.classList.toggle('nav-hidden', scrollY > 0);
  }

  registerScrollUpdater(measure, render);
  render(measure());
}

document.addEventListener('DOMContentLoaded', function(){
  initMarquee();
  initHeroVideos();
  initReveal();
  initMagnets();
  initCursor();
  initHeroReveal();
  initHeroWordRotate();
  initCountUp();
  initNavAutoHide();
  initSvcVideos();
  initGridScale();
});

function handleForm(e){
  e.preventDefault();
  var btn = e.target.querySelector('.form-submit');
  btn.textContent = "Sent! We'll be in touch shortly.";
  btn.style.borderColor = 'var(--gold)';
  btn.disabled = true;
}
