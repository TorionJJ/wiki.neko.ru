/* =============== СЕКЦИИ =============== */
function findCategoryBySection(secId) { return DATA.categories.find(c => c.sections.some(s => s.id === secId)); }
function findSection(secId) { for (const c of DATA.categories) { const s = c.sections.find(s => s.id === secId); if (s) return s; } return null; }
function addCategory() {
  const title = prompt('Название категории:', 'Новая категория'); if (!title) return;
  DATA.categories.push({ id: uid('cat'), title: title.trim(), sections: [], page: currentPage });
  saveData(); renderAll(); showToast('Категория добавлена');
}
function renameCategory(catId) {
  const cat = DATA.categories.find(c => c.id === catId); if (!cat) return;
  const t = prompt('Новое название категории:', cat.title); if (!t) return;
  cat.title = t.trim(); saveData(); renderAll();
}
function deleteCategory(catId) {
  const cat = DATA.categories.find(c => c.id === catId); if (!cat) return;
  if (cat.page !== currentPage) { showToast('Эта категория на другой странице'); return; }
  if (!confirm('Удалить категорию «' + cat.title + '» и все её разделы?')) return;
  DATA.categories = DATA.categories.filter(c => c.id !== catId);
  saveData(); renderAll(); showToast('Категория удалена');
}
function clearAllCategories() {
  if (!confirm('Удалить ВСЕ категории на этой странице? Это действие необратимо.')) return;
  DATA.categories = DATA.categories.filter(c => c.page !== currentPage);
  DATA.topBanners = [];
  saveData(); renderAll(); showToast('Страница очищена');
}
function addSection(catId) {
  const cat = DATA.categories.find(c => c.id === catId); if (!cat) return;
  if (cat.page !== currentPage) { showToast('Эта категория на другой странице'); return; }
  const title = prompt('Название раздела:', 'Новый раздел'); if (!title) return;
  cat.sections.push({ id: uid('sec'), emoji: '📄', title: title.trim(), items: [] });
  saveData(); renderAll(); showToast('Раздел добавлен');
}
function renameSection(secId) {
  const sec = findSection(secId); if (!sec) return;
  const t = prompt('Новое название раздела:', sec.title); if (!t) return;
  sec.title = t.trim(); saveData(); renderAll();
}
function deleteSection(e, secId) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  const sec = findSection(secId); if (!sec) return;
  if (!confirm('Удалить раздел «' + sec.title + '»?')) return;
  const cat = findCategoryBySection(secId);
  if (cat) cat.sections = cat.sections.filter(s => s.id !== secId);
  saveData(); renderAll(); showToast('Раздел удалён');
}
function moveSection(secId, dir) {
  const cat = findCategoryBySection(secId); if (!cat) return;
  const i = cat.sections.findIndex(s => s.id === secId); const j = i + dir;
  if (j < 0 || j >= cat.sections.length) return;
  [cat.sections[i], cat.sections[j]] = [cat.sections[j], cat.sections[i]];
  saveData(); renderAll();
}
function scrollToSection(secId) {
  const el = document.getElementById(secId); if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setActiveSection(secId);
  if (window.innerWidth <= 900) $('#sidebar').classList.remove('open');
}
function setActiveSection(secId) {
  currentSectionId = secId;
  $$('.sidebar-menu a').forEach(a => a.classList.toggle('active', a.dataset.secId === secId));
  const sec = findSection(secId);
  if (sec) $('#currentSectionTitle').textContent = sec.title;
}
function changeEmoji(secId, btn) {
  const sec = findSection(secId); if (!sec) return;
  const list = ['📌','⚙️','🚚','🛒','📄','📋','💡','⚠️','✅','❌','🔧','📞','💰','📦','🚀','⭐'];
  const ch = prompt('Выберите смайл (или введите свой):\n' + list.join(' '), sec.emoji);
  if (!ch) return;
  sec.emoji = ch.trim(); saveData(); renderAll();
}

function openSectionEmojiPicker(secId, btn) {
  const sec = findSection(secId); if (!sec) return;
  const panel = $('#emojiPickerPanel');
  emojiTarget = 'section_emoji_' + secId;
  const rect = btn.getBoundingClientRect();
  panel.style.top = (rect.bottom + window.scrollY + 5) + 'px';
  panel.style.left = (rect.left + window.scrollX - 100) + 'px';
  panel.classList.toggle('show');
  if (panel.classList.contains('show')) {
    setTimeout(() => document.addEventListener('click', closeEmojiPickerOutside), 10);
  }
  const oldInsert = window.insertEmoji;
  window.insertEmoji = function(emoji) {
    sec.emoji = emoji;
    saveData(); renderAll();
    panel.classList.remove('show');
    window.insertEmoji = oldInsert;
  };
}

/* =============== КАРТОЧКИ =============== */
function addCard(secId) { if (!findSection(secId)) return; openCardEditor(secId, null); }
function addCardToSection(secId) { addCard(secId); }
function openAddCardFromTree(secId) { addCard(secId); }

function openCardEditor(secId, cardId) {
  const sec = findSection(secId); if (!sec) return;
  const item = cardId ? sec.items.find(c => c.id === cardId && c.type === 'card') : null;
  currentCardCtx = { secId, cardId: cardId || null };
  $('#cardTitleInput').value = item ? item.title : '';
  $('#cardDescInput').value = item ? (item.desc || '') : '';
  $('#cardCollapsible').checked = item ? !!item.collapsible : false;
  $('#cardFullInput').innerHTML = item ? (item.fullHTML || '') : '';
  selectCardSize(item ? item.size : 'M');
  openModal('cardEditModal');
}
function selectCardSize(size) {
  $$('#cardSizeButtons .size-btn').forEach(b => b.classList.toggle('active', b.dataset.size === size));
  $('#cardSizeButtons').dataset.selected = size;
}
function saveCardEdit() {
  if (!currentCardCtx) return;
  const { secId, cardId } = currentCardCtx;
  const sec = findSection(secId); if (!sec) return;
  const size = $('#cardSizeButtons').dataset.selected || 'M';
  const title = $('#cardTitleInput').value.trim() || 'Без названия';
  const desc = $('#cardDescInput').value.trim();
  const fullHTML = $('#cardFullInput').innerHTML.trim();
  const collapsible = $('#cardCollapsible').checked;
  if (cardId) {
    const item = sec.items.find(c => c.id === cardId && c.type === 'card');
    if (item) Object.assign(item, { size, title, desc, fullHTML, collapsible });
  } else {
    sec.items.push({ type: 'card', id: uid('c'), size, badge: 'INFO', badgeClass: 'badge-info', title, desc, fullHTML, collapsible });
  }
  saveData(); renderAll(); closeModal('cardEditModal'); showToast('Сохранено');
}
function changeCardSize(secId, cardId, size) {
  const sec = findSection(secId); if (!sec) return;
  const item = sec.items.find(c => c.id === cardId && c.type === 'card'); if (!item) return;
  item.size = size; saveData(); renderAll();
}
function deleteSectionItem(e, secId, itemId) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  const sec = findSection(secId); if (!sec) return;
  if (!confirm('Удалить этот элемент?')) return;
  sec.items = sec.items.filter(c => c.id !== itemId);
  saveData(); renderAll(); showToast('Удалено');
}
function moveSectionItem(secId, itemId, dir) {
  const sec = findSection(secId); if (!sec) return;
  const i = sec.items.findIndex(c => c.id === itemId); const j = i + dir;
  if (i < 0 || j < 0 || j >= sec.items.length) return;
  [sec.items[i], sec.items[j]] = [sec.items[j], sec.items[i]];
  saveData(); renderAll();
}
function openCardPanel(sec, card) {
  $('#panelTitle').textContent = card.title;
  let html = '';
  if (card.desc) html += `<p>${esc(card.desc)}</p>`;
  if (card.fullHTML) html += card.fullHTML;
  $('#panelBody').innerHTML = html || '<p style="color:var(--text-muted)">Нет содержимого</p>';
  $('#sidePanel').classList.add('open'); $('#backdrop').classList.add('show');
}

/* =============== БАННЕРЫ =============== */
function addTopBanner() { openBannerModal('top', '', null); }
function addSectionItemBanner(secId, insertAfterId) { openBannerModal('section', secId, null, insertAfterId); }
function editBanner(scope, secId, bannerId) { openBannerModal(scope, secId, bannerId, undefined); }
function openBannerModal(scope, secId, bannerId, insertAfterId) {
  bannerModalCtx = { scope, secId, itemId: bannerId, insertAfterId, preset: 'red' };
  let b = null;
  if (bannerId) {
    if (scope === 'top') b = (DATA.topBanners || []).find(x => x.id === bannerId);
    else { const sec = findSection(secId); b = sec && sec.items.find(x => x.id === bannerId && x.type === 'banner'); }
  }
  $('#bannerModalTitle').textContent = bannerId ? 'Редактировать баннер' : (scope === 'top' ? 'Новый верхний баннер' : 'Новый баннер раздела');
  $('#bannerTextInput').value = b ? b.text : '';
  $('#bannerIconInput').value = b ? (b.icon || '') : '';
  selectBannerPreset(b ? b.color : 'red');
  openModal('bannerModal');
}
function selectBannerPreset(color) {
  bannerModalCtx.preset = color;
  $$('#bannerPresets .banner-preset').forEach(p => p.classList.toggle('active', p.dataset.preset === color));
}
function saveBanner() {
  const text = $('#bannerTextInput').value.trim();
  const icon = $('#bannerIconInput').value.trim() || '📌';
  if (!text) { showToast('Введите текст баннера'); return; }
  const { scope, secId, itemId, insertAfterId, preset } = bannerModalCtx;
  const b = { type: 'banner', id: itemId || uid('b'), text, icon, color: preset };
  if (scope === 'top') {
    DATA.topBanners = DATA.topBanners || [];
    if (itemId) { const i = DATA.topBanners.findIndex(x => x.id === itemId); if (i >= 0) DATA.topBanners[i] = { id: b.id, text: b.text, icon: b.icon, color: b.color }; }
    else DATA.topBanners.push({ id: b.id, text: b.text, icon: b.icon, color: b.color });
  } else {
    const sec = findSection(secId); if (!sec) return;
    if (itemId) {
      const i = sec.items.findIndex(x => x.id === itemId && x.type === 'banner');
      if (i >= 0) sec.items[i] = b;
    } else {
      if (insertAfterId === undefined) sec.items.push(b);
      else if (insertAfterId === null) sec.items.unshift(b);
      else {
        const i = sec.items.findIndex(x => x.id === insertAfterId);
        if (i < 0) sec.items.push(b); else sec.items.splice(i + 1, 0, b);
      }
    }
  }
  saveData(); renderAll(); closeModal('bannerModal'); showToast('Баннер сохранён');
}
