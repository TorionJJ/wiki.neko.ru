
  const formatMoney = (num) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(num);

  function calculateSalary() {
    const conv = parseFloat(document.getElementById('calc-conv')?.value) || 0;
    const gross = parseFloat(document.getElementById('calc-gross')?.value) || 0;
    const optGross = parseFloat(document.getElementById('calc-opt')?.value) || 0;
    const unicorn = parseFloat(document.getElementById('calc-unicorn')?.value) || 0;

    let baseRate = 0;
    if (conv >= 20) baseRate = 0.04;
    else if (conv >= 18) baseRate = 0.039;
    else if (conv >= 16) baseRate = 0.038;
    else if (conv >= 13) baseRate = 0.037;
    else if (conv >= 11) baseRate = 0.034;
    else if (conv > 0) baseRate = 0.029;
    
       // Базовая премия считается от ВСЕЙ валовой прибыли (включая Опт)
    const baseBonus = gross * baseRate;
    const optBonus = optGross * 0.019;

    let unicornRate = 0;
    if (unicorn >= 1000000) unicornRate = 0.03;
    else if (unicorn >= 500000) unicornRate = 0.02;
    else if (unicorn > 0) unicornRate = 0.015;
    const unicornBonus = unicorn * unicornRate;

    const total = baseBonus + optBonus + unicornBonus;

    if(document.getElementById('calc-base-percent')) {
        document.getElementById('calc-base-percent').innerText = (baseRate * 100).toFixed(1).replace('.0', '') + '%';
        document.getElementById('calc-unicorn-percent').innerText = (unicornRate * 100).toFixed(1).replace('.0', '') + '%';
        document.getElementById('calc-res-base').innerText = formatMoney(baseBonus);
        document.getElementById('calc-res-opt').innerText = formatMoney(optBonus);
        document.getElementById('calc-res-unicorn').innerText = formatMoney(unicornBonus);
        document.getElementById('calc-res-total').innerText = formatMoney(total);
    }
  }

  window.resetCalc = function() {
    document.querySelectorAll('#calcModal .calc-input').forEach(input => input.value = '');
    calculateSalary();
  }

  document.addEventListener('input', function(e) {
    if(e.target.closest('#calcModal') && e.target.tagName === 'INPUT') {
        calculateSalary();
    }
  });


  let isHtmlMode = false;
  function toggleHtmlMode() {
    const editor = document.getElementById('cardFullInput');
    if (!editor) return;
    
    isHtmlMode = !isHtmlMode;
    
    if (isHtmlMode) {
      // Сохраняем текущий HTML в память и показываем как текст
      editor.dataset.savedHtml = editor.innerHTML;
      editor.innerText = editor.dataset.savedHtml;
      editor.style.fontFamily = 'monospace';
      editor.style.backgroundColor = '#f4f4f4';
      editor.style.padding = '15px';
      editor.style.border = '1px solid #ccc';
      editor.style.whiteSpace = 'pre-wrap';
    } else {
      // Берем текст из поля и применяем как HTML
      const rawHtml = editor.innerText;
      editor.innerHTML = rawHtml;
      editor.style.fontFamily = '';
      editor.style.backgroundColor = '';
      editor.style.padding = '';
      editor.style.border = '';
      editor.style.whiteSpace = '';
    }
  }


  // Функция для изменения размера шрифта
  window.changeFontSize = function(action) {
    const editor = document.getElementById('cardFullInput');
    if (!editor) return;
    
    editor.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount || selection.isCollapsed) return; // Если ничего не выделено
    
    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    
    // Определяем размер
    let currentSize = 16; // базовый
    if (action === '+') currentSize = 20;
    if (action === '-') currentSize = 12;
    
    span.style.fontSize = currentSize + 'px';
    span.appendChild(range.extractContents());
    range.insertNode(span);
  };

  // Функция для изменения цвета шрифта
  window.applyTextColor = function() {
    const color = document.getElementById('textColorPicker').value;
    document.execCommand('foreColor', false, color);
  };

window.calculateSalary = calculateSalary;
window.toggleHtmlMode = toggleHtmlMode;

/* =============== КОПИРОВАНИЕ / ВСТАВКА КАРТОЧКИ =============== */
const CARD_CLIP_KEY = 'wiki_card_clipboard_v1';

function copyCardToClipboard() {
  if (!currentCardCtx) { showToast('Карточка не открыта'); return; }
  const item = currentCardCtx.cardId
    ? (findSection(currentCardCtx.secId) || { items: [] }).items.find(c => c.id === currentCardCtx.cardId && c.type === 'card')
    : null;
  const payload = item
    ? { title: item.title, desc: item.desc || '', fullHTML: item.fullHTML || '', collapsible: !!item.collapsible, size: item.size || 'M' }
    : {
        title: $('#cardTitleInput').value,
        desc: $('#cardDescInput').value,
        fullHTML: $('#cardFullInput').innerHTML,
        collapsible: $('#cardCollapsible').checked,
        size: $('#cardSizeButtons').dataset.selected || 'M'
      };
  if (!payload.title && !payload.desc && !payload.fullHTML) { showToast('Карточка пуста — копировать нечего'); return; }
  try {
    localStorage.setItem(CARD_CLIP_KEY, JSON.stringify(payload));
    showToast('Карточка скопирована — откройте вкладку/раздел и нажмите «Вставить карточку»');
  } catch (e) { showToast('Не удалось скопировать'); }
}

function pasteCardToEditor() {
  let payload = null;
  try { payload = JSON.parse(localStorage.getItem(CARD_CLIP_KEY) || 'null'); } catch (e) {}
  if (!payload) { showToast('Буфер пуст — сначала скопируйте карточку'); return; }
  $('#cardTitleInput').value = payload.title || '';
  $('#cardDescInput').value = payload.desc || '';
  $('#cardFullInput').innerHTML = payload.fullHTML || '';
  $('#cardCollapsible').checked = !!payload.collapsible;
  selectCardSize(payload.size || 'M');
  currentCardCtx = { secId: currentCardCtx ? currentCardCtx.secId : null, cardId: null };
  showToast('Карточка вставлена в форму — проверьте и сохраните');
}

/* =============== ГЛОБАЛЬНЫЙ ПОИСК (по всем вкладкам) =============== */
function stripTagsForSearch(html) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  return (d.textContent || '').replace(/\s+/g, ' ');
}

function collectScenarioText(node, acc) {
  if (!node) return acc;
  acc.push(node.question || '');
  (node.answers || []).forEach(a => {
    acc.push(a.text || '', a.resultTitle || '', stripTagsForSearch(a.result || ''));
    if (a.next) collectScenarioText(a.next, acc);
  });
  return acc;
}

function getPageLabel(page) {
  const tab = document.querySelector('.page-tab[data-page="' + page + '"]');
  return tab ? tab.textContent.trim() : (page || 'main');
}

function itemSearchText(item) {
  if (item.type === 'card') return [item.title || '', item.desc || '', stripTagsForSearch(item.fullHTML || '')];
  if (item.type === 'banner') return [item.text || ''];
  if (item.type === 'scenario') return collectScenarioText(item, []);
  return null;
}

/* Новый глобальный поиск: заменяет старую фильтрацию текущей вкладки.
   Данные берутся из актуальных DATA (при загрузке это вшитый wikiEmbeddedData JSON). */
function applySearch(q) {
  renderGlobalSearchDropdown(q || '');
}

function getSearchData() {
  if (DATA && Array.isArray(DATA.categories)) return DATA;
  const embedded = document.getElementById('wikiEmbeddedData');
  if (embedded && embedded.textContent.trim()) {
    try { return JSON.parse(embedded.textContent); } catch (e) { return null; }
  }
  return null;
}

let gsDropdown = null;
function ensureSearchDropdown() {
  if (gsDropdown) return gsDropdown;
  gsDropdown = document.createElement('div');
  gsDropdown.id = 'globalSearchDropdown';
  gsDropdown.className = 'global-search-dropdown';
  document.body.appendChild(gsDropdown);
  document.addEventListener('mousedown', (e) => {
    if (!gsDropdown.contains(e.target) && e.target.id !== 'mainSearchInput') hideSearchDropdown();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideSearchDropdown(); });
  return gsDropdown;
}

function positionSearchDropdown(input) {
  if (!input) return;
  const dd = ensureSearchDropdown();
  const r = input.getBoundingClientRect();
  dd.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 380)) + 'px';
  dd.style.top = (r.bottom + 8) + 'px';
  dd.style.minWidth = Math.max(r.width, 340) + 'px';
  dd.style.maxWidth = Math.min(window.innerWidth - 16, 640) + 'px';
}

function hideSearchDropdown() {
  if (gsDropdown) gsDropdown.style.display = 'none';
}

function renderGlobalSearchDropdown(q) {
  q = (q || '').toLowerCase().trim();
  const input = document.getElementById('mainSearchInput');
  if (!input) return;
  if (!q) { hideSearchDropdown(); return; }
  const dd = ensureSearchDropdown();
  positionSearchDropdown(input);

  const hits = [];
  const data = getSearchData();
  if (data && Array.isArray(data.categories)) {
    data.categories.forEach(cat => {
      const page = cat.page || 'main';
      (cat.sections || []).forEach(sec => {
        (sec.items || []).forEach(item => {
          const texts = itemSearchText(item);
          if (!texts) return;
          if (texts.some(t => (t || '').toLowerCase().includes(q))) {
            hits.push({ page: page, secTitle: sec.title || '', secId: sec.id, item: item });
          }
        });
      });
    });
  }
  hits.sort((a, b) => ((a.page === currentPage) ? 0 : 1) - ((b.page === currentPage) ? 0 : 1));

  dd.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'gsd-head';
  head.textContent = hits.length ? 'Найдено: ' + hits.length : 'Ничего не найдено';
  dd.appendChild(head);
  hits.slice(0, 30).forEach(h => {
    let title;
    if (h.item.type === 'card') title = h.item.title || h.item.desc || 'Карточка без названия';
    else if (h.item.type === 'banner') title = 'Баннер: ' + (h.item.text || '').replace(/\s+/g, ' ').slice(0, 60);
    else title = 'Сценарий: ' + (h.item.question || '').slice(0, 60);
    const row = document.createElement('div');
    row.className = 'gsd-row';
    row.innerHTML = '<span class="gsd-title">' + esc(title) + '</span>' +
      '<span class="gsd-badge">из раздела «' + esc(h.secTitle) + '» · ' + esc(getPageLabel(h.page)) + '</span>';
    row.addEventListener('mousedown', (e) => { e.preventDefault(); openSearchHit(h); });
    dd.appendChild(row);
  });
  dd.style.display = 'block';
}

function openSearchHit(h) {
  hideSearchDropdown();
  const input = document.getElementById('mainSearchInput');
  if (input) input.value = '';
  if (h.page !== currentPage) switchPage(h.page);
  setActiveSection(h.secId);
  setTimeout(() => {
    const el = document.querySelector('[data-id="' + h.item.id + '"]');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.outline = '2px solid var(--accent-blue, #3b82f6)';
      setTimeout(() => { el.style.outline = ''; }, 2500);
    }
  }, 250);
}

(function initGlobalSearch() {
  const input = document.getElementById('mainSearchInput');
  if (!input) return;
  window.addEventListener('scroll', () => {
    if (gsDropdown && gsDropdown.style.display === 'block') positionSearchDropdown(input);
  }, true);
  window.addEventListener('resize', () => {
    if (gsDropdown && gsDropdown.style.display === 'block') positionSearchDropdown(input);
  });
})();
