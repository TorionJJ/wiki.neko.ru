(function() {
  'use strict';

  var LS_KEY = 'wiki_stickers_v8';
  var PANEL_POS_KEY = 'wiki_stickers_panel_pos';
  var COLORS = ['yellow', 'green', 'blue', 'pink', 'purple'];
  var stickers = [];
  var dragging = null;
  var dragOffset = { x: 0, y: 0 };
  var panelDragging = null;

  var $btnAdd = document.getElementById('btnAdd');
  var $btnList = document.getElementById('btnList');
  var $notesPanel = document.getElementById('notesPanel');
  var $notesOverlay = document.getElementById('notesOverlay');
  var $notesBody = document.getElementById('notesBody');
  var $notesClose = document.getElementById('notesClose');
  var $hintBar = document.getElementById('hintBar');
  var $emptyHint = document.getElementById('emptyHint');

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function load() {
    var raw = lsGet(LS_KEY);
    if (raw) {
      try { stickers = JSON.parse(raw) || []; } catch (e) { stickers = []; }
    }
    renderAll();
    updateEmptyHint();
    updateVisBtn();
  }

  function save() { lsSet(LS_KEY, JSON.stringify(stickers)); }

  function updateEmptyHint() {
    if ($emptyHint) $emptyHint.style.display = stickers.length ? 'none' : 'block';
  }

  function createSticker() {
    var id = 'st-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    var w = 260, h = 250;
    var st = {
      id: id,
      text: '',
      x: Math.max(10, Math.round((window.innerWidth - w) / 2) + Math.floor(Math.random() * 60 - 30)),
      y: Math.max(80, Math.round((window.innerHeight - h) / 2) + Math.floor(Math.random() * 60 - 30)),
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    };
    stickers.push(st);
    save();
    renderSticker(st);
    updateEmptyHint();
    setTimeout(function() {
      var el = document.querySelector('.sticker[data-id="' + id + '"] .sticker-body');
      if (el) el.focus();
    }, 60);
  }

  function renderSticker(st) {
    if (st.hidden) return;
    var el = document.createElement('div');
    el.className = 'sticker color-' + st.color + (st.text ? ' has-text' : '');
    el.setAttribute('data-id', st.id);
    el.style.left = st.x + 'px';
    el.style.top = st.y + 'px';

    var head = document.createElement('div');
    head.className = 'sticker-head';

    var grip = document.createElement('div');
    grip.className = 'sticker-grip';
    for (var i = 0; i < 3; i++) grip.appendChild(document.createElement('span'));

    var min = document.createElement('button');
    min.className = 'sticker-min';
    min.type = 'button';
    min.textContent = '—';
    min.title = 'Свернуть';
    min.addEventListener('click', function(e) {
      e.stopPropagation();
      openMinDialog(st, el);
    });

    var close = document.createElement('button');
    close.className = 'sticker-close';
    close.type = 'button';
    close.textContent = '✕';
    close.title = 'Закрыть';

    head.appendChild(grip);
    head.appendChild(min);
    head.appendChild(close);
    el.appendChild(head);

    var bodyWrap = document.createElement('div');
    bodyWrap.style.cssText = 'position:relative; flex:1; display:flex; flex-direction:column; min-height:0;';

    var placeholder = document.createElement('div');
    placeholder.className = 'sticker-placeholder';
    placeholder.innerHTML = '<div><span class="lock">🔒</span>Текст сохраняется только на этом устройстве и в этом браузере. Видите только вы.</div>';

    var body = document.createElement('div');
    body.className = 'sticker-body';
    body.setAttribute('contenteditable', 'true');
    body.setAttribute('spellcheck', 'false');
    body.textContent = st.text || '';

    bodyWrap.appendChild(placeholder);
    bodyWrap.appendChild(body);
    el.appendChild(bodyWrap);

    var colors = document.createElement('div');
    colors.className = 'sticker-colors';
    COLORS.forEach(function(c) {
      var dot = document.createElement('div');
      dot.className = 'color-dot' + (c === st.color ? ' active' : '');
      dot.setAttribute('data-color', c);
      dot.title = c;
      dot.addEventListener('click', function(e) {
        e.stopPropagation();
        st.color = c;
        save();
        el.className = 'sticker color-' + c + (el.classList.contains('dragging') ? ' dragging' : '') + (st.text ? ' has-text' : '');
        colors.querySelectorAll('.color-dot').forEach(function(d) {
          d.classList.toggle('active', d.getAttribute('data-color') === c);
        });
      });
      colors.appendChild(dot);
    });
    el.appendChild(colors);

    head.addEventListener('pointerdown', function(e) {
      if (e.target.closest('.sticker-close') || e.target.closest('.sticker-min')) return;
      e.preventDefault();
      dragging = { el: el, st: st };
      var rect = el.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
      el.classList.add('dragging');
      try { head.setPointerCapture(e.pointerId); } catch (err) {}
      document.addEventListener('pointermove', onDragMove);
      document.addEventListener('pointerup', onDragEnd);
      document.addEventListener('pointercancel', onDragEnd);
    });

    body.addEventListener('input', function() {
      st.text = body.textContent;
      var hasText = st.text.trim().length > 0;
      el.classList.toggle('has-text', hasText);
      save();
    });

    close.addEventListener('click', function(e) {
      e.stopPropagation();
      if (!confirm('Удалить стикер?')) return;
      stickers = stickers.filter(function(x) { return x.id !== st.id; });
      save();
      el.remove();
      updateEmptyHint();
      renderNotesList();
    });

    document.body.appendChild(el);
  }

  function onDragMove(e) {
    if (!dragging) return;
    var el = dragging.el;
    var st = dragging.st;
    var x = e.clientX - dragOffset.x;
    var y = e.clientY - dragOffset.y;
    x = Math.max(0, Math.min(x, window.innerWidth - el.offsetWidth));
    y = Math.max(0, Math.min(y, window.innerHeight - el.offsetHeight));
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    st.x = x;
    st.y = y;
  }

  function onDragEnd() {
    if (!dragging) return;
    dragging.el.classList.remove('dragging');
    save();
    dragging = null;
    document.removeEventListener('pointermove', onDragMove);
    document.removeEventListener('pointerup', onDragEnd);
    document.removeEventListener('pointercancel', onDragEnd);
  }

  function renderAll() {
    document.querySelectorAll('.sticker').forEach(function(el) { el.remove(); });
    stickers.filter(function(s) { return !s.hidden; }).forEach(renderSticker);
  }

  function openMinDialog(st, el) {
    var overlay = document.createElement('div');
    overlay.className = 'sticker-min-overlay';

    var box = document.createElement('div');
    box.className = 'sticker-min-dialog';

    var title = document.createElement('div');
    title.className = 'smd-title';
    title.textContent = 'Свернуть стикер';

    var text = document.createElement('div');
    text.className = 'smd-text';
    text.textContent = 'Вы хотели бы скрыть все стикеры или только этот?';

    var row = document.createElement('div');
    row.className = 'smd-row';

    var btnThis = document.createElement('button');
    btnThis.className = 'smd-btn smd-secondary';
    btnThis.type = 'button';
    btnThis.textContent = 'Только этот';
    btnThis.addEventListener('click', function() {
      close();
      st.hidden = true;
      save();
      el.remove();
      renderNotesList();
    });

    var btnAll = document.createElement('button');
    btnAll.className = 'smd-btn smd-primary';
    btnAll.type = 'button';
    btnAll.textContent = 'Все стикеры';
    btnAll.addEventListener('click', function() {
      close();
      stickers.forEach(function(s) { s.hidden = true; });
      save();
      renderAll();
      renderNotesList();
    });

    row.appendChild(btnThis);
    row.appendChild(btnAll);
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(row);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onEsc);
    }
    function onEsc(e) { if (e.key === 'Escape') close(); }

    overlay.addEventListener('mousedown', function(e) {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', onEsc);
  }

  function openNotesPanel() {
    renderNotesList();
    $notesPanel.classList.add('open');
    $notesOverlay.classList.add('show');
    restorePanelPos();
    updateVisBtn();
  }
  function closeNotesPanel() {
    $notesPanel.classList.remove('open');
    $notesOverlay.classList.remove('show');
  }

  function updateVisBtn() {
    if (!$notesVisBtn) return;
    var anyHidden = stickers.some(function(s) { return s.hidden; });
    $notesVisBtn.style.display = anyHidden ? '' : 'none';
    $notesVisBtn.textContent = 'Показать все';
  }

  function renderNotesList() {
    $notesBody.innerHTML = '';
    if (!stickers.length) {
      $notesBody.innerHTML = '<div class="notes-empty"><div class="big">📝</div>Пока нет заметок.<br>Нажмите кнопку заметки в правом нижнем углу.</div>';
      return;
    }
    stickers.forEach(function(st) {
      var item = document.createElement('div');
      item.className = 'note-item' + (st.hidden ? ' is-hidden' : '');

      var colorBar = document.createElement('div');
      colorBar.className = 'note-color ' + st.color;
      item.appendChild(colorBar);

      var text = document.createElement('div');
      text.className = 'note-text' + (st.text ? '' : ' empty');
      text.textContent = st.text || 'Пустая заметка';
      item.appendChild(text);

      if (st.hidden) {
        var badge = document.createElement('div');
        badge.className = 'note-hidden-badge';
        badge.textContent = 'скрыта';
        item.appendChild(badge);
      }

      var hideBtn = document.createElement('button');
      hideBtn.className = 'note-delete';
      hideBtn.type = 'button';
      hideBtn.title = 'Скрыть';
      hideBtn.setAttribute('aria-label', 'Скрыть');
      hideBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        st.hidden = true;
        save();
        renderAll();
        updateEmptyHint();
        renderNotesList();
      });
      item.appendChild(hideBtn);

      item.addEventListener('click', function() {
        closeNotesPanel();
        if (st.hidden) {
          st.hidden = false;
          save();
          renderSticker(st);
          updateVisBtn();
          renderNotesList();
        }
        var el = document.querySelector('.sticker[data-id="' + st.id + '"]');
        if (el) {
          el.classList.add('highlight');
          setTimeout(function() { el.classList.remove('highlight'); }, 2000);
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });

      $notesBody.appendChild(item);
    });
    updateVisBtn();
  }

  var $notesVisBtn = null;
  if ($notesClose) {
    $notesVisBtn = document.createElement('button');
    $notesVisBtn.id = 'notesVisBtn';
    $notesVisBtn.className = 'notes-vis-btn';
    $notesVisBtn.type = 'button';
    $notesVisBtn.style.display = 'none';
    $notesVisBtn.addEventListener('click', function() {
      stickers.forEach(function(s) { s.hidden = false; });
      save();
      renderAll();
      renderNotesList();
    });
    $notesBody.parentNode.insertBefore($notesVisBtn, $notesBody);
  }

  /* ===== Перетаскивание панели ===== */
  function onPanelDown(e) {
    if (e.target.closest('.notes-panel-close')) return;
    if (e.target.closest('.note-item')) return;
    if (e.target.closest('.note-delete')) return;
    e.preventDefault();
    var rect = $notesPanel.getBoundingClientRect();
    panelDragging = {
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
    $notesPanel.classList.add('dragging');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    document.addEventListener('pointermove', onPanelMove);
    document.addEventListener('pointerup', onPanelUp);
    document.addEventListener('pointercancel', onPanelUp);
  }

  function onPanelMove(e) {
    if (!panelDragging) return;
    var x = e.clientX - panelDragging.offsetX;
    var y = e.clientY - panelDragging.offsetY;
    var w = $notesPanel.offsetWidth;
    var h = $notesPanel.offsetHeight;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    y = Math.max(8, Math.min(y, window.innerHeight - h - 8));
    $notesPanel.style.left = x + 'px';
    $notesPanel.style.top = y + 'px';
    $notesPanel.style.right = 'auto';
    $notesPanel.style.bottom = 'auto';
  }

  function onPanelUp() {
    if (!panelDragging) return;
    panelDragging = null;
    $notesPanel.classList.remove('dragging');
    document.removeEventListener('pointermove', onPanelMove);
    document.removeEventListener('pointerup', onPanelUp);
    document.removeEventListener('pointercancel', onPanelUp);
    lsSet(PANEL_POS_KEY, JSON.stringify({
      left: $notesPanel.style.left,
      top: $notesPanel.style.top
    }));
  }

  function restorePanelPos() {
    var raw = lsGet(PANEL_POS_KEY);
    if (!raw) return;
    try {
      var pos = JSON.parse(raw);
      if (pos && pos.left && pos.top) {
        var x = parseInt(pos.left, 10);
        var y = parseInt(pos.top, 10);
        if (!isNaN(x) && !isNaN(y)) {
          var w = $notesPanel.offsetWidth || 300;
          var h = $notesPanel.offsetHeight || 320;
          x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
          y = Math.max(8, Math.min(y, window.innerHeight - h - 8));
          $notesPanel.style.left = x + 'px';
          $notesPanel.style.top = y + 'px';
          $notesPanel.style.right = 'auto';
          $notesPanel.style.bottom = 'auto';
        }
      }
    } catch (e) {}
  }

  window.addEventListener('resize', function() {
    if (!$notesPanel.classList.contains('open')) return;
    var rect = $notesPanel.getBoundingClientRect();
    var w = $notesPanel.offsetWidth;
    var h = $notesPanel.offsetHeight;
    if (rect.right > window.innerWidth - 8) {
      $notesPanel.style.left = Math.max(8, window.innerWidth - w - 8) + 'px';
      $notesPanel.style.right = 'auto';
    }
    if (rect.bottom > window.innerHeight - 8) {
      $notesPanel.style.top = Math.max(8, window.innerHeight - h - 8) + 'px';
      $notesPanel.style.bottom = 'auto';
    }
  });

  $btnAdd.addEventListener('click', function() {
    createSticker();
    if ($tip) {
      $tip.classList.remove('show');
      $tipCloud.classList.remove('show');
      lsSet('wiki_stickers_tip_seen', '1');
    }
    if (!lsGet('wiki_stickers_warned')) {
      lsSet('wiki_stickers_warned', '1');
      if ($hintBar) $hintBar.classList.add('show');
    }
  });

  /* Клик по кнопке с 3 полосками открывает/закрывает панель */
  $btnList.addEventListener('click', function(e) {
    e.stopPropagation();
    if ($notesPanel.classList.contains('open')) {
      closeNotesPanel();
    } else {
      openNotesPanel();
    }
  });

  $notesClose.addEventListener('click', closeNotesPanel);
  $notesOverlay.addEventListener('click', closeNotesPanel);

  /* ===== Стили ===== */
  var NOTEBOOK_SVG = encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="20" y="10" width="32" height="44" rx="3"/>' +
      '<path d="M12 16h8M12 24h8M12 32h8M12 40h8"/>' +
      '<path d="M28 20h16M28 28h16M28 36h12"/>' +
    '</svg>'
  );

  var HIDE_EYE_SVG = encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 3l18 18"/>' +
      '<path d="M10.6 10.6a2 2 0 002.8 2.8"/>' +
      '<path d="M9.9 5.1A10.4 10.4 0 0112 5c5 0 9 4.5 10 7-.5 1.2-1.6 2.8-3.1 4.2"/>' +
      '<path d="M6.2 6.2C4.3 7.6 3 9.6 2 12c1 2.5 5 7 10 7 1.4 0 2.7-.4 3.9-1"/>' +
    '</svg>'
  );

  var SHOW_EYE_SVG = encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M1.5 12S5 5.5 12 5.5 22.5 12 22.5 12 19 18.5 12 18.5 1.5 12 1.5 12z"/>' +
      '<circle cx="12" cy="12" r="3"/>' +
    '</svg>'
  );

  var YELLOW_STICKER_SVG = encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#fff8c4"/>' +
          '<stop offset="1" stop-color="#f2cf3e"/>' +
        '</linearGradient>' +
        '<filter id="s" x="-30%" y="-30%" width="160%" height="160%">' +
          '<feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#8a6b10" flood-opacity="0.35"/>' +
        '</filter>' +
      '</defs>' +
      '<g filter="url(#s)" transform="rotate(-6 32 32)">' +
        '<path d="M6 6 H58 V50 C50 52 40 54 32 58 C24 61 14 60 6 58 Z" fill="url(#g)"/>' +
        '<path d="M6 58 C16 60 24 59 30 54 C24 52 16 52 10 54 Z" fill="#f7dc6a" opacity="0.9"/>' +
        '<path d="M6 58 C14 60 22 59 28 56 L24 50 C18 54 12 55 6 55 Z" fill="#d9b32e" opacity="0.55"/>' +
      '</g>' +
    '</svg>'
  );

  var styleEl = document.createElement('style');
  styleEl.textContent =
    '.fab-wrap {' +
      'position: fixed !important; right: 24px !important; bottom: 24px !important;' +
      'display: flex !important; flex-direction: row !important; align-items: center !important;' +
      'gap: 14px !important; z-index: 9000 !important;' +
    '}' +
    '.fab-wrap #btnAdd { order: 1 !important; }' +
    '.fab-wrap #btnList { order: 2 !important; }' +

    '.fab-wrap button {' +
      'width: 56px !important; height: 56px !important; border-radius: 50% !important;' +
      'border: none !important; cursor: pointer !important;' +
      'display: inline-flex !important; align-items: center !important; justify-content: center !important;' +
      'font-size: 22px !important; line-height: 1 !important; padding: 0 !important;' +
      'transition: transform .15s ease, box-shadow .15s ease, filter .15s ease !important;' +
    '}' +

    '.fab-wrap #btnAdd {' +
      'background: #b6e01a !important;' +
      'color: #1f2a10 !important;' +
      'box-shadow: 0 0 0 8px rgba(182,224,26,0.18), 0 6px 18px rgba(150,190,10,0.45), inset 0 1px 0 rgba(255,255,255,0.45) !important;' +
      'font-size: 0 !important;' +
    '}' +
    '.fab-wrap #btnAdd::before {' +
      'content: "" !important; display: block !important;' +
      'width: 30px !important; height: 30px !important;' +
      'background: url("data:image/svg+xml;utf8,' + NOTEBOOK_SVG + '") center/contain no-repeat !important;' +
      'filter: drop-shadow(0 1px 1px rgba(0,0,0,0.15)) !important;' +
    '}' +

    '.fab-wrap #btnList {' +
      'background: #3a4252 !important;' +
      'color: #fff !important;' +
      'box-shadow: 0 0 0 8px rgba(58,66,82,0.16), 0 6px 18px rgba(30,36,48,0.45), inset 0 1px 0 rgba(255,255,255,0.18) !important;' +
      'font-size: 0 !important;' +
    '}' +
    '.fab-wrap #btnList::before {' +
      'content: "" !important; display: block !important;' +
      'width: 18px !important; height: 2px !important; background: #fff !important;' +
      'border-radius: 2px !important; box-shadow: 0 6px 0 #fff, 0 -6px 0 #fff !important;' +
    '}' +

    '.fab-wrap #btnAdd:hover, .fab-wrap #btnList:hover { transform: translateY(-2px) scale(1.04); filter: brightness(1.05); }' +
    '.fab-wrap #btnAdd:active, .fab-wrap #btnList:active { transform: translateY(0) scale(0.97); }' +

    '#stickerTip {' +
      'position: fixed !important; right: 96px !important; bottom: 112px !important; z-index: 9500 !important;' +
      'display: none !important; align-items: center !important; gap: 14px !important;' +
      'padding: 12px 18px 12px 12px !important;' +
      'background: linear-gradient(135deg, #ffffff 0%, #f4f7fb 100%) !important;' +
      'border-radius: 28px !important;' +
      'box-shadow: 0 12px 30px rgba(20,40,80,0.16), 0 2px 6px rgba(20,40,80,0.08) !important;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
      'animation: tipPop .28s cubic-bezier(.2,.8,.3,1.2);' +
    '}' +
    '#stickerTip.show { display: inline-flex !important; }' +
    '@keyframes tipPop {' +
      '0% { opacity: 0; transform: translateY(12px) scale(.92); }' +
      '100% { opacity: 1; transform: translateY(0) scale(1); }' +
    '}' +

    '#stickerTip .tip-arrow {' +
      'width: 44px !important; height: 44px !important; border-radius: 50% !important; flex-shrink: 0 !important;' +
      'display: inline-flex !important; align-items: center !important; justify-content: center !important;' +
      'background: #b6e01a !important;' +
      'color: #1f2a10 !important; font-size: 20px !important; font-weight: 800 !important;' +
      'box-shadow: 0 0 0 8px rgba(182,224,26,0.20), 0 4px 12px rgba(150,190,10,0.45) !important;' +
    '}' +
    '#stickerTip .tip-label {' +
      'font-size: 13px !important; font-weight: 800 !important; letter-spacing: .08em !important;' +
      'line-height: 1.25 !important; color: #2a3344 !important; text-transform: uppercase !important;' +
      'max-width: 130px !important;' +
    '}' +
    '#stickerTipClose {' +
      'position: absolute !important; top: -10px !important; right: -10px !important;' +
      'width: 26px !important; height: 26px !important; border-radius: 50% !important; border: none !important; cursor: pointer !important;' +
      'background: #fff !important; color: #2a3344 !important; font-size: 15px !important; line-height: 1 !important;' +
      'display: inline-flex !important; align-items: center !important; justify-content: center !important;' +
      'box-shadow: 0 3px 10px rgba(20,40,80,0.22) !important;' +
      'transition: transform .12s ease, background .12s ease !important;' +
    '}' +
    '#stickerTipClose:hover { transform: scale(1.12); background: #f0f2f5 !important; }' +
    '#stickerTipClose:active { transform: scale(0.95); }' +

    '#stickerTip::after {' +
      'content: "" !important; position: absolute !important; left: 26px !important; bottom: -18px !important;' +
      'width: 70px !important; height: 28px !important; pointer-events: none !important;' +
      'border-left: 2px dashed rgba(45,55,72,0.55) !important;' +
      'border-bottom: 2px dashed rgba(45,55,72,0.55) !important;' +
      'border-radius: 0 0 0 40px !important;' +
    '}' +

    '#stickerTip::before {' +
      'content: "" !important; position: absolute !important;' +
      'right: 16px !important; top: -64px !important;' +
      'width: 52px !important; height: 52px !important;' +
      'background: url("data:image/svg+xml;utf8,' + YELLOW_STICKER_SVG + '") center/contain no-repeat !important;' +
      'pointer-events: none !important;' +
    '}' +

    '#stickerTipCloud {' +
      'position: fixed !important; right: 310px !important; bottom: 132px !important; z-index: 9490 !important;' +
      'display: none !important;' +
      'width: 72px !important; height: 50px !important;' +
      'pointer-events: none !important;' +
    '}' +
    '#stickerTipCloud.show { display: block !important; }' +
    '#stickerTipCloud::before { content: none !important; }' +
    '#stickerTipCloud::after { content: none !important; }' +

    '.notes-panel {' +
      'position: fixed !important; right: 16px !important; bottom: 96px !important;' +
      'width: min(300px, calc(100vw - 32px)) !important;' +
      'max-height: 70vh !important;' +
      'background: #ffffff !important;' +
      'border: none !important;' +
      'border-radius: 26px !important;' +
      'box-shadow: 0 12px 32px rgba(20,40,80,0.18), 0 2px 8px rgba(20,40,80,0.08) !important;' +
      'padding: 8px !important;' +
      'z-index: 9600 !important;' +
      'display: none !important;' +
      'flex-direction: column !important;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
      'touch-action: none !important;' +
      'overflow: hidden !important;' +
    '}' +
    '.notes-panel.open { display: flex !important; }' +
    '.notes-panel.dragging { cursor: grabbing !important; }' +

    '.notes-panel-header { display: none !important; }' +

    '.notes-panel-body {' +
      'overflow-y: auto !important;' +
      'padding: 4px !important;' +
      'display: flex !important; flex-direction: column !important; gap: 2px !important;' +
      'background: #ffffff !important;' +
      'border: none !important;' +
    '}' +

    '.note-item {' +
      'display: flex !important; align-items: center !important; gap: 12px !important;' +
      'padding: 12px 14px !important;' +
      'border: none !important;' +
      'border-radius: 16px !important;' +
      'cursor: pointer !important;' +
      'background: transparent !important;' +
      'box-shadow: none !important;' +
      'transition: background .15s ease !important;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
    '}' +
    '.note-item:hover, .note-item:active { background: #ececee !important; }' +

    '.note-color {' +
      'width: 6px !important; height: 28px !important; border-radius: 4px !important; flex-shrink: 0 !important;' +
      'border: none !important;' +
    '}' +
    '.note-color.yellow { background: #f5d43c !important; }' +
    '.note-color.green  { background: #8fd14f !important; }' +
    '.note-color.blue   { background: #7fb7f5 !important; }' +
    '.note-color.pink   { background: #f59ac1 !important; }' +
    '.note-color.purple { background: #b79cf5 !important; }' +

    '.note-text {' +
      'flex: 1 !important; font-size: 15px !important; font-weight: 500 !important; line-height: 1.3 !important;' +
      'color: #1f2733 !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
    '}' +
    '.note-text.empty { color: #8a929c !important; font-style: italic !important; }' +

    '.note-hidden-badge {' +
      'font-size: 11px !important; color: #6b7280 !important; background: #e9eaee !important;' +
      'border-radius: 8px !important; padding: 2px 8px !important; flex-shrink: 0 !important; white-space: nowrap !important;' +
    '}' +

    '.note-delete {' +
      'width: 36px !important; height: 36px !important; border-radius: 50% !important;' +
      'border: none !important; cursor: pointer !important;' +
      'background: transparent !important; color: #000 !important;' +
      'display: inline-flex !important; align-items: center !important; justify-content: center !important;' +
      'font-size: 0 !important;' +
      'box-shadow: none !important;' +
    '}' +
    '.note-delete::before {' +
      'content: "" !important; display: block !important;' +
      'width: 22px !important; height: 22px !important;' +
      'background: url("data:image/svg+xml;utf8,' + HIDE_EYE_SVG + '") center/contain no-repeat !important;' +
    '}' +
    '.note-delete:hover { background: #e4e5e8 !important; }' +

    '.notes-vis-btn {' +
      'border: none !important; background: transparent !important; cursor: pointer !important;' +
      'font-size: 14px !important; font-weight: 600 !important; color: #1f2733 !important;' +
      'padding: 10px 14px !important; border-radius: 14px !important;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;' +
      'display: inline-flex !important; align-items: center !important; gap: 8px !important;' +
    '}' +
    '.notes-vis-btn::before {' +
      'content: "" !important; display: block !important;' +
      'width: 18px !important; height: 18px !important;' +
      'background: url("data:image/svg+xml;utf8,' + SHOW_EYE_SVG + '") center/contain no-repeat !important;' +
    '}' +
    '.notes-vis-btn:hover { background: #ececee !important; }' +

    '.sticker-head { display: flex !important; align-items: center !important; gap: 6px !important; padding: 6px 8px !important; }' +
    '.sticker-grip { flex: 1 !important; display: inline-flex !important; align-items: center !important; gap: 3px !important; cursor: grab !important; opacity: 0.55 !important; }' +
    '.sticker-grip span { display: block !important; width: 3px !important; height: 14px !important; border-radius: 2px !important; background: currentColor !important; }' +
    '.sticker-min, .sticker-close { width: 28px !important; height: 28px !important; border: none !important; cursor: pointer !important; border-radius: 8px !important; background: rgba(0,0,0,0.06) !important; color: inherit !important; font-size: 15px !important; line-height: 1 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; padding: 0 !important; transition: background .15s ease, transform .12s ease !important; }' +
    '.sticker-min:hover, .sticker-close:hover { background: rgba(0,0,0,0.14) !important; }' +
    '.sticker-min:active, .sticker-close:active { transform: scale(0.94) !important; }' +
    '.sticker-close { font-size: 14px !important; }' +

    '.sticker-min-overlay { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(15,20,30,0.45); z-index: 9800; display: flex; align-items: center; justify-content: center; padding: 16px; }' +
    '.sticker-min-dialog { background: #fff; border-radius: 14px; padding: 18px 20px; max-width: 320px; width: 100%; box-shadow: 0 10px 30px rgba(0,0,0,0.25); }' +
    '.smd-title { font-size: 15px; font-weight: 700; color: #2f3749; margin-bottom: 6px; }' +
    '.smd-text { font-size: 13px; color: #555; line-height: 1.45; margin-bottom: 14px; }' +
    '.smd-row { display: flex; gap: 8px; }' +
    '.smd-btn { flex: 1; border: none; cursor: pointer; border-radius: 10px; padding: 10px 12px; font-size: 13px; font-weight: 700; }' +
    '.smd-primary { background: #b6e01a; color: #1f2a10; }' +
    '.smd-secondary { background: #f0f2f5; color: #2f3749; }' +
    '.note-item.is-hidden .note-text { opacity: 0.55; }';
  document.head.appendChild(styleEl);

  /* ===== Тултип и облако ===== */
  var $tip = document.getElementById('stickerTip');
  if (!$tip) {
    $tip = document.createElement('div');
    $tip.id = 'stickerTip';
    $tip.innerHTML =
      '<span class="tip-arrow">→</span>' +
      '<span class="tip-label">Личные<br>заметки</span>' +
      '<button id="stickerTipClose" type="button" title="Закрыть">✕</button>';
    document.body.appendChild($tip);
  } else {
    if (!$tip.querySelector('.tip-arrow')) {
      var $arrow = document.createElement('span');
      $arrow.className = 'tip-arrow';
      $arrow.textContent = '→';
      $tip.appendChild($arrow);
    }
    if (!$tip.querySelector('.tip-label')) {
      var $label = document.createElement('span');
      $label.className = 'tip-label';
      $label.innerHTML = 'Личные<br>заметки';
      $tip.appendChild($label);
    }
    if (!document.getElementById('stickerTipClose')) {
      var $close2 = document.createElement('button');
      $close2.id = 'stickerTipClose';
      $close2.type = 'button';
      $close2.title = 'Закрыть';
      $close2.textContent = '✕';
      $tip.appendChild($close2);
    }
  }

  var $tipCloud = document.getElementById('stickerTipCloud');
  if (!$tipCloud) {
    $tipCloud = document.createElement('div');
    $tipCloud.id = 'stickerTipCloud';
    document.body.appendChild($tipCloud);
  }
  $tipCloud.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84" width="100%" height="100%">' +
      '<defs>' +
        '<filter id="cs" x="-30%" y="-30%" width="160%" height="160%">' +
          '<feDropShadow dx="2" dy="5" stdDeviation="4" flood-color="#142850" flood-opacity="0.18"/>' +
        '</filter>' +
      '</defs>' +
      '<g filter="url(#cs)">' +
        '<path d="M60 6 C88 6 112 20 112 40 C112 60 88 72 60 72 C48 72 38 70 30 66 L58 86 L44 68 C22 63 8 53 8 40 C8 20 32 6 60 6 Z" fill="#ffffff"/>' +
      '</g>' +
    '</svg>';

  var $tipClose = document.getElementById('stickerTipClose');

  function showTip() {
    $tip.classList.add('show');
    $tipCloud.classList.add('show');
  }
  function hideTip() {
    $tip.classList.remove('show');
    $tipCloud.classList.remove('show');
    lsSet('wiki_stickers_tip_seen', '1');
  }

  if (!lsGet('wiki_stickers_tip_seen')) {
    showTip();
  }

  if ($tipClose) {
    $tipClose.addEventListener('click', function(e) {
      e.stopPropagation();
      hideTip();
    });
  }

  if ($notesPanel) {
    $notesPanel.addEventListener('pointerdown', onPanelDown);
  }

  load();
})();