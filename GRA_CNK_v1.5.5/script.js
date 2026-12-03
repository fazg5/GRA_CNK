// CNK PWA v4b – config-driven, HTML prompts, alternates count
const DEFAULT_CONFIG = { gameId:'CNK-DEFAULT', pin:'1234', mainTasksToSolve:6, title:'Gra terenowa CNK' };
let CFG = {...DEFAULT_CONFIG};

const els = {
  views: { start: document.getElementById('start'), task: document.getElementById('task'), final: document.getElementById('final') },
  title: document.getElementById('title'),
  groupLabel: document.getElementById('groupLabel'),
  taskTitle: document.getElementById('taskTitle'),
  taskPrompt: document.getElementById('taskPrompt'),
  answerForm: document.getElementById('answerForm'),
  answerInput: document.getElementById('answerInput'),
  feedback: document.getElementById('feedback'),
  progressText: document.getElementById('progressText'),
  restartGroup: document.getElementById('restartGroup'),
  finishBack: document.getElementById('finishBack'),
  adminBtn: document.getElementById('adminBtn'),
  adminDialog: document.getElementById('adminDialog'),
  adminForm: document.getElementById('adminForm'),
  adminPin: document.getElementById('adminPin'),
  adminPanel: document.getElementById('adminPanel'),
  adminEnter: document.getElementById('adminEnter'),
  resetAll: document.getElementById('resetAll'),
  reloadTasks: document.getElementById('reloadTasks'),
  pointsToFinish: document.getElementById('pointsToFinish'),
  savePointsToFinish: document.getElementById('savePointsToFinish'),
  mapBtn: document.getElementById('mapBtn'),
  mapDialog: document.getElementById('mapDialog'),
  tabParter: document.getElementById('tabParter'),
  tabPietro: document.getElementById('tabPietro'),
  mapParter: document.getElementById('mapParter'),
  mapPietro: document.getElementById('mapPietro'),
  tabKolejnosc: document.getElementById('tabKolejnosc'),
  mapKolejnosc: document.getElementById('mapKolejnosc'),

  closeMap: document.getElementById('closeMap'),
};

let data = null;
let current = null;
let activeQuestions = [];

function show(viewId){ Object.values(els.views).forEach(v=>v.classList.remove('active')); els.views[viewId].classList.add('active'); }
function storagePrefix(){ return `cnk.v4b.${CFG.gameId}.group.` }
function storageKey(groupId){ return storagePrefix() + groupId }
function defaultState(groupId){
  return {
    groupId,
    mainIndex: (data?.groups?.[groupId]?.startIndex ?? 0),
    solvedMain: 0
  };
}
function saveState(){ localStorage.setItem(storageKey(current.groupId), JSON.stringify(current)) }
function loadState(groupId){ try{ return JSON.parse(localStorage.getItem(storageKey(groupId))) || defaultState(groupId) }catch{ return defaultState(groupId) } }

async function loadConfig(){
  try{ const res = await fetch('config.json', {cache:'no-store'}); if(res.ok){ const fresh = await res.json(); CFG = {...DEFAULT_CONFIG, ...fresh}; } }catch{}
  document.title = CFG.title; els.title.textContent = CFG.title;
}
async function loadTasks(){
  const r = await fetch('tasks.json', {cache:'no-store'});
  if(!r.ok) throw new Error('Nie udało się wczytać tasks.json');
  data = await r.json();
}

function activeQuestionsKey() {
  return `cnk.activeQuestions.${CFG.gameId}`;
}

function saveActiveQuestionIds(ids) {
  localStorage.setItem(activeQuestionsKey(), JSON.stringify(ids));
}

function loadActiveQuestionIds() {
  try {
    return JSON.parse(localStorage.getItem(activeQuestionsKey())) || null;
  } catch {
    return null;
  }
}

function buildActiveQuestions() {
  const savedIds = loadActiveQuestionIds();

  if (savedIds && Array.isArray(savedIds) && savedIds.length > 0) {
    activeQuestions = data.questionPool.filter(q => savedIds.includes(q.id));
  } else {
    activeQuestions = [...data.questionPool];
  }
}

function renderQuestionSelector() {
  const container = document.getElementById('questionSelector');
  if (!container) return;

  const savedIds = loadActiveQuestionIds() || data.questionPool.map(q => q.id);

  container.innerHTML = data.questionPool.map(q => `
    <label style="display:block; margin-bottom:8px;">
      <input type="checkbox" value="${q.id}" ${savedIds.includes(q.id) ? 'checked' : ''}>
      ${q.id}
    </label>
  `).join('');
}

function pointsToFinishKey() {
  return `cnk.pointsToFinish.${CFG.gameId}`;
}

function savePointsToFinish(value) {
  localStorage.setItem(pointsToFinishKey(), String(value));
}

function loadPointsToFinish() {
  const raw = localStorage.getItem(pointsToFinishKey());

  if (raw === null) return CFG.mainTasksToSolve;

  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 1) return CFG.mainTasksToSolve;

  return parsed;
}

function normalizeAnswer(s){
  return String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
}

function currentMainTaskIndex(){
  const mainLen = activeQuestions.length;
  return ((current.mainIndex % mainLen) + mainLen) % mainLen;
}

function renderTask(){
  els.groupLabel.textContent = `Grupa ${current.groupId}`;
  const pointsNeeded = loadPointsToFinish();
  els.progressText.textContent = `${current.solvedMain}/${pointsNeeded}`;
  els.feedback.textContent = '';
  els.feedback.className = 'feedback';

  const t = activeQuestions[currentMainTaskIndex()];

  els.taskTitle.textContent = `Zadanie ${current.solvedMain + 1}`;
  els.taskPrompt.innerHTML = t.prompt;
  els.answerInput.value = '';
  els.answerInput.focus();
}
function checkAnswer(input, task){
  const user = normalizeAnswer(input);

  // 1. Obsługa przedziału liczbowego
  if (
    task.answer &&
    typeof task.answer === 'object' &&
    task.answer.type === 'range'
  ) {
    const numericValue = parseFloat(user.replace(',', '.'));

    if (Number.isNaN(numericValue)) return false;

    return numericValue >= task.answer.min && numericValue <= task.answer.max;
  }

  // 2. Obsługa zwykłych odpowiedzi tekstowych
  const answers = Array.isArray(task.answer) ? task.answer : [task.answer];
  return answers.map(a => normalizeAnswer(a)).some(a => a === user);
}

function advance(){
  const pointsNeeded = loadPointsToFinish();

  current.solvedMain += 1;
  current.mainIndex += 1;
  saveState();

  if(current.solvedMain >= pointsNeeded){
    show('final');
  } else {
    show('task');
    renderTask();
  }
}


function resetGroup(groupId){ localStorage.removeItem(storageKey(groupId)); }

async function boot(){
  await loadConfig();
  await loadTasks();
  buildActiveQuestions();
  renderQuestionSelector();

if (els.pointsToFinish) {
  els.pointsToFinish.value = loadPointsToFinish();
}

  els.adminBtn.addEventListener('click', () => {
    els.adminPanel.classList.add('hidden');
    els.adminPin.value = '';
    els.adminDialog.showModal();
    setTimeout(() => els.adminPin.focus(), 0);
  });

  els.adminEnter.addEventListener('click', (ev) => {
    ev.preventDefault();
    if(els.adminPin.value === CFG.pin){
      els.adminForm.style.display = 'none';
      els.adminPanel.classList.remove('hidden');
    } else {
      alert('Zły PIN');
    }
  });

  document.getElementById('closeAdmin').addEventListener('click', () => {
    els.adminForm.style.display = '';
    els.adminDialog.close();
  });

  document.querySelectorAll('.resetBtn').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.group;
    if(confirm('Wyzerować postęp dla Grupy ' + g + '?')){
      resetGroup(g);
      if(current?.groupId === g){
        current = loadState(g);
        renderTask();
      }
      alert('Zresetowano');
    }
  }));

  els.resetAll.addEventListener('click', () => {
    if(confirm('Na pewno wyczyścić postęp wszystkich grup?')){
      for(let i = 1; i <= 6; i++) resetGroup(String(i));
      alert('Wyczyszczono.');
    }
  });

  els.reloadTasks.addEventListener('click', async () => {
    await loadTasks();
    buildActiveQuestions();
    renderQuestionSelector();
    alert('Przeładowano tasks.json');
  });

  document.getElementById('saveQuestionSelection')?.addEventListener('click', () => {
    const checked = [...document.querySelectorAll('#questionSelector input[type="checkbox"]:checked')]
      .map(el => el.value);

    if (checked.length === 0) {
      alert('Musisz wybrać przynajmniej jedno pytanie.');
      return;
    }

    saveActiveQuestionIds(checked);
    buildActiveQuestions();
    alert('Zapisano wybór pytań.');
  });

  els.savePointsToFinish?.addEventListener('click', () => {
  const value = parseInt(els.pointsToFinish.value, 10);

  if (Number.isNaN(value) || value < 1) {
    alert('Wpisz poprawną liczbę punktów większą od 0.');
    return;
  }

  savePointsToFinish(value);
  alert('Zapisano limit punktów.');
});

  document.querySelectorAll('.groupBtn').forEach(btn => btn.addEventListener('click', async () => {
    const groupId = btn.dataset.group;
    try{
      current = loadState(groupId);
      show('task');
      renderTask();
    } catch(e){
      alert(e.message || 'Błąd wczytywania');
    }
  }));

  els.answerForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const t = activeQuestions[currentMainTaskIndex()];
    const ok = checkAnswer(els.answerInput.value, t);

    if(ok){
      els.feedback.textContent = '✔️ Poprawna odpowiedź!';
      els.feedback.className = 'feedback ok';
      setTimeout(advance, 450);
    } else {
      els.feedback.textContent = '❌ Nieprawidłowa odpowiedź. Spróbuj ponownie.';
      els.feedback.className = 'feedback bad';
    }
  });

  els.restartGroup.addEventListener('click', () => {
    show('start');
  });

  els.finishBack.addEventListener('click', () => {
    show('start');
  });

  if('serviceWorker' in navigator){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(()=>{});
    });
  }
}
boot();
