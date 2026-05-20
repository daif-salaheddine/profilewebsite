/* ─────────────────────────────────────────────────────────────────────────
   admin.js — Admin panel logic
   ───────────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  /* ── State ─────────────────────────────────────────────────────────────── */
  let cfg;

  function loadConfig() {
    try {
      const stored = localStorage.getItem('siteConfig');
      if (stored) {
        cfg = JSON.parse(stored);
        return;
      }
    } catch (e) { /* fall through */ }
    // Deep-clone the file config so we don't mutate window.SITE_CONFIG
    cfg = JSON.parse(JSON.stringify(window.SITE_CONFIG));
  }

  function saveConfig() {
    localStorage.setItem('siteConfig', JSON.stringify(cfg));
    showToast('Changes saved');
  }

  /* ── Toast notification ────────────────────────────────────────────────── */
  function showToast(msg, type) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'toast toast--visible' + (type === 'error' ? ' toast--error' : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.className = 'toast'; }, 2800);
  }

  /* ── Password gate ─────────────────────────────────────────────────────── */
  function initPasswordGate() {
    const gate    = document.getElementById('password-gate');
    const panel   = document.getElementById('admin-panel');
    const form    = document.getElementById('password-form');
    const input   = document.getElementById('password-input');
    const errMsg  = document.getElementById('password-error');

    // Check if already authenticated this session
    if (sessionStorage.getItem('adminAuth') === '1') {
      gate.style.display = 'none';
      panel.style.display = 'flex';
      return;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const password = window.SITE_CONFIG.meta.adminPassword || 'admin123';
      if (input.value === password) {
        sessionStorage.setItem('adminAuth', '1');
        gate.style.display = 'none';
        panel.style.display = 'flex';
        errMsg.style.display = 'none';
      } else {
        errMsg.style.display = 'block';
        input.value = '';
        input.focus();
      }
    });
  }

  /* ── Tab navigation ────────────────────────────────────────────────────── */
  function initTabs() {
    const tabBtns    = document.querySelectorAll('.tab-btn');
    const tabPanels  = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('tab-btn--active'));
        tabPanels.forEach(p => p.classList.remove('tab-panel--active'));
        btn.classList.add('tab-btn--active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('tab-panel--active');
      });
    });
  }

  /* ── Utility ───────────────────────────────────────────────────────────── */
  function input(id, value, placeholder) {
    const el = document.getElementById(id);
    if (el) { el.value = value || ''; if (placeholder) el.placeholder = placeholder; }
    return el;
  }

  function textarea(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value || '';
    return el;
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function makeEl(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 1 — GENERAL
  ═════════════════════════════════════════════════════════════════════════ */
  function populateGeneral() {
    input('g-siteTitle',    cfg.meta.siteTitle);
    input('g-siteDesc',     cfg.meta.siteDescription);
    input('g-initials',     cfg.meta.initials);
    input('g-heroName',     cfg.hero.name);
    input('g-heroTagline',  cfg.hero.tagline);
    input('g-ctaLabel',     cfg.hero.cta.label);
    input('g-ctaHref',      cfg.hero.cta.href);
    input('g-scrollLabel',  cfg.hero.scrollLabel);
    renderTitleLines();
  }

  function renderTitleLines() {
    const container = document.getElementById('title-lines-list');
    container.innerHTML = '';
    cfg.hero.titleLines.forEach((line, i) => {
      const row = makeEl('div', 'list-row');
      row.innerHTML = `
        <input class="admin-input" value="${escHtml(line)}" data-index="${i}" placeholder="Title line">
        <button class="icon-btn icon-btn--danger" data-del-title="${i}" title="Remove">✕</button>
      `;
      container.appendChild(row);
    });
    container.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        cfg.hero.titleLines[inp.dataset.index] = inp.value;
      });
    });
    container.querySelectorAll('[data-del-title]').forEach(btn => {
      btn.addEventListener('click', () => {
        cfg.hero.titleLines.splice(+btn.dataset.delTitle, 1);
        renderTitleLines();
      });
    });
  }

  function saveGeneral() {
    cfg.meta.siteTitle   = val('g-siteTitle');
    cfg.meta.siteDescription = val('g-siteDesc');
    cfg.meta.initials    = val('g-initials');
    cfg.hero.name        = val('g-heroName');
    cfg.hero.tagline     = val('g-heroTagline');
    cfg.hero.cta.label   = val('g-ctaLabel');
    cfg.hero.cta.href    = val('g-ctaHref');
    cfg.hero.scrollLabel = val('g-scrollLabel');
    saveConfig();
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 2 — ABOUT
  ═════════════════════════════════════════════════════════════════════════ */
  function populateAbout() {
    renderBioList();
    renderHighlightsList();
    updateImagePreview(cfg.about.profileImage);
  }

  function renderBioList() {
    const container = document.getElementById('bio-list');
    container.innerHTML = '';
    cfg.about.bio.forEach((para, i) => {
      const row = makeEl('div', 'list-row list-row--vertical');
      row.innerHTML = `
        <div class="list-row__header">
          <span class="list-row__label">Paragraph ${i + 1}</span>
          <button class="icon-btn icon-btn--danger" data-del-bio="${i}" title="Remove">✕</button>
        </div>
        <textarea class="admin-textarea" data-index="${i}" rows="3">${escHtml(para)}</textarea>
      `;
      container.appendChild(row);
    });
    container.querySelectorAll('textarea').forEach(ta => {
      ta.addEventListener('input', () => { cfg.about.bio[ta.dataset.index] = ta.value; });
    });
    container.querySelectorAll('[data-del-bio]').forEach(btn => {
      btn.addEventListener('click', () => {
        cfg.about.bio.splice(+btn.dataset.delBio, 1);
        renderBioList();
      });
    });
  }

  function renderHighlightsList() {
    const container = document.getElementById('highlights-list');
    container.innerHTML = '';
    cfg.about.highlights.forEach((item, i) => {
      const row = makeEl('div', 'list-row');
      row.innerHTML = `
        <input class="admin-input admin-input--sm" value="${escHtml(item.icon)}" data-hl-icon="${i}" placeholder="Emoji" style="width:60px">
        <input class="admin-input" value="${escHtml(item.label)}" data-hl-label="${i}" placeholder="Label" style="flex:1">
        <button class="icon-btn icon-btn--danger" data-del-hl="${i}" title="Remove">✕</button>
      `;
      container.appendChild(row);
    });
    container.querySelectorAll('[data-hl-icon]').forEach(inp => {
      inp.addEventListener('input', () => { cfg.about.highlights[inp.dataset.hlIcon].icon = inp.value; });
    });
    container.querySelectorAll('[data-hl-label]').forEach(inp => {
      inp.addEventListener('input', () => { cfg.about.highlights[inp.dataset.hlLabel].label = inp.value; });
    });
    container.querySelectorAll('[data-del-hl]').forEach(btn => {
      btn.addEventListener('click', () => {
        cfg.about.highlights.splice(+btn.dataset.delHl, 1);
        renderHighlightsList();
      });
    });
  }

  function updateImagePreview(src) {
    const preview    = document.getElementById('image-preview');
    const removeBtn  = document.getElementById('remove-image-btn');
    const posSection = document.getElementById('img-pos-section');
    const posImg     = document.getElementById('img-pos-img');
    if (!preview) return;
    if (src) {
      preview.src = src;
      preview.style.display = 'block';
      if (removeBtn) removeBtn.style.display = 'inline-flex';
      if (posImg) posImg.src = src;
      if (posSection) posSection.style.display = 'block';
      syncPositioner();
    } else {
      preview.src = '';
      preview.style.display = 'none';
      if (removeBtn) removeBtn.style.display = 'none';
      if (posSection) posSection.style.display = 'none';
    }
  }

  /* ── Image positioner ─────────────────────────────────────────────────── */
  function parsePos(str) {
    if (!str) return [50, 50];
    const m = String(str).match(/([\d.]+)%\s+([\d.]+)%/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [50, 50];
  }

  function syncPositioner() {
    const img    = document.getElementById('img-pos-img');
    const coords = document.getElementById('img-pos-coords');
    if (!img) return;
    const [px, py] = parsePos(cfg.about.profileImagePosition);
    img.style.objectPosition = `${px}% ${py}%`;
    if (coords) coords.textContent = `Position: ${Math.round(px)}% × ${Math.round(py)}%`;
  }

  function initImagePositioner() {
    const frame = document.getElementById('img-pos-frame');
    const img   = document.getElementById('img-pos-img');
    if (!frame || !img || frame._posInit) return;
    frame._posInit = true;

    let dragging = false;
    let lastX, lastY;

    function applyPos(px, py) {
      cfg.about.profileImagePosition = `${Math.round(px)}% ${Math.round(py)}%`;
      img.style.objectPosition = `${px}% ${py}%`;
      const coords = document.getElementById('img-pos-coords');
      if (coords) coords.textContent = `Position: ${Math.round(px)}% × ${Math.round(py)}%`;
    }

    function onStart(clientX, clientY) {
      dragging = true;
      lastX = clientX;
      lastY = clientY;
      frame.classList.add('grabbing');
    }

    function onMove(clientX, clientY) {
      if (!dragging) return;
      const dx = clientX - lastX;
      const dy = clientY - lastY;
      lastX = clientX;
      lastY = clientY;
      // sensitivity: dragging one frame-width changes position by ~100%
      const sensitivity = 100 / frame.offsetWidth;
      const [px, py] = parsePos(cfg.about.profileImagePosition);
      applyPos(
        Math.max(0, Math.min(100, px - dx * sensitivity)),
        Math.max(0, Math.min(100, py - dy * sensitivity))
      );
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      frame.classList.remove('grabbing');
      saveConfig();
    }

    frame.addEventListener('mousedown',  (e) => { onStart(e.clientX, e.clientY); e.preventDefault(); });
    document.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    document.addEventListener('mouseup',   () => onEnd());

    frame.addEventListener('touchstart', (e) => { onStart(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); }, { passive: false });
    document.addEventListener('touchmove', (e) => { if (dragging) { onMove(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('touchend',  () => onEnd());

    syncPositioner();
  }

  function saveAbout() {
    saveConfig();
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 3 — EXPERIENCE
  ═════════════════════════════════════════════════════════════════════════ */
  let editingExpIndex = null;
  let expCurrentImage = '';
  let expCurrentImagePosition = '50% 50%';
  let expCurrentVideo = '';

  function populateExperience() {
    renderExperienceList();
    clearExpForm();
  }

  function renderExperienceList() {
    const container = document.getElementById('exp-list');
    container.innerHTML = '';
    if (!cfg.experience.items.length) {
      container.innerHTML = '<p class="empty-msg">No experience entries yet.</p>';
      return;
    }
    cfg.experience.items.forEach((item, i) => {
      const row = makeEl('div', 'exp-row');
      row.innerHTML = `
        <div class="exp-row__info">
          <strong>${escHtml(item.role)}</strong>
          <span>${escHtml(item.org)} · ${escHtml(item.period)}</span>
        </div>
        <div class="exp-row__actions">
          <button class="icon-btn" data-edit-exp="${i}" title="Edit">✎</button>
          <button class="icon-btn icon-btn--danger" data-del-exp="${i}" title="Delete">✕</button>
        </div>
      `;
      container.appendChild(row);
    });
    container.querySelectorAll('[data-edit-exp]').forEach(btn => {
      btn.addEventListener('click', () => openExpForm(+btn.dataset.editExp));
    });
    container.querySelectorAll('[data-del-exp]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this experience entry?')) {
          cfg.experience.items.splice(+btn.dataset.delExp, 1);
          if (editingExpIndex === +btn.dataset.delExp) clearExpForm();
          renderExperienceList();
          saveConfig();
        }
      });
    });
  }

  function updateExpImagePreview(src) {
    const preview     = document.getElementById('exp-image-preview');
    const removeBtn   = document.getElementById('remove-exp-image-btn');
    const toggleBtn   = document.getElementById('exp-pos-toggle-btn');
    const posSection  = document.getElementById('exp-pos-section');
    const posImg      = document.getElementById('exp-pos-img');
    if (!preview) return;
    if (src) {
      preview.src = src;
      preview.style.display = 'block';
      if (removeBtn) removeBtn.style.display = 'inline-flex';
      if (toggleBtn) toggleBtn.style.display = 'inline-flex';
      if (posImg) posImg.src = src;
      syncExpPositioner();
    } else {
      preview.src = '';
      preview.style.display = 'none';
      if (removeBtn) removeBtn.style.display = 'none';
      if (toggleBtn) toggleBtn.style.display = 'none';
      if (posSection) posSection.style.display = 'none';
    }
  }

  function syncExpPositioner() {
    const img    = document.getElementById('exp-pos-img');
    const coords = document.getElementById('exp-pos-coords');
    if (!img) return;
    const [px, py] = parsePos(expCurrentImagePosition);
    img.style.objectPosition = `${px}% ${py}%`;
    if (coords) coords.textContent = `Position: ${Math.round(px)}% × ${Math.round(py)}%`;
  }

  function updateExpVideoPreview(src) {
    const wrap     = document.getElementById('exp-video-preview-wrap');
    const preview  = document.getElementById('exp-video-preview');
    const urlInput = document.getElementById('exp-video-url');
    if (!wrap || !preview) return;
    preview.innerHTML = '';
    if (src) {
      const ytMatch    = src.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
      const vimeoMatch = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      if (ytMatch) {
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube.com/embed/${ytMatch[1]}`;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;';
        preview.appendChild(iframe);
      } else if (vimeoMatch) {
        const iframe = document.createElement('iframe');
        iframe.src = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
        iframe.allow = 'autoplay; fullscreen; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;';
        preview.appendChild(iframe);
      } else {
        const video = document.createElement('video');
        video.src = src;
        video.controls = true;
        video.style.cssText = 'width:100%;height:100%;display:block;';
        preview.appendChild(video);
      }
      wrap.style.display = 'block';
      if (urlInput && !src.startsWith('data:')) urlInput.value = src;
    } else {
      wrap.style.display = 'none';
      if (urlInput) urlInput.value = '';
    }
  }

  function initExpImagePositioner() {
    const frame = document.getElementById('exp-pos-frame');
    const img   = document.getElementById('exp-pos-img');
    if (!frame || !img || frame._posInit) return;
    frame._posInit = true;

    let dragging = false;
    let lastX, lastY;

    function applyPos(px, py) {
      expCurrentImagePosition = `${Math.round(px)}% ${Math.round(py)}%`;
      img.style.objectPosition = `${px}% ${py}%`;
      const coords = document.getElementById('exp-pos-coords');
      if (coords) coords.textContent = `Position: ${Math.round(px)}% × ${Math.round(py)}%`;
    }

    function onStart(cx, cy) { dragging = true; lastX = cx; lastY = cy; frame.classList.add('grabbing'); }
    function onMove(cx, cy) {
      if (!dragging) return;
      const s = 100 / frame.offsetWidth;
      const [px, py] = parsePos(expCurrentImagePosition);
      applyPos(Math.max(0, Math.min(100, px - (cx - lastX) * s)),
               Math.max(0, Math.min(100, py - (cy - lastY) * s)));
      lastX = cx; lastY = cy;
    }
    function onEnd() { if (dragging) { dragging = false; frame.classList.remove('grabbing'); } }

    frame.addEventListener('mousedown',  (e) => { onStart(e.clientX, e.clientY); e.preventDefault(); });
    document.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    document.addEventListener('mouseup',   () => onEnd());
    frame.addEventListener('touchstart', (e) => { onStart(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); }, { passive: false });
    document.addEventListener('touchmove', (e) => { if (dragging) { onMove(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('touchend',  () => onEnd());
  }

  function openExpForm(index) {
    editingExpIndex = index;
    const item = cfg.experience.items[index];
    input('exp-role',     item.role);
    input('exp-org',      item.org);
    input('exp-period',   item.period);
    input('exp-location', item.location);
    textarea('exp-desc',  item.description);
    input('exp-tags',     (item.tags || []).join(', '));
    expCurrentImage = item.image || '';
    expCurrentImagePosition = item.imagePosition || '50% 50%';
    expCurrentVideo = item.video || '';
    updateExpImagePreview(expCurrentImage);
    updateExpVideoPreview(expCurrentVideo);
    document.getElementById('exp-form-title').textContent = 'Edit Entry';
    document.getElementById('exp-form').style.display = 'block';
    document.getElementById('exp-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearExpForm() {
    editingExpIndex = null;
    expCurrentImage = '';
    expCurrentImagePosition = '50% 50%';
    expCurrentVideo = '';
    ['exp-role','exp-org','exp-period','exp-location','exp-desc','exp-tags'].forEach(id => {
      const e = document.getElementById(id);
      if (e) e.value = '';
    });
    updateExpImagePreview('');
    updateExpVideoPreview('');
    document.getElementById('exp-form-title').textContent = 'Add New Entry';
    document.getElementById('exp-form').style.display = 'block';
  }

  function saveExpEntry() {
    const role = val('exp-role');
    if (!role) { showToast('Role is required', 'error'); return; }
    const entry = {
      role,
      org:         val('exp-org'),
      period:      val('exp-period'),
      location:    val('exp-location'),
      description: document.getElementById('exp-desc').value.trim(),
      tags:        val('exp-tags').split(',').map(t => t.trim()).filter(Boolean),
      image:         expCurrentImage,
      imagePosition: expCurrentImagePosition,
      video:         expCurrentVideo
    };
    if (editingExpIndex !== null) {
      cfg.experience.items[editingExpIndex] = entry;
    } else {
      cfg.experience.items.unshift(entry);
    }
    clearExpForm();
    renderExperienceList();
    saveConfig();
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 4 — PROJECTS
  ═════════════════════════════════════════════════════════════════════════ */
  let editingProjIndex = null;

  function populateProjects() {
    renderProjectsList();
    clearProjForm();
  }

  function renderProjectsList() {
    const container = document.getElementById('proj-list');
    container.innerHTML = '';
    if (!cfg.projects.items.length) {
      container.innerHTML = '<p class="empty-msg">No projects yet.</p>';
      return;
    }
    cfg.projects.items.forEach((item, i) => {
      const row = makeEl('div', 'exp-row');
      row.innerHTML = `
        <div class="exp-row__info">
          <strong>${escHtml(item.title)}</strong>
          <span class="accent-dot accent-dot--${escHtml(item.accent)}">${escHtml(item.category)}</span>
        </div>
        <div class="exp-row__actions">
          <button class="icon-btn" data-edit-proj="${i}" title="Edit">✎</button>
          <button class="icon-btn icon-btn--danger" data-del-proj="${i}" title="Delete">✕</button>
        </div>
      `;
      container.appendChild(row);
    });
    container.querySelectorAll('[data-edit-proj]').forEach(btn => {
      btn.addEventListener('click', () => openProjForm(+btn.dataset.editProj));
    });
    container.querySelectorAll('[data-del-proj]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this project?')) {
          cfg.projects.items.splice(+btn.dataset.delProj, 1);
          if (editingProjIndex === +btn.dataset.delProj) clearProjForm();
          renderProjectsList();
          saveConfig();
        }
      });
    });
  }

  function openProjForm(index) {
    editingProjIndex = index;
    const item = cfg.projects.items[index];
    input('proj-title',    item.title);
    input('proj-category', item.category);
    textarea('proj-desc',  item.description);
    input('proj-link',     item.link || '');
    const accentSel = document.getElementById('proj-accent');
    if (accentSel) accentSel.value = item.accent || 'teal';
    document.getElementById('proj-form-title').textContent = 'Edit Project';
    document.getElementById('proj-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearProjForm() {
    editingProjIndex = null;
    ['proj-title','proj-category','proj-desc','proj-link'].forEach(id => {
      const e = document.getElementById(id);
      if (e) e.value = '';
    });
    const accentSel = document.getElementById('proj-accent');
    if (accentSel) accentSel.value = 'teal';
    document.getElementById('proj-form-title').textContent = 'Add New Project';
  }

  function saveProjEntry() {
    const title = val('proj-title');
    if (!title) { showToast('Title is required', 'error'); return; }
    const entry = {
      title,
      category:    val('proj-category'),
      description: document.getElementById('proj-desc').value.trim(),
      accent:      document.getElementById('proj-accent').value || 'teal',
      link:        val('proj-link') || null
    };
    if (editingProjIndex !== null) {
      cfg.projects.items[editingProjIndex] = entry;
    } else {
      cfg.projects.items.push(entry);
    }
    clearProjForm();
    renderProjectsList();
    saveConfig();
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 5 — CONTACT
  ═════════════════════════════════════════════════════════════════════════ */
  function populateContact() {
    input('c-email',         cfg.contact.email);
    input('c-linkedinHref',  cfg.contact.linkedin.href);
    input('c-linkedinLabel', cfg.contact.linkedin.label);
    textarea('c-tagline',    cfg.contact.tagline);
    input('c-location',      cfg.contact.location);
    input('c-footerCredit',  cfg.footer.credit);
    input('c-footerYear',    cfg.footer.year);
  }

  function saveContact() {
    cfg.contact.email          = val('c-email');
    cfg.contact.linkedin.href  = val('c-linkedinHref');
    cfg.contact.linkedin.label = val('c-linkedinLabel');
    cfg.contact.tagline        = document.getElementById('c-tagline').value.trim();
    cfg.contact.location       = val('c-location');
    cfg.footer.credit          = val('c-footerCredit');
    cfg.footer.year            = parseInt(val('c-footerYear'), 10) || new Date().getFullYear();
    saveConfig();
  }

  /* ════════════════════════════════════════════════════════════════════════
     TAB 6 — SETTINGS
  ═════════════════════════════════════════════════════════════════════════ */
  function populateSettings() {
    // Password field is blank intentionally
  }

  function savePassword() {
    const newPass = val('s-newPassword');
    const confirm_ = val('s-confirmPassword');
    if (!newPass) { showToast('Password cannot be empty', 'error'); return; }
    if (newPass !== confirm_) { showToast('Passwords do not match', 'error'); return; }
    cfg.meta.adminPassword = newPass;
    saveConfig();
    document.getElementById('s-newPassword').value = '';
    document.getElementById('s-confirmPassword').value = '';
    showToast('Password updated — export config.js to make it permanent');
  }

  function resetToFile() {
    if (!confirm('This will discard all unsaved changes and reload the original config.js. Continue?')) return;
    localStorage.removeItem('siteConfig');
    cfg = JSON.parse(JSON.stringify(window.SITE_CONFIG));
    populateAll();
    showToast('Reset to original config.js');
  }

  /* ════════════════════════════════════════════════════════════════════════
     EXPORT config.js
  ═════════════════════════════════════════════════════════════════════════ */
  function exportConfig() {
    const json   = JSON.stringify(cfg, null, 2);
    const output = `window.SITE_CONFIG = ${json};\n`;
    const blob   = new Blob([output], { type: 'text/javascript' });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement('a');
    a.href     = url;
    a.download = 'config.js';
    a.click();
    URL.revokeObjectURL(url);
    showToast('config.js downloaded — replace the existing file in your project folder');
  }

  /* ── Populate all tabs ─────────────────────────────────────────────────── */
  function populateAll() {
    populateGeneral();
    populateAbout();
    populateExperience();
    populateProjects();
    populateContact();
    populateSettings();
  }

  /* ── HTML escape ────────────────────────────────────────────────────────── */
  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ── Event wiring ──────────────────────────────────────────────────────── */
  function wireEvents() {
    // General tab
    document.getElementById('save-general').addEventListener('click', saveGeneral);
    document.getElementById('add-title-line').addEventListener('click', () => {
      cfg.hero.titleLines.push('New line');
      renderTitleLines();
    });

    // About tab
    document.getElementById('save-about').addEventListener('click', saveAbout);
    document.getElementById('add-bio-para').addEventListener('click', () => {
      cfg.about.bio.push('New paragraph…');
      renderBioList();
    });
    document.getElementById('add-highlight').addEventListener('click', () => {
      cfg.about.highlights.push({ icon: '⭐', label: 'New highlight' });
      renderHighlightsList();
    });

    // Image positioner
    initImagePositioner();
    const resetPosBtn = document.getElementById('img-pos-reset');
    if (resetPosBtn) {
      resetPosBtn.addEventListener('click', () => {
        cfg.about.profileImagePosition = '50% 50%';
        syncPositioner();
        saveConfig();
      });
    }

    // Profile image upload
    const imageInput = document.getElementById('profile-image-input');
    if (imageInput) {
      imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Please select an image file', 'error'); return; }
        if (file.size > 2 * 1024 * 1024) { showToast('Image is too large (max 2 MB)', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          cfg.about.profileImage = ev.target.result;
          updateImagePreview(ev.target.result);
          saveConfig();
          showToast('Profile image saved');
        };
        reader.readAsDataURL(file);
      });
    }
    document.getElementById('remove-image-btn').addEventListener('click', () => {
      cfg.about.profileImage = '';
      updateImagePreview('');
      saveConfig();
    });

    // Experience tab
    document.getElementById('save-exp-entry').addEventListener('click', saveExpEntry);
    document.getElementById('cancel-exp-entry').addEventListener('click', clearExpForm);

    const expImageInput = document.getElementById('exp-image-input');
    if (expImageInput) {
      expImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Please select an image file', 'error'); return; }
        if (file.size > 2 * 1024 * 1024) { showToast('Image is too large (max 2 MB)', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          expCurrentImage = ev.target.result;
          expCurrentImagePosition = '50% 50%';
          updateExpImagePreview(expCurrentImage);
        };
        reader.readAsDataURL(file);
      });
    }
    const removeExpImageBtn = document.getElementById('remove-exp-image-btn');
    if (removeExpImageBtn) {
      removeExpImageBtn.addEventListener('click', () => {
        expCurrentImage = '';
        expCurrentImagePosition = '50% 50%';
        updateExpImagePreview('');
      });
    }

    // Experience image positioner
    initExpImagePositioner();

    const expPosToggleBtn = document.getElementById('exp-pos-toggle-btn');
    if (expPosToggleBtn) {
      expPosToggleBtn.addEventListener('click', () => {
        const posSection = document.getElementById('exp-pos-section');
        if (!posSection) return;
        const isOpen = posSection.style.display !== 'none';
        posSection.style.display = isOpen ? 'none' : 'block';
        expPosToggleBtn.textContent = isOpen ? '↕↔ Adjust Position' : '✕ Close';
        if (!isOpen) {
          syncExpPositioner();
          posSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    const expPosResetBtn = document.getElementById('exp-pos-reset');
    if (expPosResetBtn) {
      expPosResetBtn.addEventListener('click', () => {
        expCurrentImagePosition = '50% 50%';
        syncExpPositioner();
      });
    }

    // Experience video
    const expVideoSetUrlBtn = document.getElementById('exp-video-set-url');
    if (expVideoSetUrlBtn) {
      expVideoSetUrlBtn.addEventListener('click', () => {
        const url = document.getElementById('exp-video-url').value.trim();
        if (!url) { showToast('Paste a URL first', 'error'); return; }
        expCurrentVideo = url;
        updateExpVideoPreview(expCurrentVideo);
      });
    }

    const expVideoInput = document.getElementById('exp-video-input');
    if (expVideoInput) {
      expVideoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('video/')) { showToast('Please select a video file', 'error'); return; }
        if (file.size > 5 * 1024 * 1024) { showToast('Video is too large (max 5 MB). Use a YouTube or Vimeo URL instead.', 'error'); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          expCurrentVideo = ev.target.result;
          updateExpVideoPreview(expCurrentVideo);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
      });
    }

    const removeExpVideoBtn = document.getElementById('remove-exp-video-btn');
    if (removeExpVideoBtn) {
      removeExpVideoBtn.addEventListener('click', () => {
        expCurrentVideo = '';
        updateExpVideoPreview('');
      });
    }

    // Projects tab
    document.getElementById('save-proj-entry').addEventListener('click', saveProjEntry);
    document.getElementById('cancel-proj-entry').addEventListener('click', clearProjForm);

    // Contact tab
    document.getElementById('save-contact').addEventListener('click', saveContact);

    // Settings tab
    document.getElementById('save-password').addEventListener('click', savePassword);
    document.getElementById('reset-config').addEventListener('click', resetToFile);

    // Top bar
    document.getElementById('export-config').addEventListener('click', exportConfig);
    document.getElementById('preview-site').addEventListener('click', () => {
      saveConfig();
      window.open('index.html', '_blank');
    });
  }

  /* ── Init ──────────────────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    loadConfig();
    initPasswordGate();
    initTabs();
    populateAll();
    wireEvents();
  });

})();
