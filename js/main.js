/* =============== РЕСАЙЗ КАРТИНОК =============== */
let resizeState = null;
let currentImg = null;
let imgHandles = {};
const DIRS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function ensureHandles() {
  if (Object.keys(imgHandles).length > 0) return;
  DIRS.forEach(dir => {
    const h = document.createElement('div');
    h.className = 'img-handle';
    h.dataset.dir = dir;
    document.body.appendChild(h);
    h.addEventListener('mousedown', startResize);
    h.addEventListener('touchstart', startResizeTouch, { passive: false });
    imgHandles[dir] = h;
  });
}

function startResize(e) {
  e.preventDefault(); e.stopPropagation();
  if (!currentImg) return;
  const dir = e.currentTarget.dataset.dir;
  resizeState = { img: currentImg, dir: dir, startX: e.clientX, startY: e.clientY, startW: currentImg.getBoundingClientRect().width, startH: currentImg.getBoundingClientRect().height };
  document.addEventListener('mousemove', onResizeMove);
  document.addEventListener('mouseup', onResizeUp);
}

function startResizeTouch(e) {
  if (!e.touches[0]) return;
  const t = e.touches[0];
  startResize({ clientX: t.clientX, clientY: t.clientY, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation(), currentTarget: e.currentTarget });
}

function onResizeMove(e) {
  if (!resizeState) return;
  e.preventDefault();
  const dx = e.clientX - resizeState.startX;
  const dy = e.clientY - resizeState.startY;
  let newW = resizeState.startW;
  let newH = resizeState.startH;
  const ratio = resizeState.startW / resizeState.startH;

  if (resizeState.dir.includes('e')) newW = Math.max(40, resizeState.startW + dx);
  if (resizeState.dir.includes('s')) newH = Math.max(40, resizeState.startH + dy);
  if (resizeState.dir.includes('w')) newW = Math.max(40, resizeState.startW - dx);
  if (resizeState.dir.includes('n')) newH = Math.max(40, resizeState.startH - dy);

  if (resizeState.dir.length === 2) {
    if (resizeState.dir.includes('e')) newH = newW / ratio;
    if (resizeState.dir.includes('s')) newW = newH * ratio;
    if (resizeState.dir.includes('w')) newH = newW / ratio;
    if (resizeState.dir.includes('n')) newW = newH * ratio;
  }

  resizeState.img.style.width = newW + 'px';
  resizeState.img.style.height = newH + 'px';
  resizeState.img.setAttribute('width', Math.round(newW));
  resizeState.img.setAttribute('height', Math.round(newH));
  positionHandles(resizeState.img);
}

function onResizeUp() {
  resizeState = null;
  document.removeEventListener('mousemove', onResizeMove);
  document.removeEventListener('mouseup', onResizeUp);
}

function positionHandles(img) {
  ensureHandles();
  const rect = img.getBoundingClientRect();
  const coords = {
    nw: [rect.left, rect.top], n: [rect.left + rect.width/2, rect.top], ne: [rect.right, rect.top],
    e: [rect.right, rect.top + rect.height/2], se: [rect.right, rect.bottom], s: [rect.left + rect.width/2, rect.bottom],
    sw: [rect.left, rect.bottom], w: [rect.left, rect.top + rect.height/2]
  };
  for (let dir in coords) {
    imgHandles[dir].style.left = (coords[dir][0] - 6) + 'px';
    imgHandles[dir].style.top = (coords[dir][1] - 6) + 'px';
    imgHandles[dir].classList.add('visible');
  }
}

function selectImage(img) {
  deselectImage();
  currentImg = img;
  img.classList.add('img-selected');
  positionHandles(img);
}

function deselectImage() {
  if (currentImg) currentImg.classList.remove('img-selected');
  currentImg = null;
  DIRS.forEach(dir => { if(imgHandles[dir]) imgHandles[dir].classList.remove('visible'); });
}

function setupImageResize() {
  const editor = document.getElementById('cardFullInput');
  if (!editor) return;
  editor.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG') e.preventDefault(); });
  editor.addEventListener('click', (e) => {
    if (e.target.tagName === 'IMG') { e.preventDefault(); selectImage(e.target); }
  });
  editor.addEventListener('mouseup', (e) => { if (e.target.tagName !== 'IMG') deselectImage(); });
  document.addEventListener('mousedown', (e) => {
    if (currentImg && !Object.values(imgHandles).some(h => h.contains(e.target)) && !editor.contains(e.target)) deselectImage();
  });
  window.addEventListener('scroll', () => { if (currentImg) positionHandles(currentImg); }, true);
  window.addEventListener('resize', () => { if (currentImg) positionHandles(currentImg); });
}

/* =============== ИНИЦИАЛИЗАЦИЯ =============== */
function init() {
  loadData();
  if (!DATA) { DATA = getInitialData(); saveData(); }
  migrateData();
  const savedTheme = localStorage.getItem(LS_KEY_THEME) || 'theme-combo';
document.body.className = savedTheme;
document.querySelectorAll('.theme-opt').forEach(btn => {
  btn.classList.toggle('active', btn.getAttribute('data-theme') === savedTheme);
});
   const isSessionAuth = sessionStorage.getItem('kb_auth') === '1';
  const savedEdit = localStorage.getItem(typeof LS_KEY_EDIT_MODE !== 'undefined' ? LS_KEY_EDIT_MODE : 'wiki_edit_mode');
  if (savedEdit === '1' || isSessionAuth) {
    enterEditMode();
  } else {
    document.body.classList.remove('edit-mode');
  }
  $$('.page-tab').forEach(b => b.addEventListener('click', () => switchPage(b.dataset.page)));
  const firstSec = getVisibleCategories()[0] && getVisibleCategories()[0].sections[0];
  if (firstSec) setActiveSection(firstSec.id);
  renderAll();
  bindEvents();
  setupEmojiPicker();
  setupImageResize();
  applyAuthUI();
}

function bindEvents() {
  $('#loginBtn').onclick = () => openModal('loginModal');
  $('#loginCancelBtn').onclick = () => closeModal('loginModal');
  $('#loginSubmitBtn').onclick = tryLogin;
  $('#passwordInput').addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });
  $('#logoutBtn').onclick = doLogout;

  $('#sidebarMenu').addEventListener('click', e => {
    const a = e.target.closest('a[data-sec-id]');
    if (a) setActiveSection(a.dataset.secId);
  });
  $('#widgetTabs').addEventListener('click', e => {
    const a = e.target.closest('a[data-target]');
    if (a) scrollToSection(a.dataset.target);
  });
  document.addEventListener('blur', e => {
    if (!editModeOn) return;
    const el = e.target.closest('[contenteditable="true"][data-edit-type]');
    if (!el) return;
    const type = el.dataset.editType; const text = el.textContent.trim();
    if (type === 'cat-title') { const cat = DATA.categories.find(c => c.id === el.dataset.catId); if (cat) cat.title = text; saveData(); }
    else if (type === 'sidebar-title' || type === 'section-title') { const sec = findSection(el.dataset.secId); if (sec) sec.title = text; saveData(); }
    else if (type === 'tab-title') { const sec = findSection(el.dataset.tabId); if (sec) sec.title = text; saveData(); }
  }, true);

  $('#adminEditBtn').onclick = () => {
    if (editModeOn) { toggleAdminPanel(); return; }
    enterEditMode();
    showToast('Режим редактирования включён');
  };
  $('#headerSaveBtn').onclick = saveToGitHub;
  $('#headerThemeBtn').onclick = () => document.getElementById('themeModal').classList.add('show');
  $('#editModeToggle').onchange = e => { if (e.target.checked) enterEditMode(); else exitEditMode(); };
  $('#closeAdminPanelBtn').onclick = () => $('#adminPanel').classList.remove('open');
  $('#btnPanelSave').onclick = saveToGitHub;
  $('#closePanelBtn').onclick = () => { $('#sidePanel').classList.remove('open'); $('#backdrop').classList.remove('show'); };
  $('#backdrop').onclick = () => { $('#sidePanel').classList.remove('open'); $('#backdrop').classList.remove('show'); };
  $('#mainSearchInput').addEventListener('input', e => applySearch(e.target.value));
  $('#mobileMenuBtn').onclick = () => $('#sidebar').classList.toggle('open');

  document.addEventListener('click', e => {
    if (e.target.classList.contains('panel-img')) {
      $('#imgZoomImg').src = e.target.src;
      $('#imgZoomOverlay').style.display = 'flex';
    }
  });
  $('#imgZoomOverlay').onclick = () => $('#imgZoomOverlay').style.display = 'none';

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $$('.modal-overlay.active').forEach(m => m.classList.remove('active'));
      $('#sidePanel').classList.remove('open'); $('#backdrop').classList.remove('show');
      $('#imgZoomOverlay').style.display = 'none';
    }
  });
}
/* =============== УПРАВЛЕНИЕ ТЕМОЙ =============== */
window.applyTheme = function(themeName) {
  // Меняем классы у body
  document.body.classList.remove('theme-light', 'theme-dark', 'theme-combo');
  document.body.classList.add(themeName);
  
  // Сохраняем выбор в память
  localStorage.setItem(typeof LS_KEY_THEME !== 'undefined' ? LS_KEY_THEME : 'wiki_theme', themeName);
  
  // Закрываем модалку
  const modal = document.getElementById('themeModal');
  if (modal) modal.classList.remove('show');
  
  // Подсвечиваем активную кнопку
  document.querySelectorAll('.theme-opt').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-theme') === themeName);
  });
};

// Закрытие модалки темы по клику на фон
document.addEventListener('click', (e) => {
  const themeModal = document.getElementById('themeModal');
  if (themeModal && e.target === themeModal) {
    themeModal.classList.remove('show');
  }
});

/* =============== УПРАВЛЕНИЕ КНОПКАМИ ВХОДА =============== */
function applyAuthUI() {
  // Проверяем: если есть флаг редактирования или вы вошли через Яндекс
  const isLoggedIn = localStorage.getItem(typeof LS_KEY_EDIT_MODE !== 'undefined' ? LS_KEY_EDIT_MODE : 'wiki_edit_mode') === '1' 
                  || localStorage.getItem('wiki_is_logged_in') === 'true';
  
  const loginBtn = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const adminEditBtn = document.getElementById('adminEditBtn');
  const saveBtn = document.getElementById('headerSaveBtn');

  if (isLoggedIn) {
    if(loginBtn) loginBtn.style.display = 'none';
    if(logoutBtn) logoutBtn.style.display = 'flex';
    if(adminEditBtn) adminEditBtn.style.display = 'flex';
    if(saveBtn) saveBtn.style.display = 'flex';
  } else {
    if(loginBtn) loginBtn.style.display = 'flex';
    if(logoutBtn) logoutBtn.style.display = 'none';
    if(adminEditBtn) adminEditBtn.style.display = 'none';
    if(saveBtn) saveBtn.style.display = 'none';
  }
}
window.addEventListener('DOMContentLoaded', init);
