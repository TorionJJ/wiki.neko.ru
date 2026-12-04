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
      showToast('✅ Сохранено на GitHub!');
    } else {
      showToast('❌ Ошибка: ' + (resp.error || 'неизвестная'));
    }
  } catch (e) {
    console.warn('Save failed', e);
    showToast('❌ Ошибка сети: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = oldText;
  }
}
