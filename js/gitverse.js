/* =============== СОХРАНЕНИЕ: Yandex Cloud Function → GitHub =============== */
const CLOUD_FN_URL = 'https://functions.yandexcloud.net/d4e168tihi9m95q033j6';

async function saveToGitHub() {
  const data = DATA;
  if (!data) { showToast('Нет данных для сохранения'); return; }

  const btn = $('#headerSaveBtn');
  btn.disabled = true;
  const oldText = btn.innerHTML;
  btn.innerHTML = '⏳ <span class="edit-text">Сохранение…</span>';

  try {
    // Собираем HTML с вшитыми данными — как раньше
    const clone = document.documentElement.cloneNode(true);
    clone.querySelector('body').classList.remove('edit-mode');
    const editables = clone.querySelectorAll('[contenteditable]');
    for (var i = 0; i < editables.length; i++) editables[i].setAttribute('contenteditable', 'false');
    let embedded = clone.querySelector('#wikiEmbeddedData');
    if (!embedded) {
      embedded = document.createElement('script');
      embedded.id = 'wikiEmbeddedData';
      embedded.type = 'application/json';
      clone.querySelector('head').appendChild(embedded);
    }
    embedded.textContent = JSON.stringify(data).replace(/<\//g, '<\\/');
    const html = '<!DOCTYPE html>\n' + clone.outerHTML;

    // Отправляем в облачную функцию, она перезапишет index.html на GitHub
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
