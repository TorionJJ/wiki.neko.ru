/* =============== СОХРАНЕНИЕ: Yandex Cloud Function → GitHub =============== */
const CLOUD_FN_URL = 'https://functions.yandexcloud.net/d4e168tihi9m95q033j6';

async function saveToGitHub() {

  const data = DATA;
  if (!data) { showToast('Нет данных для сохранения'); return; }

  const btn = $('#headerSaveBtn');
  const oldText = btn.innerHTML;

  try {
    // 1. Копия страницы собирается ДО любых изменений интерфейса
    const clone = document.documentElement.cloneNode(true);
    clone.querySelector('body').classList.remove('edit-mode');

    // Закрываем все модалки в копии — чтобы опубликованная страница не открывалась с зависшим окном
    clone.querySelectorAll('.modal.active').forEach(el => el.classList.remove('active'));

    // Возвращаем кнопки в нормальное состояние в копии
    const cloneSave = clone.querySelector('#headerSaveBtn');
    if (cloneSave) { cloneSave.disabled = false; cloneSave.innerHTML = '💾 Сохранить'; }
    const clonePanel = clone.querySelector('#btnPanelSave');
    if (clonePanel) clonePanel.disabled = false;

    // В копии — исходное состояние: видна только кнопка «Вход»
    const cloneLogin = clone.querySelector('#loginBtn');
    if (cloneLogin) cloneLogin.style.display = '';
    cloneSave.style.display = 'none';
    const cloneEdit = clone.querySelector('#adminEditBtn');
    if (cloneEdit) cloneEdit.style.display = 'none';
    const cloneLogout = clone.querySelector('#logoutBtn');
    if (cloneLogout) cloneLogout.style.display = 'none';

    // Снимаем редактируемость только с контента страницы
    clone.querySelectorAll('[contenteditable]').forEach(el => el.setAttribute('contenteditable', 'false'));
    // А редактор внутри модалки оставляем живым
    const cloneFull = clone.querySelector('#cardFullInput');
    if (cloneFull) cloneFull.setAttribute('contenteditable', 'true');

    let embedded = clone.querySelector('#wikiEmbeddedData');
    if (!embedded) {
      embedded = document.createElement('script');
      embedded.id = 'wikiEmbeddedData';
      embedded.type = 'application/json';
      clone.querySelector('head').appendChild(embedded);
    }
    embedded.textContent = JSON.stringify(data).replace(/<\//g, '<\\/');
    const html = '<!DOCTYPE html>\n' + clone.outerHTML;

    // 2. Только теперь переключаем кнопку на живой странице
    btn.disabled = true;
    btn.innerHTML = '⏳ <span class="edit-text">Сохранение…</span>';

      // 3. Отправляем в облачную функцию
    const res = await fetch(CLOUD_FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ htmlContent: html })
    });
    const resp = await res.json();
    if (resp.success) {
      if (isAuthed()) showToast('✅ Сохранено!');
    } else {
      if (isAuthed()) showToast('❌ Ошибка: ' + (resp.error || 'неизвестная'));
    }
  } catch (e) {
    console.warn('Save failed', e);
    if (isAuthed()) showToast('❌ Ошибка сети: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = oldText;
  }
  }
  
/* =============== АВТОРИЗАЦИЯ =============== */
async function loginRequest(login, password) {
  const res = await fetch(CLOUD_FN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', login, password })
  });
  return res.json();
}

function isAuthed() { return sessionStorage.getItem('kb_auth') === '1'; }

function applyAuthUI() {
  const authed = isAuthed();
  $('#loginBtn').style.display = authed ? 'none' : '';
  $('#headerSaveBtn').style.display = authed ? '' : 'none';
  $('#adminEditBtn').style.display = authed ? '' : 'none';
  $('#logoutBtn').style.display = authed ? '' : 'none';
}

async function tryLogin() {
  const login = $('#loginInput').value.trim();
  const password = $('#passwordInput').value;
  if (!login || !password) { showToast('Введите логин и пароль'); return; }
  const btn = $('#loginSubmitBtn');
  btn.disabled = true;
  try {
    const resp = await loginRequest(login, password);
         if (resp.success) {
        sessionStorage.setItem('kb_auth', '1');
        localStorage.setItem('wiki_edit_mode', '1'); // <-- ДОБАВИТЬ ЭТО
        closeModal('loginModal');
        $('#passwordInput').value = '';
        enterEditMode(); // <-- ДОБАВИТЬ ЭТО (включает меню редактирования)
        applyAuthUI();   // <-- Обновляет кнопки в шапке
        showToast('✅ Вход выполнен');
    } else {
      showToast('❌ ' + (resp.error || 'Неверный логин или пароль'));
    }
  } catch (e) {
    showToast('❌ Ошибка сети: ' + e.message);
  } finally {
    btn.disabled = false;
  }
}

function doLogout() {
  sessionStorage.removeItem('kb_auth');
  if (editModeOn) exitEditMode();   // выходим из редактирования, если было включено
  applyAuthUI();
  showToast('Вы вышли из режима администратора');
}

