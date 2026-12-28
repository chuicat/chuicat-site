/* ==========================================================================
   ChuiCat 隨貓隨影 (chuicat.com)
   Pure Vanilla JavaScript — Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Poster Lightbox (Click, Escape, Prev/Next, Keyboard Arrows)
     ------------------------------------------------------------------------ */
  var box = document.getElementById('lightbox');
  var img = document.getElementById('lightboxImg');
  var title = document.getElementById('lightboxTitle');
  var countEl = document.getElementById('lightboxCount');
  var closeBtn = document.getElementById('lightboxClose');
  var prevBtn = document.getElementById('lightboxPrev');
  var nextBtn = document.getElementById('lightboxNext');
  var posterButtons = Array.prototype.slice.call(document.querySelectorAll('.poster button'));
  var currentIndex = -1;
  var lastFocus = null;

  function renderPoster(index) {
    if (!posterButtons.length) return;
    currentIndex = (index + posterButtons.length) % posterButtons.length;
    var btn = posterButtons[currentIndex];
    var src = btn.getAttribute('data-full');
    var name = btn.getAttribute('data-title') || '';
    img.src = src;
    img.alt = name + ' 海報';
    title.textContent = name;
    if (countEl) {
      countEl.textContent = (currentIndex + 1) + ' / ' + posterButtons.length;
    }
  }

  function openLightbox(index) {
    lastFocus = document.activeElement;
    renderPoster(index);
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    closeBtn.focus();
  }

  function closeLightbox() {
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    img.removeAttribute('src');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    }
  }

  posterButtons.forEach(function (btn, index) {
    btn.addEventListener('click', function () {
      openLightbox(index);
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeLightbox);
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      renderPoster(currentIndex - 1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      renderPoster(currentIndex + 1);
    });
  }

  if (box) {
    box.addEventListener('click', function (e) {
      if (e.target === box) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!box || !box.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      renderPoster(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      renderPoster(currentIndex + 1);
    }
  });

  /* ------------------------------------------------------------------------
     Copy Domain Button
     ------------------------------------------------------------------------ */
  var copyBtn = document.getElementById('copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = 'chuicat.com';
      function done() {
        copyBtn.textContent = '已複製 ✓';
        setTimeout(function () {
          copyBtn.textContent = '複製域名';
        }, 1800);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          done();
        } catch (err) {
          copyBtn.textContent = 'chuicat.com';
        }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Active Navigation Highlight on Scroll
     ------------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.navlinks a[href^="#"]'));
  var sections = navLinks
    .map(function (link) {
      var target = document.querySelector(link.getAttribute('href'));
      return target ? { link: link, target: target } : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-28% 0px -60% 0px' }
    );
    sections.forEach(function (item) {
      observer.observe(item.target);
    });
  }
})();
