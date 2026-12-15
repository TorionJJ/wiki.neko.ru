/* =============== РЕДАКТОР СЦЕНАРИЕВ (ДЕРЕВО) =============== */
function createScenarioInSection(secId) {
  if (!findSection(secId)) return;
  currentScenarioCtx = { secId, scenarioId: null };
  $('#scenarioQuestionInput').value = '';
  scenarioTreeBuffer = { question: '', answers: [{ text: '', icon: '👉', resultTitle: '', result: '' }] };
  renderScenarioAnswersBuffer();
  openModal('scenarioEditModal');
}
function createScenarioFirst() {
  const cats = getVisibleCategories();
  let firstSec = null;
  for (const c of cats) { if (c.sections && c.sections.length) { firstSec = c.sections[0]; break; } }
  if (!firstSec) { alert('Сначала создайте хотя бы один раздел'); return; }
  createScenarioInSection(firstSec.id);
}
function editScenario(secId, scenarioId) {
  const sec = findSection(secId); if (!sec) return;
  const sc = sec.items.find(x => x.id === scenarioId && x.type === 'scenario');
  if (!sc) return;
  currentScenarioCtx = { secId, scenarioId };
  $('#scenarioQuestionInput').value = sc.question || '';
  scenarioTreeBuffer = JSON.parse(JSON.stringify({ question: sc.question || '', answers: sc.answers || [] }));
  if (!scenarioTreeBuffer.answers.length) scenarioTreeBuffer.answers.push({ text: '', icon: '👉', resultTitle: '', result: '' });
  renderScenarioAnswersBuffer();
  openModal('scenarioEditModal');
}

function renderScenarioAnswersBuffer() {
  const list = $('#scenarioAnswersList');
  if (!list) return;
  list.innerHTML = '';
  list.appendChild(renderAnswersEditor(scenarioTreeBuffer, 0));
}

function renderAnswersEditor(node, depth) {
  const box = document.createElement('div');
  box.style.cssText = 'border-left:' + (depth ? '3px solid #f59e0b' : 'none') + ';padding-left:' + (depth ? '12px' : '0') + ';margin-bottom:10px;';
  if (depth > 0) {
    const qRow = document.createElement('div');
    qRow.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;align-items:center;';
    qRow.innerHTML = '<span style="font-weight:700;font-size:12px;color:#f59e0b;">Вопрос уровня ' + (depth + 1) + ':</span><input type="text" class="cev-input" placeholder="Вопрос" value="' + esc(node.question || '') + '" data-qnode="1" style="flex:1;">';
    box.appendChild(qRow);
    qRow.querySelector('input').addEventListener('input', function() { node.question = this.value; });
  }
  node.answers.forEach((ans, i) => {
    const row = document.createElement('div');
    row.style.cssText = 'background:var(--bg-main);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;';
    const isFinal = !ans.next;
    row.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:8px;align-items:center;">' +
        '<input type="text" class="cev-input" style="width:70px;" placeholder="Иконка" value="' + esc(ans.icon || '👉') + '" data-field="icon">' +
        '<input type="text" class="cev-input" style="flex:1;" placeholder="Текст ответа" value="' + esc(ans.text || '') + '" data-field="text">' +
        '<select class="cev-input" style="width:auto;" data-field="kind">' +
          '<option value="result"' + (isFinal ? ' selected' : '') + '>Ответ (финал)</option>' +
          '<option value="next"' + (!isFinal ? ' selected' : '') + '>Переход к вопросу</option>' +
        '</select>' +
        '<button type="button" class="cev-btn-cancel" style="width:auto;padding:6px 12px;" data-act="del">✕</button>' +
      '</div>';
    if (isFinal) {
      const resTitle = document.createElement('input');
      resTitle.type = 'text'; resTitle.className = 'cev-input'; resTitle.style.marginBottom = '8px';
      resTitle.placeholder = 'Заголовок результата'; resTitle.value = ans.resultTitle || '';
      resTitle.addEventListener('input', () => ans.resultTitle = resTitle.value);
      row.appendChild(resTitle);
      const resArea = document.createElement('textarea');
      resArea.className = 'cev-input'; resArea.style.minHeight = '70px';
      resArea.placeholder = 'Текст результата (можно HTML)'; resArea.value = ans.result || '';
      resArea.addEventListener('input', () => ans.result = resArea.value);
      row.appendChild(resArea);
    } else {
      const nested = document.createElement('div');
      nested.style.cssText = 'background:rgba(245,158,11,0.06);border:1px dashed #f59e0b;border-radius:8px;padding:10px;margin-top:8px;';
      nested.appendChild(renderAnswersEditor(ans.next, depth + 1));
      row.appendChild(nested);
    }
    row.querySelector('[data-field="icon"]').addEventListener('input', function(){ ans.icon = this.value; });
    row.querySelector('[data-field="text"]').addEventListener('input', function(){ ans.text = this.value; });
    row.querySelector('[data-field="kind"]').addEventListener('change', function(){
      if (this.value === 'result') { delete ans.next; if (!ans.resultTitle) ans.resultTitle = ''; if (!ans.result) ans.result = ''; }
      else { delete ans.result; delete ans.resultTitle; ans.next = { question: 'Новый вопрос', answers: [{ text: '', icon: '👉', resultTitle: '', result: '' }] }; }
      renderScenarioAnswersBuffer();
    });
    row.querySelector('[data-act="del"]').addEventListener('click', function(){
      node.answers.splice(i, 1);
      if (!node.answers.length) node.answers.push({ text: '', icon: '👉', resultTitle: '', result: '' });
      renderScenarioAnswersBuffer();
    });
    box.appendChild(row);
  });
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'cev-btn-cancel';
  addBtn.style.cssText = 'width:100%;padding:8px;font-size:13px;';
  addBtn.textContent = '+ Добавить ответ на этом уровне';
  addBtn.onclick = () => { node.answers.push({ text: '', icon: '👉', resultTitle: '', result: '' }); renderScenarioAnswersBuffer(); };
  box.appendChild(addBtn);
  return box;
}

function saveScenarioEdit() {
  if (!currentScenarioCtx || !scenarioTreeBuffer) return;
  const sec = findSection(currentScenarioCtx.secId); if (!sec) return;
  const question = $('#scenarioQuestionInput').value.trim();
  if (!question) { alert('Введите вопрос'); return; }
  function cleanNode(node) {
    node.answers = (node.answers || []).filter(a => (a.text || '').trim() || a.next);
    node.answers.forEach(a => { if (a.next) cleanNode(a.next); });
    return node;
  }
  scenarioTreeBuffer.question = question;
  cleanNode(scenarioTreeBuffer);
  if (!scenarioTreeBuffer.answers.length) { alert('Добавьте хотя бы один ответ'); return; }
  const sc = { type: 'scenario', id: currentScenarioCtx.scenarioId || uid('sc'), question, answers: scenarioTreeBuffer.answers };
  const idx = sec.items.findIndex(x => x.id === currentScenarioCtx.scenarioId);
  if (idx >= 0) sec.items[idx] = sc;
  else sec.items.push(sc);
  saveData(); renderAll(); closeModal('scenarioEditModal'); showToast('Сценарий сохранён');
}
