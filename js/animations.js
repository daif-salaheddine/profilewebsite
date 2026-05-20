/* ─────────────────────────────────────────────────────────────────────────
   animations.js — Scroll-reveal, progress bar, nav scroll behavior
   Runs after main.js has rendered all DOM content (deferred).
   ───────────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  /* ── Scroll-progress bar ─────────────────────────────────────────────── */
  const progressBar = document.getElementById('progress-bar');

  function updateProgress() {
    if (!progressBar) return;
    const scrolled  = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) { progressBar.style.width = '0%'; return; }
    progressBar.style.width = `${(scrolled / maxScroll) * 100}%`;
  }

  /* ── Nav scroll behaviour ────────────────────────────────────────────── */
  const nav = document.getElementById('nav');
  const IS_HOME = document.body.dataset.page === 'home';
  const SCROLL_THRESHOLD = 80;

  function updateNav() {
    if (!nav) return;
    if (IS_HOME) {
      if (window.scrollY > SCROLL_THRESHOLD) {
        nav.classList.remove('nav--transparent');
        nav.classList.add('nav--scrolled');
      } else {
        nav.classList.add('nav--transparent');
        nav.classList.remove('nav--scrolled');
      }
    }
  }

  /* ── Scroll-reveal via IntersectionObserver ──────────────────────────── */
  function initReveal() {
    const targets = document.querySelectorAll('.js-reveal');
    if (!targets.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      targets.forEach(t => t.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(t => observer.observe(t));
  }

  /* ── Active section nav highlight (home page) ────────────────────────── */
  function initActiveSectionHighlight() {
    if (!IS_HOME) return;
    const sections   = document.querySelectorAll('main section[id]');
    const navAnchors = document.querySelectorAll('.nav__link:not(.nav__link--cta)');
    if (!sections.length || !navAnchors.length) return;

    function onScroll() {
      let current = '';
      sections.forEach(section => {
        const top = section.getBoundingClientRect().top;
        if (top <= window.innerHeight * 0.4) current = section.id;
      });
      navAnchors.forEach(a => {
        const href = a.getAttribute('href') || '';
        if (href.includes(current)) a.classList.add('nav__link--active');
        else if (!a.classList.contains('nav__link--cta')) a.classList.remove('nav__link--active');
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── Highlight chip stagger on reveal ───────────────────────────────── */
  function initChipStagger() {
    const grid = document.querySelector('.about__highlights');
    if (!grid) return;
    const chips = grid.querySelectorAll('.highlight-chip');
    chips.forEach((chip, i) => {
      chip.style.transitionDelay = `${i * 55}ms`;
    });
  }

  /* ── Combined scroll handler ─────────────────────────────────────────── */
  let ticking = false;
  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateProgress();
        updateNav();
        ticking = false;
      });
      ticking = true;
    }
  }

  /* ── Init ────────────────────────────────────────────────────────────── */
  window.addEventListener('scroll', onScroll, { passive: true });
  updateProgress();
  updateNav();

  // Wait for main.js to finish rendering content before attaching observers
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initReveal();
      initActiveSectionHighlight();
      initChipStagger();
    });
  } else {
    // DOM already ready (deferred scripts run after DOMContentLoaded)
    // Use a short timeout to ensure main.js renderAll() has completed
    setTimeout(() => {
      initReveal();
      initActiveSectionHighlight();
      initChipStagger();
    }, 50);
  }

})();
