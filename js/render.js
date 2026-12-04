/* =============== РЕНДЕР =============== */
function renderAll() {
  renderSidebar();
  renderTabs();
  renderSections();
  renderTopBanners();
  renderAdminTree();
  updatePageTabs();
}

function updatePageTabs() {
  $$('.page-tab').forEach(b => b.classList.toggle('active', b.dataset.page === currentPage));
}

function switchPage(page) {
  currentPage = page;
  localStorage.setItem(LS_KEY_PAGE, page);
  currentSectionId = null;
  if (window.innerWidth <= 900) $('#sidebar').classList.remove('open');
  renderAll();
  const first = getVisibleCategories()[0];
  if (first && first.sections[0]) setActiveSection(first.sections[0].id);
}

function renderSidebar() {
  const menu = $('#sidebarMenu');
  const controls = $('#sidebarBottomControls');
  menu.innerHTML = '';
  controls.style.display = editModeOn ? 'flex' : 'none';
  const cats = getVisibleCategories();
  if (cats.length === 0) {
    $('#emptyState').style.display = 'block';
    const hint = document.createElement('div');
    hint.className = 'tree-empty';
    hint.style.cssText = 'color:var(--sidebar-text);padding:16px;text-align:center;font-size:13px;line-height:1.5;';
    hint.innerHTML = 'На этой странице пока нет категорий.<br><br>' + (editModeOn ? '<button class="btn-add-cat" style="width:100%;" onclick="addCategory()">+ Добавить категорию</button>' : 'Включите режим редактирования (✏️), чтобы добавить контент.');
    menu.appendChild(hint);
    return;
  }
  $('#emptyState').style.display = 'none';
  cats.forEach(cat => {
    const g = document.createElement('div');
    g.className = 'group-title'; g.dataset.catId = cat.id;
    g.innerHTML = `
      <div style="display:flex; align-items:center; gap:6px; flex:1;">
        <span class="drag-handle">⋮⋮</span>
        <span contenteditable="true" data-edit-type="cat-title" data-cat-id="${esc(cat.id)}">${esc(cat.title)}</span>
      </div>
      <div style="display:flex; gap:4px;">
        <button class="add-sec-cat-btn" onclick="addSection('${esc(cat.id)}')" title="Добавить раздел">+</button>
        <button class="cat-del-btn" onclick="deleteCategory('${esc(cat.id)}')" title="Удалить">✖</button>
      </div>`;
    menu.appendChild(g);
    cat.sections.forEach(sec => {
      const a = document.createElement('a');
      a.href = '#' + sec.id; a.dataset.target = sec.id; a.dataset.secId = sec.id;
      if (sec.id === currentSectionId) a.classList.add('active');
      a.innerHTML = `
        <span class="drag-handle">⋮⋮</span>
        <span class="ico emoji-btn" onclick="event.stopPropagation(); openSectionEmojiPicker('${esc(sec.id)}', this)">${esc(sec.emoji)}</span>
        <span contenteditable="true" data-edit-type="sidebar-title" data-sec-id="${esc(sec.id)}">${esc(sec.title)}</span>
        <button class="sec-del-btn" onclick="deleteSection(event, '${esc(sec.id)}')" title="Удалить">✖</button>`;
      menu.appendChild(a);
    });
  });
}

function renderTabs() {
  const tabs = $('#widgetTabs');
  const addBtn = tabs.querySelector('.add-tab-btn-inline');
  tabs.querySelectorAll('a').forEach(a => a.remove());
  const cats = getVisibleCategories();
  if (!cats.length || !cats.some(c => c.sections.length)) {
    const placeholder = document.createElement('a');
    placeholder.style.cssText = 'cursor:default;color:var(--text-muted);font-style:italic;';
    placeholder.textContent = editModeOn ? 'Пока нет разделов — добавьте категорию и раздел' : 'Пока нет разделов';
    tabs.insertBefore(placeholder, addBtn);
  }
  cats.forEach(cat => cat.sections.forEach(sec => {
    const a = document.createElement('a');
    a.href = '#' + sec.id; a.dataset.target = sec.id;
    a.innerHTML = `<span contenteditable="true" data-edit-type="tab-title" data-tab-id="${esc(sec.id)}">${esc(sec.title)}</span>`;
    tabs.insertBefore(a, addBtn);
  }));
  addBtn.onclick = () => {
    let catsNow = getVisibleCategories();
    if (!catsNow.length) {
      const title = prompt('Сначала создадим категорию. Название:', 'Новая категория');
      if (!title) return;
      DATA.categories.push({ id: uid('cat'), title: title.trim(), sections: [], page: currentPage });
      saveData();
      catsNow = getVisibleCategories();
    }
    const secTitle = prompt('Название вкладки (раздела):', 'Новая вкладка');
    if (!secTitle) return;
    catsNow[0].sections.push({ id: uid('sec'), emoji: '📄', title: secTitle.trim(), items: [] });
    saveData(); renderAll(); showToast('Вкладка добавлена');
  };
}

function renderSections() {
  const container = $('#sectionsContainer');
  container.innerHTML = '';
  getVisibleCategories().forEach(cat => cat.sections.forEach(sec => {
    const section = document.createElement('section');
    section.className = 'section-block'; section.id = sec.id;
    section.innerHTML = `
      <div class="section-header">
        <div class="section-title">
          <span>${esc(sec.emoji)}</span>
          <span contenteditable="true" data-edit-type="section-title" data-sec-id="${esc(sec.id)}">${esc(sec.title)}</span>
        </div>
        <div class="section-edit-controls">
          <button onclick="moveSection('${esc(sec.id)}', -1)" title="Вверх">↑</button>
          <button onclick="moveSection('${esc(sec.id)}', 1)" title="Вниз">↓</button>
          <button onclick="openSectionEmojiPicker('${esc(sec.id)}', this)" title="Сменить смайл">😀</button>
          <button onclick="deleteSection(event, '${esc(sec.id)}')" style="color:#ef4444;" title="Удалить раздел">🗑️</button>
        </div>
      </div>
      <div class="section-flow" id="flow-${esc(sec.id)}"></div>
      <button class="add-banner-btn" onclick="addSectionItemBanner('${esc(sec.id)}', undefined)" style="margin-top:16px;">+ Баннер в конец раздела</button>`;
    container.appendChild(section);
    renderSectionItems(sec, section.querySelector('.section-flow'));
  }));
}

function renderSectionItems(sec, flow) {
  flow.innerHTML = '';
  const addTop = document.createElement('button');
  addTop.className = 'add-item-between';
  addTop.textContent = '+ Баннер в начало раздела';
  addTop.onclick = () => addSectionItemBanner(sec.id, null);
  flow.appendChild(addTop);
  let row = null;
  sec.items.forEach(item => {
    if (item.type === 'banner') {
      if (row) { finalizeCardsRow(row, sec); row = null; }
      flow.appendChild(makeBannerEl(item, 'section', sec.id));
      const addAfter = document.createElement('button');
      addAfter.className = 'add-item-between';
      addAfter.textContent = '+ Баннер после баннера';
      addAfter.onclick = () => addSectionItemBanner(sec.id, item.id);
      flow.appendChild(addAfter);
    } else if (item.type === 'scenario') {
      if (row) { finalizeCardsRow(row, sec); row = null; }
      flow.appendChild(makeScenarioEl(sec, item));
    } else {
      if (!row) { row = document.createElement('div'); row.className = 'cards-row'; flow.appendChild(row); }
      row.appendChild(makeCardEl(sec, item));
    }
  });
  if (row) finalizeCardsRow(row, sec);
  const addCard = document.createElement('button');
  addCard.className = 'add-card-btn';
  addCard.style.width = '100%';
  addCard.textContent = '+ Добавить карточку';
  addCard.onclick = () => addCardToSection(sec.id);
  flow.appendChild(addCard);
  const addSc = document.createElement('button');
  addSc.className = 'add-card-btn';
  addSc.style.cssText = 'width:100%;margin-top:8px;border-color:#f59e0b;color:#f59e0b;background:rgba(245,158,11,0.08);';
  addSc.textContent = '🎯 Добавить сценарий';
  addSc.onclick = () => createScenarioInSection(sec.id);
  flow.appendChild(addSc);
}

function finalizeCardsRow(row, sec) {
  const addBtn = document.createElement('button');
  addBtn.className = 'add-card-btn';
  addBtn.textContent = '+ Карточка';
  addBtn.onclick = () => addCardToSection(sec.id);
  row.appendChild(addBtn);
}

function reorderSectionItems(secId, draggedId, targetId) {
  const sec = findSection(secId); if (!sec) return;
  const from = sec.items.findIndex(x => x.id === draggedId);
  const to = sec.items.findIndex(x => x.id === targetId);
  if (from < 0 || to < 0 || from === to) return;
  const [moved] = sec.items.splice(from, 1);
  sec.items.splice(to, 0, moved);
  saveData(); renderAll();
}

function makeCardEl(sec, card) {
  const el = document.createElement('div');
  el.className = 'card-item size-' + card.size;
  el.dataset.id = card.id;
  el.dataset.secId = sec.id;
  el.dataset.type = 'card';
  el.draggable = editModeOn;

  const hasFull = !!card.fullHTML;
  const hasDesc = !!(card.desc && card.desc.trim());
  let bodyHTML = '';
  let showFold = false;
  if (hasFull && hasDesc && card.collapsible) {
    showFold = true; el.classList.add('card-collapsible');
    bodyHTML = `<div class="card-desc">${esc(card.desc)}</div><div class="card-fold">${card.fullHTML}</div>`;
  } else if (hasFull && !hasDesc) {
    bodyHTML = `<div class="card-full-text" style="margin-top:10px;">${card.fullHTML}</div>`;
    el.classList.add('card-has-table');
  } else if (hasDesc) {
    bodyHTML = `<div class="card-desc">${esc(card.desc)}</div>`;
  }
  const foldArrow = showFold ? `<button class="card-fold-arrow" onclick="event.stopPropagation(); toggleCardFold(this)" title="Развернуть/свернуть">▶</button>` : '';

  el.innerHTML = `
    <div class="card-content">
      <div class="card-head-row" style="display:flex; align-items:center; margin-bottom:12px; gap:6px;">
        <div class="card-badge ${esc(card.badgeClass || 'badge-info')}">${esc(card.badge || 'INFO')}</div>
        <div class="card-size-btns">
          ${['S','M','L','Full'].map(s => `<button class="${card.size===s?'active':''}" onclick="event.stopPropagation(); changeCardSize('${esc(sec.id)}','${esc(card.id)}','${s}')">${s}</button>`).join('')}
        </div>
        <span class="drag-handle" style="margin-left:auto;">⋮⋮</span>
      </div>
      <div class="card-title-row">
        <div class="card-title">${esc(card.title)}</div>
        ${foldArrow}
      </div>
      ${bodyHTML}
      <div class="card-edit-tools">
        <button onclick="event.stopPropagation(); moveSectionItem('${esc(sec.id)}','${esc(card.id)}',-1)" title="Выше">↑</button>
        <button onclick="event.stopPropagation(); moveSectionItem('${esc(sec.id)}','${esc(card.id)}',1)" title="Ниже">↓</button>
        <button onclick="event.stopPropagation(); openCardEditor('${esc(sec.id)}','${esc(card.id)}')">✏️ Изменить</button>
        <button class="btn-del" onclick="event.stopPropagation(); deleteSectionItem(event, '${esc(sec.id)}','${esc(card.id)}')">🗑️</button>
      </div>
    </div>`;

  const dupBtn = document.createElement('button');
  dupBtn.className = 'dup-card-btn';
  dupBtn.textContent = '📋 Дублировать';
  dupBtn.onclick = (e) => { e.stopPropagation(); duplicateCard(sec.id, card.id); };
  el.appendChild(dupBtn);

  el.addEventListener('click', (e) => {
    if (e.target.closest('button') || e.target.closest('[contenteditable]') || e.target.closest('.drag-handle') || e.target.classList.contains('dup-card-btn')) return;
    if (e.target.closest('.panel-img')) return;
    if (editModeOn) { openCardEditor(sec.id, card.id); return; }
    openCardPanel(sec, card);
  });

  el.addEventListener('dragstart', (e) => {
    if (!editModeOn) { e.preventDefault(); return; }
    draggedItem = { secId: sec.id, itemId: card.id };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', card.id);
    setTimeout(() => el.classList.add('dragging'), 0);
    document.body.classList.add('is-dragging');
  });
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    document.body.classList.remove('is-dragging');
    $$('.card-item.drag-over, .banner-item.drag-over, .scenario-block.drag-over, .cards-row.drag-over-empty').forEach(x => x.classList.remove('drag-over', 'drag-over-empty'));
    draggedItem = null;
  });
  el.addEventListener('dragover', (e) => {
    if (!editModeOn || !draggedItem) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    el.classList.add('drag-over');
  });
  el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
  el.addEventListener('drop', (e) => {
    if (!editModeOn || !draggedItem) return;
    e.preventDefault(); e.stopPropagation();
    el.classList.remove('drag-over');
    if (draggedItem.secId === sec.id && draggedItem.itemId !== card.id) {
      reorderSectionItems(sec.id, draggedItem.itemId, card.id);
    }
    draggedItem = null;
  });
  return el;
}

function duplicateCard(secId, cardId) {
  const sec = findSection(secId); if (!sec) return;
  const card = sec.items.find(x => x.id === cardId && x.type === 'card');
  if (!card) return;
  const copy = JSON.parse(JSON.stringify(card));
  copy.id = uid('c');
  const idx = sec.items.findIndex(x => x.id === cardId);
  sec.items.splice(idx + 1, 0, copy);
  saveData(); renderAll();
  showToast('Карточка продублирована');
}

function toggleCardFold(btn) { btn.closest('.card-item').classList.toggle('fold-open'); }

/* =============== СЦЕНАРИИ (ДЕРЕВО) =============== */
function makeScenarioEl(sec, scenario) {
  const el = document.createElement('div');
  el.className = 'scenario-block';
  el.dataset.id = scenario.id;
  el.dataset.secId = sec.id;
  el.dataset.type = 'scenario';
  el.draggable = editModeOn;
  el.appendChild(buildScenarioNode(scenario));

  const dupBtn = document.createElement('button');
  dupBtn.className = 'dup-card-btn';
  dupBtn.style.top = '-16px';
  dupBtn.textContent = '📋 Дублировать';
  dupBtn.onclick = (e) => { e.stopPropagation(); duplicateScenario(sec.id, scenario.id); };
  el.appendChild(dupBtn);

  el.addEventListener('click', (e) => {
    if (!editModeOn) return;
    if (e.target.closest('button')) return;
    if (e.target.closest('.scenario-answer')) return;
    if (e.target.classList.contains('dup-card-btn')) return;
    editScenario(sec.id, scenario.id);
  });

  el.addEventListener('dragstart', (e) => {
    if (!editModeOn) { e.preventDefault(); return; }
    draggedItem = { secId: sec.id, itemId: scenario.id };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', scenario.id);
    setTimeout(() => el.classList.add('dragging'), 0);
    document.body.classList.add('is-dragging');
  });
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    document.body.classList.remove('is-dragging');
    $$('.card-item.drag-over, .banner-item.drag-over, .scenario-block.drag-over, .cards-row.drag-over-empty').forEach(x => x.classList.remove('drag-over', 'drag-over-empty'));
    draggedItem = null;
  });
  el.addEventListener('dragover', (e) => {
    if (!editModeOn || !draggedItem) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    el.classList.add('drag-over');
  });
  el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
  el.addEventListener('drop', (e) => {
    if (!editModeOn || !draggedItem) return;
    e.preventDefault(); e.stopPropagation();
    el.classList.remove('drag-over');
    if (draggedItem.secId === sec.id && draggedItem.itemId !== scenario.id) {
      reorderSectionItems(sec.id, draggedItem.itemId, scenario.id);
    }
    draggedItem = null;
  });
  const tools = document.createElement('div');
  tools.className = 'scenario-edit-tools';
  tools.innerHTML =
    '<button type="button" onclick="event.stopPropagation(); moveSectionItem(\'' + esc(sec.id) + '\',\'' + esc(scenario.id) + '\',-1)" title="Выше">↑</button>' +
    '<button type="button" onclick="event.stopPropagation(); moveSectionItem(\'' + esc(sec.id) + '\',\'' + esc(scenario.id) + '\',1)" title="Ниже">↓</button>' +
    '<button type="button" onclick="event.stopPropagation(); editScenario(\'' + esc(sec.id) + '\',\'' + esc(scenario.id) + '\')">✏️ Изменить</button>' +
    '<button type="button" class="btn-del" onclick="event.stopPropagation(); deleteSectionItem(event,\'' + esc(sec.id) + '\',\'' + esc(scenario.id) + '\')">🗑️</button>';
  el.appendChild(tools);
  return el;
}

function duplicateScenario(secId, scenarioId) {
  const sec = findSection(secId); if (!sec) return;
  const sc = sec.items.find(x => x.id === scenarioId && x.type === 'scenario');
  if (!sc) return;
  const copy = JSON.parse(JSON.stringify(sc));
  copy.id = uid('sc');
  const idx = sec.items.findIndex(x => x.id === scenarioId);
  sec.items.splice(idx + 1, 0, copy);
  saveData(); renderAll();
  showToast('Сценарий продублирован');
}

function buildScenarioNode(node) {
  const wrap = document.createElement('div');
  const q = document.createElement('div');
  q.className = 'scenario-question';
  q.textContent = node.question || 'Условие';
  wrap.appendChild(q);
  const ansWrap = document.createElement('div');
  ansWrap.className = 'scenario-answers';
  (node.answers || []).forEach(ans => {
    const ansEl = document.createElement('div');
    ansEl.className = 'scenario-answer';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scenario-answer-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = esc(ans.icon || '👉') + ' ' + esc(ans.text || '');
    ansEl.appendChild(btn);
    const detail = document.createElement('div');
    detail.style.display = 'none';
    ansEl.appendChild(detail);
    if (ans.next) {
      const nextWrap = document.createElement('div');
      nextWrap.className = 'scenario-next-wrap';
      nextWrap.appendChild(buildScenarioNode(ans.next));
      detail.appendChild(nextWrap);
    } else {
      const res = document.createElement('div');
      res.className = 'scenario-result';
      res.innerHTML = '<div class="scenario-result-title">' + esc(ans.resultTitle || ans.text || '') + '</div><div class="scenario-result-text">' + (ans.result || '') + '</div>';
      detail.appendChild(res);
    }
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (editModeOn) return;
      const wasPicked = ansEl.classList.contains('picked');
      ansWrap.querySelectorAll('.scenario-answer').forEach(a => {
        a.classList.remove('picked');
        const d = a.querySelector(':scope > div');
        if (d) d.style.display = 'none';
        const b = a.querySelector(':scope > .scenario-answer-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!wasPicked) {
        ansEl.classList.add('picked');
        detail.style.display = 'block';
        btn.setAttribute('aria-expanded', 'true');
      }
    });
    ansWrap.appendChild(ansEl);
  });
  wrap.appendChild(ansWrap);
  return wrap;
}

/* =============== БАННЕРЫ =============== */
function renderTopBanners() {
  const area = $('#topBannersArea');
  area.innerHTML = '';
  (DATA.topBanners || []).forEach(b => area.appendChild(makeBannerEl(b, 'top', '')));
}

function makeBannerEl(b, scope, secId) {
  const div = document.createElement('div');
  div.className = 'banner-item banner-' + (b.color || 'red');
  div.dataset.bannerId = b.id;
  div.draggable = editModeOn;
  div.innerHTML = `
    <span class="banner-icon">${esc(b.icon || '📌')}</span>
    <span class="banner-text">${esc(b.text || '')}</span>
    <div class="banner-move-tools">
      ${scope === 'section' ? `<button onclick="moveSectionItem('${esc(secId)}','${esc(b.id)}',-1)" title="Выше">↑</button>
      <button onclick="moveSectionItem('${esc(secId)}','${esc(b.id)}',1)" title="Ниже">↓</button>` : ''}
      <button onclick="duplicateBanner('${scope}','${esc(secId)}','${esc(b.id)}')" title="Дублировать">📋</button>
      <button onclick="deleteSectionItem(event, '${esc(secId)}','${esc(b.id)}')" title="Удалить">🗑️</button>
      <button onclick="editBanner('${scope}','${esc(secId)}','${esc(b.id)}')" title="Изменить">✏️</button>
    </div>`;
  if (scope === 'section') {
    div.addEventListener('dragstart', (e) => {
      if (!editModeOn) { e.preventDefault(); return; }
      draggedItem = { secId, itemId: b.id };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', b.id);
      setTimeout(() => div.classList.add('dragging'), 0);
      document.body.classList.add('is-dragging');
    });
    div.addEventListener('dragend', () => {
      div.classList.remove('dragging');
      document.body.classList.remove('is-dragging');
      $$('.card-item.drag-over, .banner-item.drag-over, .scenario-block.drag-over, .cards-row.drag-over-empty').forEach(x => x.classList.remove('drag-over', 'drag-over-empty'));
      draggedItem = null;
    });
    div.addEventListener('dragover', (e) => {
      if (!editModeOn || !draggedItem) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move';
      div.classList.add('drag-over');
    });
    div.addEventListener('dragleave', () => div.classList.remove('drag-over'));
    div.addEventListener('drop', (e) => {
      if (!editModeOn || !draggedItem) return;
      e.preventDefault(); e.stopPropagation();
      div.classList.remove('drag-over');
      if (draggedItem.secId === secId && draggedItem.itemId !== b.id) {
        reorderSectionItems(secId, draggedItem.itemId, b.id);
      }
      draggedItem = null;
    });
  }
  return div;
}

function duplicateBanner(scope, secId, bannerId) {
  if (scope === 'top') {
    const b = DATA.topBanners.find(x => x.id === bannerId);
    if (!b) return;
    const copy = JSON.parse(JSON.stringify(b));
    copy.id = uid('b');
    const idx = DATA.topBanners.findIndex(x => x.id === bannerId);
    DATA.topBanners.splice(idx + 1, 0, copy);
  } else {
    const sec = findSection(secId); if (!sec) return;
    const b = sec.items.find(x => x.id === bannerId && x.type === 'banner');
    if (!b) return;
    const copy = JSON.parse(JSON.stringify(b));
    copy.id = uid('b');
    const idx = sec.items.findIndex(x => x.id === bannerId);
    sec.items.splice(idx + 1, 0, copy);
  }
  saveData(); renderAll(); showToast('Баннер продублирован');
}

function renderAdminTree() {
  const tree = $('#adminTree');
  tree.innerHTML = '';
  const cats = getVisibleCategories();
  if (!cats.length) { tree.innerHTML = '<div class="tree-empty">Раздел пуст.<br>Нажмите «+ Добавить категорию» в сайдбаре.</div>'; return; }
  cats.forEach(cat => {
    const catDiv = document.createElement('div');
    catDiv.className = 'tree-cat';
    catDiv.innerHTML = `<div class="tree-cat-head">
      <span class="tree-name">${esc(cat.title)}</span>
      <span class="tree-count">${cat.sections.length}</span>
      <div class="tree-tools">
        <button onclick="addSection('${esc(cat.id)}')" title="Добавить раздел">➕</button>
        <button onclick="renameCategory('${esc(cat.id)}')" title="Переименовать">✏️</button>
        <button class="tree-del" onclick="deleteCategory('${esc(cat.id)}')" title="Удалить">🗑️</button>
      </div></div>`;
    const secWrap = document.createElement('div');
    secWrap.className = 'tree-sec';
    cat.sections.forEach(sec => {
      const secDiv = document.createElement('div');
      secDiv.innerHTML = `<div class="tree-sec-head">
        <span class="tree-name" onclick="scrollToSection('${esc(sec.id)}')">${esc(sec.emoji)} ${esc(sec.title)}</span>
        <span class="tree-count">${sec.items.length}</span>
        <div class="tree-tools">
          <button onclick="openAddCardFromTree('${esc(sec.id)}')" title="Добавить карточку">➕</button>
          <button onclick="createScenarioInSection('${esc(sec.id)}')" title="Добавить сценарий">🎯</button>
          <button onclick="renameSection('${esc(sec.id)}')" title="Переименовать">✏️</button>
          <button class="tree-del" onclick="deleteSection(event, '${esc(sec.id)}')" title="Удалить">🗑️</button>
        </div></div>`;
      sec.items.forEach(it => {
        const c = document.createElement('div');
        c.className = 'tree-card';
        if (it.type === 'banner') {
          c.innerHTML = `<span class="tree-name" onclick="editBanner('section','${esc(sec.id)}','${esc(it.id)}')">🟧 Баннер: ${esc((it.text||'').slice(0,30))}…</span>
            <div class="tree-tools">
              <button onclick="editBanner('section','${esc(sec.id)}','${esc(it.id)}')" title="Изменить">✏️</button>
              <button class="tree-del" onclick="deleteSectionItem(event, '${esc(sec.id)}','${esc(it.id)}')" title="Удалить">🗑️</button>
            </div>`;
        } else if (it.type === 'scenario') {
          c.innerHTML = `<span class="tree-name" onclick="editScenario('${esc(sec.id)}','${esc(it.id)}')">🎯 Сценарий: ${esc((it.question||'').slice(0,30))}…</span>
            <div class="tree-tools">
              <button onclick="editScenario('${esc(sec.id)}','${esc(it.id)}')" title="Изменить">✏️</button>
              <button class="tree-del" onclick="deleteSectionItem(event, '${esc(sec.id)}','${esc(it.id)}')" title="Удалить">🗑️</button>
            </div>`;
        } else {
          c.innerHTML = `<span class="tree-name" onclick="openCardEditor('${esc(sec.id)}','${esc(it.id)}')">${esc(it.title)}</span>
            <div class="tree-tools">
              <button onclick="openCardEditor('${esc(sec.id)}','${esc(it.id)}')" title="Изменить">✏️</button>
              <button class="tree-del" onclick="deleteSectionItem(event, '${esc(sec.id)}','${esc(it.id)}')" title="Удалить">🗑️</button>
            </div>`;
        }
        secDiv.appendChild(c);
      });
      secWrap.appendChild(secDiv);
    });
    catDiv.appendChild(secWrap);
    tree.appendChild(catDiv);
  });
}

/* =============== ПОИСК =============== */
function applySearch(q) {
  q = (q || '').toLowerCase().trim();
  $$('.card-item').forEach(card => {
    if (!q) { card.classList.remove('hidden'); return; }
    card.classList.toggle('hidden', !card.textContent.toLowerCase().includes(q));
  });
  $$('.scenario-block').forEach(sc => {
    if (!q) { sc.style.display = ''; return; }
    sc.style.display = sc.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
  $$('.section-block').forEach(sec => {
    const anyVisible = sec.querySelector('.card-item:not(.hidden), .scenario-block:not([style*="display: none"])');
    sec.style.display = (q && !anyVisible) ? 'none' : '';
  });
}
