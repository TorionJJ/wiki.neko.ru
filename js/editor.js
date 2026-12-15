/* =============== РЕЖИМ РЕДАКТИРОВАНИЯ =============== */
function enterEditMode() {
  editModeOn = true; document.body.classList.add('edit-mode');
  localStorage.setItem(LS_KEY_EDIT_MODE, '1');
  const t = $('#editModeToggle'); if (t) t.checked = true;
  renderAll();
  if (window.innerWidth <= 900) $('#sidebar').classList.add('open');
}
function exitEditMode() {
  editModeOn = false; document.body.classList.remove('edit-mode');
  localStorage.setItem(LS_KEY_EDIT_MODE, '0');
  const t = $('#editModeToggle'); if (t) t.checked = false;
  renderAll();
  if (window.innerWidth <= 900) $('#sidebar').classList.remove('open');
}
function toggleAdminPanel() { $('#adminPanel').classList.toggle('open'); }

/* =============== ТЕМА =============== */
function applyTheme(theme) {
  document.body.classList.remove('theme-light', 'theme-dark', 'theme-combo');
  document.body.classList.add(theme);
  localStorage.setItem(LS_KEY_THEME, theme);
  $$('.theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === theme));
  closeModal('themeModal');
}

/* =============== ХЕЛПЕРЫ РЕДАКТОРА =============== */
function insertLink() {
  const url = prompt('URL ссылки:'); if (!url) return;
  document.execCommand('createLink', false, url);
}

function insertImageByUrl() {
  const url = prompt('Введите URL изображения (https://...):');
  if (!url) return;
  const alt = prompt('Подпись (необязательно):', '') || '';
  document.execCommand('insertHTML', false, `<img src="${esc(url)}" alt="${esc(alt)}" class="panel-img" style="max-width:100%;border-radius:8px;margin:8px 0;cursor:pointer;">`);
}

function insertImageFromFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) {
    alert('Файл слишком большой (макс. 15 МБ).');
    e.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const MAX_W = 1600;
      let w = img.width, h = img.height;
      if (w > MAX_W) { h = Math.round(h * MAX_W / w); w = MAX_W; }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.8);
      document.execCommand('insertHTML', false, `<img src="${compressed}" class="panel-img" style="max-width:100%;border-radius:8px;margin:8px 0;cursor:pointer;">`);
      e.target.value = '';
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function insertQuickTable() {
  const rows = parseInt(prompt('Количество строк (1–50):', '3'), 10);
  if (!rows || rows < 1 || rows > 50) return;
  const cols = parseInt(prompt('Количество столбцов (1–20):', '3'), 10);
  if (!cols || cols < 1 || cols > 20) return;
  let html = '<table><tbody>';
  for (let r = 0; r < rows; r++) { html += '<tr>'; for (let c = 0; c < cols; c++) html += '<td></td>'; html += '</tr>'; }
  html += '</tbody></table><p><br></p>';
  document.execCommand('insertHTML', false, html);
}
function applyCellColorBtn() { document.execCommand('hiliteColor', false, $('#cellColorPicker').value); }
