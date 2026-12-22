async function initRider() {
  try {
    const response = await fetch('dados.json');
    if (!response.ok) {
      throw new Error('Não foi possível carregar dados.json (' + response.status + ')');
    }
    const lastModified = response.headers.get('Last-Modified');
    const data = await response.json();
    renderMeta(data.meta, lastModified);
    renderNavigation(data.navigation);
    setupMobileNav();
    renderHero(data.heroFigure, data.heroIntro);
    renderChapters(data.chapters);
    setupSearch();
    handleInitialHash();
  } catch (err) {
    console.error(err);
    const chaptersContainer = document.getElementById('chaptersContainer');
    if (chaptersContainer) {
      chaptersContainer.innerHTML =
        '<div class="info-card"><h4>Erro ao carregar os dados</h4>' +
        '<p>Não foi possível ler o ficheiro <code>dados.json</code>. Se estiver a abrir localmente, utilize um servidor local (ex.: Live Server) ou publique no GitHub Pages / Netlify.</p></div>';
    }
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMultiline(str) {
  return escapeHtml(str).replace(/\r?\n/g, '<br>');
}

function formatBilingualCellHtml(pt, en, url, options = {}) {
  const ptClean = (pt || '').trim();
  const enClean = (en || '').trim();
  const urlClean = (url || '').trim();
  const enMode = options.enMode || 'inline'; // 'inline' | 'sub'

  let mainHtml = formatMultiline(ptClean);
  if (urlClean && mainHtml) {
    mainHtml = `<a href="${escapeHtml(urlClean)}" target="_blank" rel="noopener noreferrer" class="spec-link">${mainHtml}</a>`;
  }

  if (!enClean) {
    return mainHtml;
  }

  const enClass = enMode === 'sub' ? 'en-sub' : 'en-inline';
  const sep = enMode === 'sub' ? ' ' : '';
  return `${mainHtml}${sep}<span class="${enClass}">${formatMultiline(enClean)}</span>`;
}

function setupMobileNav() {
  const toggleBtn = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (!toggleBtn || !navLinks) return;

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  let openedAt = 0;

  function setMenuOpen(isOpen) {
    navLinks.classList.toggle('is-open', isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) openedAt = Date.now();
  }

  toggleBtn.addEventListener('click', event => {
    event.stopPropagation();
    const willOpen = !navLinks.classList.contains('is-open');
    setMenuOpen(willOpen);
  });

  navLinks.addEventListener('click', event => {
    if (mobileQuery.matches && event.target.closest('a')) {
      setMenuOpen(false);
    }
  });

  function handleOutsidePress(event) {
    if (!mobileQuery.matches) return;
    if (!navLinks.classList.contains('is-open')) return;
    if (Date.now() - openedAt < 120) return;
    if (navLinks.contains(event.target) || toggleBtn.contains(event.target)) return;
    setMenuOpen(false);
  }

  document.addEventListener('pointerdown', handleOutsidePress, { passive: true });

  mobileQuery.addEventListener('change', event => {
    if (!event.matches) {
      setMenuOpen(false);
    }
  });
}

function formatLastModified(headerValue) {
  if (!headerValue) return '';
  const date = new Date(headerValue);
  if (Number.isNaN(date.getTime())) return '';
  const formatted = new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
  return `atualizado · updated ${formatted}`;
}

function setElementText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function setElementHtml(id, value) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = value;
}

function renderMeta(meta, lastModifiedHeader) {
  if (!meta) return;
  document.title = meta.pageTitle || document.title;

  setElementText('topbarBrand', meta.topbarBrand || '');

  const topbarLogo = document.getElementById('topbarLogo');
  if (topbarLogo) {
    if (meta.logoSrc) topbarLogo.src = meta.logoSrc;
    topbarLogo.alt = meta.logoAlt || '';
  }

  const docLogo = document.getElementById('docLogo');
  if (docLogo) {
    const logoSrc = meta.docLogoSrc || meta.logoSrc;
    if (logoSrc) docLogo.src = logoSrc;
    docLogo.alt = meta.logoAlt || meta.institution || '';
  }

  setElementText('docInstitution', meta.institution || '');
  setElementText('docVenue', meta.venue || '');
  setElementHtml('docRiderLabel', meta.riderLabel || '');
  setElementHtml('footerLeft', meta.footerLeft || '');

  const footerRightEl = document.getElementById('footerRight');
  if (footerRightEl) {
    const footerLogoSrc = meta.footerLogoSrc || '';
    const logoHtml = footerLogoSrc
      ? `<img src="${escapeHtml(footerLogoSrc)}" alt="${escapeHtml(meta.logoAlt || meta.institution || '')}" class="footer-logo-img">`
      : '';
    footerRightEl.innerHTML = meta.footerRight ? `${meta.footerRight}${logoHtml}` : logoHtml;
  }

  const footerDisclaimerEl = document.getElementById('footerDisclaimer');
  if (footerDisclaimerEl) {
    let disclaimerHtml = meta.footerDisclaimer || '';
    if (meta.footerDisclaimerPt) {
      disclaimerHtml = formatBilingualCellHtml(
        meta.footerDisclaimerPt,
        meta.footerDisclaimerEn || '',
        '',
        { enMode: 'sub' }
      );
    }
    footerDisclaimerEl.innerHTML = disclaimerHtml;
    footerDisclaimerEl.style.display = disclaimerHtml ? '' : 'none';
  }

  const lastUpdatedEl = document.getElementById('lastUpdated');
  if (lastUpdatedEl) {
    lastUpdatedEl.textContent = formatLastModified(lastModifiedHeader) || meta.lastUpdated || '';
  }
}

function renderNavigation(navItems) {
  const navContainer = document.getElementById('navLinks');
  if (!navContainer) return;
  navContainer.innerHTML = '';
  (navItems || []).forEach(item => {
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.label;
    navContainer.appendChild(a);
  });
}

function createFigureElement(block) {
  const fig = document.createElement('figure');
  fig.className = 'doc-figure';
  const img = document.createElement('img');
  img.src = block.src;
  img.alt = block.alt || '';
  img.decoding = 'async';
  fig.appendChild(img);
  if (block.caption) {
    const cap = document.createElement('figcaption');
    cap.innerHTML = block.caption;
    fig.appendChild(cap);
  }
  return fig;
}

function createBilingualIntroElement(block) {
  const div = document.createElement('div');
  div.className = 'bilingual-intro';
  const pPt = document.createElement('p');
  pPt.innerHTML = block.pt || '';
  const pEn = document.createElement('p');
  pEn.className = 'en';
  pEn.innerHTML = block.en || '';
  div.appendChild(pPt);
  div.appendChild(pEn);
  return div;
}

function createCardElement(card, extraMargin) {
  const div = document.createElement('div');
  div.className = 'info-card' + (card.neutral ? ' neutral' : '');
  if (extraMargin) {
    div.style.marginBottom = '1.25rem';
  }
  if (card.title) {
    const h4 = document.createElement('h4');
    h4.innerHTML = card.title;
    div.appendChild(h4);
  }
  (card.items || []).forEach(item => {
    const p = document.createElement('p');
    if (item.class) p.className = item.class;
    // Prefer structured pt/en when edited via CMS, unless item still relies on multi-link raw HTML
    if (item.pt !== undefined && (!item.html || item.html.indexOf('GPS:') === -1 && (item.html.match(/<a /g) || []).length <= 1)) {
      const hasBoldLabel = /^([^:]{2,35}):\s*(.+)$/.exec(item.pt);
      if (hasBoldLabel && !item.url && item.en) {
        p.innerHTML = `<strong>${escapeHtml(hasBoldLabel[1])}:</strong> ${formatMultiline(hasBoldLabel[2])} <span class="en-sub">${formatMultiline(item.en)}</span>`;
      } else {
        p.innerHTML = formatBilingualCellHtml(item.pt, item.en, item.url, { enMode: 'sub' });
      }
    } else {
      p.innerHTML = item.html || '';
    }
    div.appendChild(p);
  });
  return div;
}

function getColumnClass(colIndex, ncols, headerHtml) {
  if (colIndex === 0) return 'col-type';
  const plainHeader = String(headerHtml || '').replace(/<[^>]+>/g, '').trim().toLowerCase();
  if (plainHeader.startsWith('qtd') || plainHeader.startsWith('lugares') || plainHeader.startsWith('capacidade')) {
    return 'col-qty';
  }
  if (
    plainHeader.startsWith('l ') ||
    plainHeader.startsWith('p ') ||
    plainHeader.startsWith('a ') ||
    plainHeader.startsWith('a máx') ||
    plainHeader.startsWith('a mín') ||
    plainHeader.startsWith('carga') ||
    plainHeader.startsWith('material')
  ) {
    return 'col-num';
  }
  return '';
}

function getLinkColumnIndex(headers) {
  const ncols = headers.length;
  if (ncols === 2) return 1; // Anexos: Documento | Descrição / Ligação
  if (ncols >= 4) {
    const h1 = String(headers[1]?.html || '').replace(/<[^>]+>/g, '').toLowerCase();
    if (h1.includes('modelo') || h1.includes('model')) return 1;
  }
  return 0; // Fallback (e.g. Praticáveis na col 1)
}

function renderStructuredItemsTable(block, tbody) {
  const headers = block.headers || [];
  const ncols = headers.length;
  const items = block.items || [];
  const autoRowspan = Boolean(block.autoRowspanCol1);
  const linkColIdx = getLinkColumnIndex(headers);

  // Pre-compute col 0 rowspan runs if autoRowspan is active
  const rowspansCol0 = new Array(items.length).fill(1);
  const skipCol0 = new Array(items.length).fill(false);

  if (autoRowspan) {
    let i = 0;
    while (i < items.length) {
      const it = items[i];
      if (it.notaLinhaPt !== undefined && it.notaLinhaPt !== '') {
        i++;
        continue;
      }
      const keyPt = (it.col1_pt || '').trim();
      const keyEn = (it.col1_en || '').trim();
      if (!keyPt) {
        i++;
        continue;
      }
      let span = 1;
      while (i + span < items.length) {
        const next = items[i + span];
        if (next.notaLinhaPt !== undefined && next.notaLinhaPt !== '') break;
        if ((next.col1_pt || '').trim() === keyPt && (next.col1_en || '').trim() === keyEn) {
          skipCol0[i + span] = true;
          span++;
        } else {
          break;
        }
      }
      rowspansCol0[i] = span;
      i += span;
    }
  }

  let groupIndex = 0;

  items.forEach((item, idx) => {
    const tr = document.createElement('tr');

    if (item.notaLinhaPt !== undefined && String(item.notaLinhaPt).trim() !== '') {
      tr.className = 'table-note-row';
      const td = document.createElement('td');
      td.colSpan = ncols || 1;
      const ptHtml = formatMultiline(item.notaLinhaPt);
      const enHtml = item.notaLinhaEn ? ` · <em>${formatMultiline(item.notaLinhaEn)}</em>` : '';
      td.innerHTML = `<strong>Nota:</strong> ${ptHtml}${enHtml}`;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    if (!skipCol0[idx]) {
      groupIndex += 1;
    }
    tr.dataset.zebra = groupIndex % 2 === 0 ? 'even' : 'odd';

    for (let col = 0; col < ncols; col++) {
      if (col === 0 && skipCol0[idx]) {
        continue;
      }
      const td = document.createElement('td');
      const colNum = col + 1;
      const colClass = getColumnClass(col, ncols, headers[col]?.html);
      if (colClass) td.className = colClass;
      if (col === 0 && rowspansCol0[idx] > 1) {
        td.rowSpan = rowspansCol0[idx];
      }

      const ptVal = item[`col${colNum}_pt`] || '';
      const enVal = item[`col${colNum}_en`] || '';
      const cellUrl = col === linkColIdx ? (item.url || '') : '';
      const enMode = col === ncols - 1 && ncols >= 3 ? 'sub' : 'inline';

      td.innerHTML = formatBilingualCellHtml(ptVal, enVal, cellUrl, { enMode });
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  });
}

function createTableElement(block) {
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const table = document.createElement('table');

  if (block.headers && block.headers.length) {
    const thead = document.createElement('thead');
    const tr = document.createElement('tr');
    block.headers.forEach(h => {
      const th = document.createElement('th');
      if (h.class) th.className = h.class;
      th.innerHTML = h.html || '';
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    table.appendChild(thead);
  }

  const tbody = document.createElement('tbody');

  if (Array.isArray(block.items)) {
    renderStructuredItemsTable(block, tbody);
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  // Legacy fallback for raw `rows`
  let remainingFirstColRowspan = 0;
  let groupIndex = 0;

  (block.rows || []).forEach(row => {
    const tr = document.createElement('tr');

    if (row.note !== undefined) {
      tr.className = 'table-note-row';
      const td = document.createElement('td');
      td.colSpan = row.colspan || (block.headers ? block.headers.length : 1);
      td.innerHTML = row.note;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const cells = row.cells || [];
    const firstCell = cells[0];
    const isContinuation = remainingFirstColRowspan > 0;

    if (!isContinuation) {
      groupIndex += 1;
      const firstRowspan = firstCell && firstCell.rowspan ? Number(firstCell.rowspan) : 1;
      remainingFirstColRowspan = firstRowspan > 1 ? firstRowspan - 1 : 0;
    } else {
      remainingFirstColRowspan -= 1;
    }

    tr.dataset.zebra = groupIndex % 2 === 0 ? 'even' : 'odd';

    cells.forEach(cell => {
      const td = document.createElement('td');
      if (cell.class) td.className = cell.class;
      if (cell.rowspan) td.rowSpan = cell.rowspan;
      if (cell.colspan) td.colSpan = cell.colspan;
      td.innerHTML = cell.html || '';
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}

function renderHero(heroFigure, heroIntro) {
  const heroContainer = document.getElementById('heroContainer');
  if (!heroContainer) return;
  heroContainer.innerHTML = '';
  if (heroFigure) {
    heroContainer.appendChild(createFigureElement(heroFigure));
  }
  if (heroIntro) {
    heroContainer.appendChild(createBilingualIntroElement(heroIntro));
  }
}

function renderChapters(chapters) {
  const container = document.getElementById('chaptersContainer');
  container.innerHTML = '';

  let startPageBreak = false;

  (chapters || []).forEach(ch => {
    const sec = document.createElement('section');
    sec.className = 'chapter';
    if (ch.id) sec.id = ch.id;

    const legacySalaLmcFallback =
      ch.id === 'sala' ||
      ch.id === 'sala-luis-miguel-cintra' ||
      /lu[ií]s\s+miguel\s+cintra/i.test(ch.title || '');

    const shouldBreakHere =
      typeof ch.pageBreakBefore === 'boolean'
        ? ch.pageBreakBefore
        : legacySalaLmcFallback;

    if (startPageBreak || shouldBreakHere) {
      sec.classList.add('page-break-before');
      startPageBreak = true;
    }

    const h2 = document.createElement('h2');
    h2.className = 'chapter-title';
    h2.innerHTML = ch.title || '';
    sec.appendChild(h2);

    (ch.blocks || []).forEach(block => {
      switch (block.type) {
        case 'subchapter': {
          const h3 = document.createElement('h3');
          h3.className = 'subchapter-title';
          if (block.id) h3.id = block.id;
          h3.innerHTML = block.title || '';
          sec.appendChild(h3);
          break;
        }
        case 'paragraph': {
          const p = document.createElement('p');
          if (block.class) p.className = block.class;
          if (block.pt !== undefined) {
            p.innerHTML = formatBilingualCellHtml(block.pt, block.en, '', { enMode: 'sub' });
          } else {
            p.innerHTML = block.html || '';
          }
          sec.appendChild(p);
          break;
        }
        case 'figure':
          sec.appendChild(createFigureElement(block));
          break;
        case 'bilingual_intro':
          sec.appendChild(createBilingualIntroElement(block));
          break;
        case 'info_grid': {
          const grid = document.createElement('div');
          grid.className = 'info-grid-2';
          (block.cards || []).forEach(c => grid.appendChild(createCardElement(c, false)));
          sec.appendChild(grid);
          break;
        }
        case 'info_card':
          sec.appendChild(createCardElement(block, true));
          break;
        case 'shared_badge': {
          const badge = document.createElement('div');
          badge.className = 'shared-badge';
          badge.innerHTML = block.html || '';
          sec.appendChild(badge);
          break;
        }
        case 'table':
          sec.appendChild(createTableElement(block));
          break;
        default:
          break;
      }
    });

    container.appendChild(sec);
  });
}

let searchMarks = [];
let currentHitIndex = -1;
let searchOriginY = null;
let userScrolledDuringSearch = false;
let isSearchProgrammaticScroll = false;
let searchScrollGuardTimer = null;

function cancelSearchProgrammaticScroll() {
  isSearchProgrammaticScroll = false;
  clearTimeout(searchScrollGuardTimer);
}

function markSearchProgrammaticScroll(duration = 900) {
  isSearchProgrammaticScroll = true;
  clearTimeout(searchScrollGuardTimer);
  searchScrollGuardTimer = setTimeout(() => {
    isSearchProgrammaticScroll = false;
  }, duration);
}

function markUserScrolledDuringSearch() {
  if (searchOriginY === null) return;
  userScrolledDuringSearch = true;
  cancelSearchProgrammaticScroll();
}

window.addEventListener('wheel', markUserScrolledDuringSearch, { passive: true });
window.addEventListener('touchmove', markUserScrolledDuringSearch, { passive: true });
document.addEventListener('pointerdown', event => {
  if (searchOriginY === null) return;
  if (event.target.closest('.topbar, .search-status')) return;
  markUserScrolledDuringSearch();
}, { passive: true });

window.addEventListener('scrollend', () => {
  if (isSearchProgrammaticScroll) {
    cancelSearchProgrammaticScroll();
  }
}, { passive: true });

function clearSearchHighlights() {
  document.querySelectorAll('tbody td[data-orig-html]').forEach(td => {
    td.innerHTML = td.getAttribute('data-orig-html');
    td.removeAttribute('data-orig-html');
  });
  document.querySelectorAll('tr.search-target-row').forEach(tr => {
    tr.classList.remove('search-target-row');
  });
  searchMarks = [];
  currentHitIndex = -1;
}

function setSearchScrollPosition(top) {
  const htmlEl = document.documentElement;
  const prevBehavior = htmlEl.style.scrollBehavior;
  htmlEl.style.scrollBehavior = 'auto';
  window.scrollTo(0, top);
  requestAnimationFrame(() => {
    htmlEl.style.scrollBehavior = prevBehavior;
  });
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightTextNodes(rootEl, regex) {
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.trim() && regex.test(node.nodeValue)) {
      regex.lastIndex = 0;
      textNodes.push(node);
    }
  }

  textNodes.forEach(textNode => {
    const text = textNode.nodeValue;
    regex.lastIndex = 0;
    let lastIndex = 0;
    let match;
    const frag = document.createDocumentFragment();

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const mark = document.createElement('mark');
      mark.className = 'search-hit';
      mark.textContent = match[0];
      frag.appendChild(mark);
      searchMarks.push(mark);
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    if (frag.childNodes.length > 0 && textNode.parentNode) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  });
}

function focusSearchHit(index, shouldScroll = true) {
  if (!searchMarks.length) return;
  searchMarks.forEach(m => m.classList.remove('current-hit'));

  currentHitIndex = ((index % searchMarks.length) + searchMarks.length) % searchMarks.length;
  const activeMark = searchMarks[currentHitIndex];
  activeMark.classList.add('current-hit');

  if (shouldScroll) {
    const row = activeMark.closest('tr') || activeMark;
    markSearchProgrammaticScroll(900);
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const posEl = document.getElementById('searchHitPos');
  if (posEl) {
    posEl.textContent = `${currentHitIndex + 1} / ${searchMarks.length}`;
  }
}

function ensureSearchNavControls(searchStatus) {
  if (document.getElementById('searchNavControls')) return;

  const clearBtn = searchStatus.querySelector('.search-clear');
  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'search-actions';
  actionsWrap.id = 'searchNavControls';

  const posSpan = document.createElement('span');
  posSpan.id = 'searchHitPos';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'search-nav-btn';
  prevBtn.id = 'searchPrevBtn';
  prevBtn.textContent = '↑ Anterior';
  prevBtn.addEventListener('click', () => focusSearchHit(currentHitIndex - 1, true));

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'search-nav-btn';
  nextBtn.id = 'searchNextBtn';
  nextBtn.textContent = 'Seguinte ↓';
  nextBtn.addEventListener('click', () => focusSearchHit(currentHitIndex + 1, true));

  actionsWrap.appendChild(posSpan);
  actionsWrap.appendChild(prevBtn);
  actionsWrap.appendChild(nextBtn);

  if (clearBtn) {
    searchStatus.insertBefore(actionsWrap, clearBtn);
  } else {
    searchStatus.appendChild(actionsWrap);
  }
}

function setupSearch() {
  const searchInput = document.getElementById('riderSearch');
  const searchStatus = document.getElementById('searchStatus');
  const searchCount = document.getElementById('searchCount');
  if (!searchInput || !searchStatus || !searchCount) return;
  ensureSearchNavControls(searchStatus);

  const navControls = document.getElementById('searchNavControls');
  const prevBtn = document.getElementById('searchPrevBtn');
  const nextBtn = document.getElementById('searchNextBtn');

  searchInput.addEventListener('input', function () {
    const rawQuery = this.value.trim();
    const q = rawQuery.toLowerCase();
    const rows = document.querySelectorAll('tbody tr');

    if (q && searchOriginY === null) {
      searchOriginY = window.scrollY;
      userScrolledDuringSearch = false;
    }

    clearSearchHighlights();

    if (!q) {
      const returnY = searchOriginY;
      const shouldRestore = returnY !== null && !userScrolledDuringSearch;
      searchOriginY = null;
      userScrolledDuringSearch = false;
      cancelSearchProgrammaticScroll();
      searchStatus.classList.remove('active');
      if (shouldRestore) {
        markSearchProgrammaticScroll(150);
        setSearchScrollPosition(returnY);
      }
      return;
    }

    let matches = 0;
    const regex = new RegExp(escapeRegExp(rawQuery), 'gi');

    rows.forEach(r => {
      r.classList.remove('hidden-row');

      if (r.classList.contains('table-note-row')) {
        return;
      }

      const text = r.textContent.toLowerCase();
      if (text.includes(q)) {
        r.classList.add('search-target-row');
        matches++;
      }
    });

    document.querySelectorAll('tbody tr.search-target-row td').forEach(td => {
      if (!td.hasAttribute('data-orig-html')) {
        td.setAttribute('data-orig-html', td.innerHTML);
      }
      highlightTextNodes(td, regex);
    });

    searchCount.textContent = matches === 1
      ? `1 registo encontrado para "${rawQuery}"`
      : `${matches} registos encontrados para "${rawQuery}"`;

    if (searchMarks.length > 0) {
      navControls.style.display = 'flex';
      const hasMultiple = searchMarks.length > 1;
      prevBtn.disabled = !hasMultiple;
      nextBtn.disabled = !hasMultiple;
      focusSearchHit(0, true);
    } else {
      navControls.style.display = 'none';
      const posEl = document.getElementById('searchHitPos');
      if (posEl) posEl.textContent = '';
    }

    searchStatus.classList.add('active');
  });

  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && searchMarks.length > 0) {
      e.preventDefault();
      focusSearchHit(e.shiftKey ? currentHitIndex - 1 : currentHitIndex + 1, true);
    }
  });
}

function clearSearch() {
  const searchInput = document.getElementById('riderSearch');
  if (!searchInput) return;
  searchInput.value = '';
  searchInput.dispatchEvent(new Event('input'));
}

function handleInitialHash() {
  if (window.location.hash) {
    const target = document.querySelector(window.location.hash);
    if (target) target.scrollIntoView();
  }
}

(() => {
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  let lastScrollY = Math.max(0, window.scrollY);
  let upwardAccum = 0;
  let rafId = null;

  function updateTopbarVisibility() {
    rafId = null;
    const currentScrollY = Math.max(0, window.scrollY);
    const navLinks = document.getElementById('navLinks');
    const isMenuOpen = Boolean(navLinks && navLinks.classList.contains('is-open'));
    const searchInput = document.getElementById('riderSearch');
    const hasActiveSearch = Boolean(searchInput && searchInput.value.trim());

    if (!mobileQuery.matches || isMenuOpen || hasActiveSearch || currentScrollY <= 48) {
      topbar.classList.remove('topbar-scrolled');
      lastScrollY = currentScrollY;
      upwardAccum = 0;
      return;
    }

    const delta = currentScrollY - lastScrollY;

    if (delta > 0) {
      upwardAccum = 0;
      if (delta > 8 && currentScrollY > 120) {
        topbar.classList.add('topbar-scrolled');
      }
    } else if (delta < 0) {
      upwardAccum += Math.abs(delta);
      if (upwardAccum >= 28) {
        topbar.classList.remove('topbar-scrolled');
        upwardAccum = 0;
      }
    }

    lastScrollY = currentScrollY;
  }

  function onScroll() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(updateTopbarVisibility);
  }

  updateTopbarVisibility();
  window.addEventListener('scroll', onScroll, { passive: true });
  mobileQuery.addEventListener('change', () => {
    upwardAccum = 0;
    updateTopbarVisibility();
  });
})();

document.addEventListener('DOMContentLoaded', initRider);
