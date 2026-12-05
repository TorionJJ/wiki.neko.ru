const LS_KEY_DATA = 'wiki_data_v1';
const LS_KEY_THEME = 'wiki_theme_v1';
const LS_KEY_EDIT_MODE = 'wiki_edit_mode_v1';
const LS_KEY_PAGE = 'wiki_current_page_v1';

let DATA = null;
let currentSectionId = null;
let currentCardCtx = null;
let currentScenarioCtx = null;
let scenarioTreeBuffer = null;
let editModeOn = false;
let currentPage = localStorage.getItem(LS_KEY_PAGE) || 'main';

let bannerModalCtx = { scope: 'top', secId: '', itemId: null, insertAfterId: undefined, preset: 'red' };
let draggedItem = null;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = (prefix = 'id') => prefix + '-' + Date.now() + '-' + Math.floor(Math.random()*1000);
const esc = (str) => String(str == null ? '' : str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));

function showToast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2200); }
function openModal(id) { $('#'+id).classList.add('active'); }
function closeModal(id) { $('#'+id).classList.remove('active'); }

/* =============== ВЫБОР СМАЙЛИКОВ =============== */
const EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🤩','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','🤑','🤠','😈','👿','👹','👺','🤡','💩','👻','💀','☠️','👽','👾','🤖','🎃','😺','😸','😹','😻','😼','😽','🙀','😿','😾','👋','🤚','🖐','✋','🖖','👌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾','🦿','🦵','🦶','👂','🦻','👃','🧠','🦷','🦴','👀','👁','👅','👄','💋','🩸','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','☮️','✝️','☪️','🕉','☸️','✡️','🔯','🕎','☯️','☦️','🛐','⛎','♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','🆔','⚛️','🉑','☢️','☣️','📴','📳','🈶','🈚','🈸','🈺','🈷️','✴️','🆚','💮','🉐','㊙️','㊗️','🈴','🈵','🈹','🈲','🅰️','🅱️','🆎','🆑','🅾️','🆘','❌','⭕','🛑','⛔','📛','🚫','💯','💢','♨️','🚷','🚯','🚳','🚱','🔞','📵','🚭','❗','❕','❓','❔','‼️','⁉️','🔅','🔆','〽️','⚠️','🚸','🔱','⚜️','🔰','♻️','✅','🈯','💹','❇️','✳️','❎','🌐','💠','Ⓜ️','🌀','💤','🏧','🚾','♿','🅿️','🛗','🈳','🈂️','🛂','🛃','🛄','🛅','🚹','🚺','🚼','🚻','🚮','🎦','📶','🈁','🔣','ℹ️','🔤','🔡','🔠','🆖','🆗','🆙','🆒','🆕','🆓','0️⃣','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','🔢','#️⃣','*️⃣','⏏️','▶️','⏸','⏯','⏹','⏺','⏭','⏮','⏩','⏪','⏫','⏬','◀️','🔼','🔽','➡️','⬅️','⬆️','⬇️','↗️','↘️','↙️','↖️','↕️','↔️','↩️','↪️','⤴️','⤵️','🔀','🔁','🔂','🔄','🔃','🎵','🎶','➕','➖','➗','✖️','♾','💲','💱','™️','©️','®️','👁️‍🗨️','🔚','🔙','🔛','🔝','🔜','〰️','➰','➿','✔️','☑️','🔘','🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','🟤','🔺','🔻','🔸','🔹','🔶','🔷','🔳','🔲','▪️','▫️','◾','◽','◼️','◻️','🟥','🟧','🟨','🟩','🟦','🟪','⬛','⬜','🟫','🔈','🔇','🔉','🔊','🔔','🔕','📣','📢','💬','💭','🗯','♠️','♣️','♥️','♦️','🃏','🎴','🀄','🕐','🕑','🕒','🕓','🕔','🕕','🕖','🕗','🕘','🕙','🕚','🕛','🕜','🕝','🕞','🕟','🕠','🕡','🕢','🕣','🕤','🕥','🕦','🕧'];

function setupEmojiPicker() {
  const panel = $('#emojiPickerPanel');
  if (!panel) return;
  panel.innerHTML = '';
  EMOJIS.forEach(emoji => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = emoji;
    btn.onclick = (e) => {
      e.preventDefault();
      insertEmoji(emoji);
      panel.classList.remove('show');
    };
    panel.appendChild(btn);
  });
}

let emojiTarget = null;
function openEmojiPicker(btn, targetId) {
  const panel = $('#emojiPickerPanel');
  emojiTarget = targetId;
  const rect = btn.getBoundingClientRect();
  panel.style.top = (rect.bottom + window.scrollY + 5) + 'px';
  panel.style.left = (rect.left + window.scrollX - 100) + 'px';
  panel.classList.toggle('show');
  if (panel.classList.contains('show')) {
    setTimeout(() => document.addEventListener('click', closeEmojiPickerOutside), 10);
  }
}

function closeEmojiPickerOutside(e) {
  const panel = $('#emojiPickerPanel');
  if (!panel.contains(e.target) && !e.target.closest('button[onclick*="openEmojiPicker"]')) {
    panel.classList.remove('show');
    document.removeEventListener('click', closeEmojiPickerOutside);
  }
}

function insertEmoji(emoji) {
  if (!emojiTarget) return;
  if (emojiTarget === 'cardFullInput') {
    const editor = $('#cardFullInput');
    editor.focus();
    document.execCommand('insertText', false, emoji);
  } else {
    const input = $('#' + emojiTarget);
    if (input) {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const val = input.value;
      input.value = val.substring(0, start) + emoji + val.substring(end);
      input.selectionStart = input.selectionEnd = start + emoji.length;
      input.focus();
    }
  }
}

/* =============== ХРАНИЛИЩЕ =============== */
function loadData() {
  const embedded = document.getElementById('wikiEmbeddedData');
  if (embedded && embedded.textContent.trim()) {
    try { DATA = JSON.parse(embedded.textContent); return; } catch(e) { console.warn('Ошибка чтения вшитых данных', e); }
  }
  try { const raw = localStorage.getItem(LS_KEY_DATA); if (raw) { DATA = JSON.parse(raw); return; } } catch(e) {}
  DATA = null;
}
function saveData() { try { localStorage.setItem(LS_KEY_DATA, JSON.stringify(DATA)); } catch(e) { showToast('Ошибка сохранения'); } }
