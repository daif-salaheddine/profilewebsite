/* ─────────────────────────────────────────────────────────────────────────
   main.js — Reads SITE_CONFIG and renders all page content
   ───────────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  // Use localStorage override if available (set by admin panel)
  let cfg = window.SITE_CONFIG;
  try {
    const stored = localStorage.getItem('siteConfig');
    if (stored) cfg = JSON.parse(stored);
  } catch (e) { /* ignore parse errors, fall back to file config */ }
  if (!cfg) { console.error('SITE_CONFIG not found. Ensure config.js is loaded.'); return; }

  /* ── Utility ───────────────────────────────────────────────────────────── */
  function el(tag, classes, text) {
    const e = document.createElement(tag);
    if (classes) e.className = classes;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function attr(element, pairs) {
    Object.entries(pairs).forEach(([k, v]) => element.setAttribute(k, v));
    return element;
  }

  /* ── Meta ──────────────────────────────────────────────────────────────── */
  function renderMeta(meta, pageSuffix) {
    document.title = pageSuffix ? `${pageSuffix} — ${meta.siteTitle}` : meta.siteTitle;
    let desc = document.querySelector('meta[name="description"]');
    if (!desc) {
      desc = document.createElement('meta');
      desc.name = 'description';
      document.head.appendChild(desc);
    }
    desc.content = meta.siteDescription;

    // Emoji favicon via SVG data URI
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${meta.faviconEmoji}</text></svg>`;
    document.head.appendChild(favicon);
  }

  /* ── Navigation ────────────────────────────────────────────────────────── */
  function renderNav(cfg) {
    const logo   = document.getElementById('nav-logo');
    const links  = document.getElementById('nav-links');
    const mobile = document.getElementById('nav-mobile-menu');
    if (!links) return;

    const currentPage = document.body.dataset.page;
    if (logo) logo.textContent = cfg.meta.initials || cfg.meta.siteTitle.split(' ').map(w => w[0]).join('');

    cfg.meta.navLinks.forEach(item => {
      // Desktop link
      const li = document.createElement('li');
      const a  = el('a', 'nav__link', item.label);
      a.href = item.href;
      if (item.label === 'Contact') a.classList.add('nav__link--cta');
      else if (item.page === currentPage) a.classList.add('nav__link--active');
      attr(a, { 'aria-current': item.page === currentPage ? 'page' : undefined });
      li.appendChild(a);
      links.appendChild(li);

      // Mobile link
      if (mobile && item.label !== 'Contact') {
        const ma = el('a', 'nav__mobile-link', item.label);
        ma.href = item.href;
        if (item.page === currentPage) ma.classList.add('nav__mobile-link--active');
        mobile.appendChild(ma);
      }
    });

    // Hamburger toggle
    const hamburger = document.getElementById('nav-hamburger');
    const nav = document.getElementById('nav');
    if (hamburger && nav && mobile) {
      hamburger.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('nav--open');
        hamburger.setAttribute('aria-expanded', isOpen);
        mobile.setAttribute('aria-hidden', !isOpen);
      });
      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!nav.contains(e.target)) {
          nav.classList.remove('nav--open');
          hamburger.setAttribute('aria-expanded', 'false');
          mobile.setAttribute('aria-hidden', 'true');
        }
      });
    }
  }

  /* ── Footer ────────────────────────────────────────────────────────────── */
  function renderFooter(footer) {
    const el_ = document.getElementById('footer');
    if (!el_) return;

    const inner = el('div', 'footer__inner');
    const logo  = el('a', 'footer__logo', cfg.meta.initials);
    logo.href = 'index.html';

    const nav = el('nav', 'footer__nav');
    nav.setAttribute('aria-label', 'Footer navigation');
    cfg.meta.navLinks.forEach(item => {
      const a = el('a', '', item.label);
      a.href = item.href;
      nav.appendChild(a);
    });

    const divider = el('div', 'footer__divider');

    const bottom = el('div', 'footer__bottom');
    const credit = el('span', '', `${footer.credit}`);
    const year   = el('span', '', `© ${footer.year} ${cfg.meta.siteTitle}`);
    bottom.appendChild(credit);
    bottom.appendChild(year);

    inner.append(logo, nav, divider, bottom);
    el_.appendChild(inner);
  }

  /* ── Hero ──────────────────────────────────────────────────────────────── */
  function renderHero(hero) {
    const container = document.getElementById('hero-content');
    if (!container) return;

    const textCol = el('div', 'hero__text');

    // Eyebrow: name with line
    const eyebrow = el('p', 'hero__eyebrow', cfg.meta.siteTitle);
    textCol.appendChild(eyebrow);

    // Typographic headline stack: Educator. Leader. Bridge-Builder.
    if (cfg.about && cfg.about.headlineWords && cfg.about.headlineWords.length) {
      const stack = el('h1', 'hero__headline-stack');
      cfg.about.headlineWords.forEach(w => {
        const cls = 'hero__headline-word' + (w.italic ? ' hero__headline-word--italic' : '');
        stack.appendChild(el('span', cls, w.text + '.'));
      });
      textCol.appendChild(stack);
    } else {
      textCol.appendChild(el('h1', 'hero__name js-reveal', hero.name));
    }

    // Role lines
    const roles = el('div', 'hero__roles js-reveal');
    hero.titleLines.forEach((line, i) => {
      const sep = i < hero.titleLines.length - 1 ? ' /' : '';
      roles.appendChild(el('span', '', line + sep));
    });
    textCol.appendChild(roles);

    // Tagline
    textCol.appendChild(el('p', 'hero__tagline js-reveal', hero.tagline));

    // CTAs
    const actions = el('div', 'hero__actions js-reveal');
    const cta1 = el('a', 'btn btn--primary', hero.cta.label);
    cta1.href = hero.cta.href;
    actions.appendChild(cta1);
    if (cfg.about && cfg.about.cta2) {
      const cta2 = el('a', 'btn btn--outline-light', cfg.about.cta2.label);
      cta2.href = cfg.about.cta2.href;
      actions.appendChild(cta2);
    }
    textCol.appendChild(actions);

    // Right: profile photo
    const photoCol = el('div', 'hero__photo-col js-reveal');
    if (cfg.about && cfg.about.profileImage) {
      const frame = el('div', 'hero__photo-frame');
      const img = document.createElement('img');
      img.src = cfg.about.profileImage;
      img.alt = hero.name;
      img.className = 'hero__photo';
      if (cfg.about.profileImagePosition) {
        img.style.objectPosition = cfg.about.profileImagePosition;
      }
      frame.appendChild(img);
      photoCol.appendChild(frame);
      container.classList.add('hero__content--has-photo');
    }

    container.append(textCol, photoCol);

    // Scroll hint
    const hint = document.getElementById('scroll-hint');
    if (hint) {
      hint.innerHTML = `
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <polyline points="2,5 8,11 14,5"/>
        </svg>
        <span>${hero.scrollLabel}</span>
      `;
    }
  }

  /* ── About ─────────────────────────────────────────────────────────────── */
  function renderAbout(about) {
    const container = document.getElementById('about-content');
    if (!container) return;

    // Left: bio text
    const bioCol = el('div', 'about__bio');
    bioCol.appendChild(el('span', 'section__eyebrow', about.sectionLabel));
    bioCol.appendChild(el('h2', 'section__heading js-reveal', 'About Me'));
    about.bio.forEach((para, i) => {
      const p = el('p', 'js-reveal', para);
      p.style.transitionDelay = `${i * 80}ms`;
      bioCol.appendChild(p);
    });

    // Right: portrait (if set) + highlights grid
    const sidebar = el('div', 'about__sidebar');

    if (about.profileImage) {
      const portrait = el('div', 'about__portrait js-reveal');
      const img = document.createElement('img');
      img.src = about.profileImage;
      img.alt = cfg.meta.siteTitle;
      img.className = 'about__portrait-img';
      if (about.profileImagePosition) {
        img.style.objectPosition = about.profileImagePosition;
      }
      portrait.appendChild(img);
      sidebar.appendChild(portrait);
    }

    const hlGrid = el('div', 'about__highlights js-reveal');
    about.highlights.forEach((item, i) => {
      const chip = el('div', 'highlight-chip');
      chip.style.transitionDelay = `${i * 60}ms`;
      chip.append(el('span', 'highlight-chip__icon', item.icon), el('span', '', item.label));
      hlGrid.appendChild(chip);
    });
    sidebar.appendChild(hlGrid);

    container.append(bioCol, sidebar);
  }

  /* ── Experience ────────────────────────────────────────────────────────── */
  function renderExperience(experience) {
    const list = document.getElementById('timeline-list');
    const heading = document.getElementById('experience-heading');
    if (!list) return;

    if (heading) heading.textContent = experience.sectionLabel;

    experience.items.forEach((item, i) => {
      const li = el('li', 'timeline__item js-reveal');
      li.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;

      const dot = el('div', 'timeline__dot');
      dot.setAttribute('aria-hidden', 'true');

      const content = el('div', 'timeline__content');

      const role = el('h3', 'timeline__role', item.role);
      const org  = el('p', 'timeline__org', item.org);

      const meta = el('div', 'timeline__meta');
      const periodSpan   = el('span', '', '');
      periodSpan.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1.2"/><polyline points="6,3 6,6 8,8" stroke="currentColor" stroke-width="1.2"/></svg>${item.period}`;
      const locationSpan = el('span', '', '');
      locationSpan.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 1a3.5 3.5 0 0 1 3.5 3.5C9.5 7.5 6 11 6 11S2.5 7.5 2.5 4.5A3.5 3.5 0 0 1 6 1z" stroke="currentColor" stroke-width="1.2"/><circle cx="6" cy="4.5" r="1" fill="currentColor"/></svg>${item.location}`;
      meta.append(periodSpan, locationSpan);

      // Optional entry image
      if (item.image) {
        const imgWrap = el('div', 'timeline__image-wrap');
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.role;
        img.className = 'timeline__image';
        if (item.imagePosition) img.style.objectPosition = item.imagePosition;
        imgWrap.appendChild(img);
        content.appendChild(imgWrap);
      }

      const desc = el('p', 'timeline__description', item.description);

      const tags = el('div', 'timeline__tags');
      item.tags.forEach(tag => {
        const t = el('span', 'tag', tag);
        tags.appendChild(t);
      });

      // Build optional video element (appended after tags below)
      let videoWrap = null;
      if (item.video) {
        videoWrap = el('div', 'timeline__video-wrap');
        const ytMatch    = item.video.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
        const vimeoMatch = item.video.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        if (ytMatch) {
          const iframe = document.createElement('iframe');
          iframe.src = `https://www.youtube.com/embed/${ytMatch[1]}`;
          iframe.loading = 'lazy';
          iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
          iframe.setAttribute('allowfullscreen', '');
          videoWrap.appendChild(iframe);
        } else if (vimeoMatch) {
          const iframe = document.createElement('iframe');
          iframe.src = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
          iframe.loading = 'lazy';
          iframe.setAttribute('allowfullscreen', '');
          videoWrap.appendChild(iframe);
        } else {
          const video = document.createElement('video');
          video.src = item.video;
          video.controls = true;
          video.setAttribute('playsinline', '');
          videoWrap.appendChild(video);
        }
      }

      if (videoWrap) {
        content.append(role, org, meta, desc, tags, videoWrap);
      } else {
        content.append(role, org, meta, desc, tags);
      }
      li.append(dot, content);
      list.appendChild(li);
    });
  }

  /* ── Projects ──────────────────────────────────────────────────────────── */
  function renderProjects(projects) {
    const grid = document.getElementById('projects-grid');
    const heading = document.getElementById('projects-heading');
    if (!grid) return;

    if (heading) heading.textContent = projects.sectionLabel;

    projects.items.forEach((item, i) => {
      const card = el('div', 'project-card js-reveal');
      card.dataset.accent = item.accent || 'teal';
      card.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;

      // Corner ornament
      const corner = document.createElement('img');
      corner.src = 'assets/patterns/card-corner.svg';
      corner.className = 'card__corner';
      corner.alt = '';
      corner.setAttribute('aria-hidden', 'true');

      const category = el('p', 'card__category', item.category);
      const title    = el('h3', 'card__title', item.title);
      const desc     = el('p', 'card__description', item.description);

      card.append(corner, category, title, desc);

      if (item.link) {
        const link = el('a', 'card__link', 'Learn more');
        link.href = item.link;
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
        link.innerHTML += ' <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><polyline points="2,10 10,2"/><polyline points="4,2 10,2 10,8"/></svg>';
        card.appendChild(link);
      }

      grid.appendChild(card);
    });
  }

  /* ── Contact ───────────────────────────────────────────────────────────── */
  function renderContact(contact) {
    const container = document.getElementById('contact-content');
    if (!container) return;

    // Left column
    const left = el('div', 'contact__left');

    const eyebrow = el('span', 'section__eyebrow', contact.sectionLabel);
    const heading = el('h2', 'section__heading section__heading--light js-reveal', "Let's Connect");
    const tagline = el('p', 'contact__tagline js-reveal', contact.tagline);

    const links = el('div', 'contact__links js-reveal');

    // Email link
    const emailA = el('a', 'contact__link');
    emailA.href = `mailto:${contact.email}`;
    emailA.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="2" y="4" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/><polyline points="2,4 9,10 16,4" stroke="currentColor" stroke-width="1.5"/></svg>${contact.email}`;

    // LinkedIn link
    const linkedinA = el('a', 'contact__link');
    linkedinA.href = contact.linkedin.href;
    linkedinA.setAttribute('target', '_blank');
    linkedinA.setAttribute('rel', 'noopener noreferrer');
    linkedinA.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="2" y="2" width="14" height="14" rx="3" stroke="currentColor" stroke-width="1.5"/><line x1="6" y1="8" x2="6" y2="13" stroke="currentColor" stroke-width="1.5"/><line x1="6" y1="5.5" x2="6" y2="6" stroke="currentColor" stroke-width="2"/><path d="M9 8v5m0-3c0-2 5-2 5 0v3" stroke="currentColor" stroke-width="1.5"/></svg>${contact.linkedin.label}`;

    links.append(emailA, linkedinA);

    const location = el('p', 'contact__location');
    location.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 1a4 4 0 0 1 4 4c0 3.5-4 8-4 8S3 8.5 3 5a4 4 0 0 1 4-4z" stroke="currentColor" stroke-width="1.2"/><circle cx="7" cy="5" r="1.5" fill="currentColor"/></svg>${contact.location}`;

    left.append(eyebrow, heading, tagline, links, location);

    // Right column: form
    const right = el('div', 'contact__right js-reveal');

    const form = el('form', 'contact__form');
    form.method = 'post';
    form.enctype = 'text/plain';
    form.action = `mailto:${contact.email}?subject=${encodeURIComponent(contact.formSubjectPrefix)}`;

    const nameGroup = el('div', 'form__group');
    nameGroup.innerHTML = `
      <label class="form__label" for="contact-name">Your Name</label>
      <input class="form__input" id="contact-name" name="name" type="text" placeholder="Fatima Zahra…" required minlength="2" autocomplete="name">
    `;

    const emailGroup = el('div', 'form__group');
    emailGroup.innerHTML = `
      <label class="form__label" for="contact-email">Your Email</label>
      <input class="form__input" id="contact-email" name="email" type="email" placeholder="you@example.com" required autocomplete="email">
    `;

    const msgGroup = el('div', 'form__group');
    msgGroup.innerHTML = `
      <label class="form__label" for="contact-message">Message</label>
      <textarea class="form__textarea" id="contact-message" name="message" placeholder="Tell me about your project or collaboration idea…" required minlength="10"></textarea>
    `;

    const submitBtn = el('button', 'btn btn--outline', 'Send Message');
    submitBtn.type = 'submit';

    form.append(nameGroup, emailGroup, msgGroup, submitBtn);
    right.appendChild(form);

    container.append(left, right);
  }

  /* ── Bootstrap ─────────────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;

    renderNav(cfg);
    renderFooter(cfg.footer);

    if (page === 'home') {
      renderMeta(cfg.meta);
      renderHero(cfg.hero);
      renderAbout(cfg.about);
      renderContact(cfg.contact);
    } else if (page === 'experience') {
      renderMeta(cfg.meta, 'Experience');
      renderExperience(cfg.experience);
    } else if (page === 'projects') {
      renderMeta(cfg.meta, 'Projects');
      renderProjects(cfg.projects);
    }
  });

})();
