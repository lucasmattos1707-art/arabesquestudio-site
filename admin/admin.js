(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/admin';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';
  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const dashboardError = document.getElementById('dashboard-error');
  const visitorList = document.getElementById('visitor-list');
  const visitorsModal = document.getElementById('visitors-modal');
  const deleteModal = document.getElementById('delete-visitor-modal');
  const teachModal = document.getElementById('teach-modal');
  const questionView = document.getElementById('teach-question-view');
  const libraryView = document.getElementById('teach-library-view');
  const knowledgeList = document.getElementById('knowledge-list');
  const transcriptView = document.getElementById('teach-transcript');
  const teachMessage = document.getElementById('teach-message');
  const recordButton = document.getElementById('teach-record');
  const saveButton = document.getElementById('teach-save');
  const questionBank = window.arabesqueTeachingQuestions || [];
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let refreshTimer = 0;
  let busy = false;
  let knowledgeFacts = [];
  let remainingQuestions = [];
  let questionIndex = 0;
  let metricsExpanded = false;
  let editingFact = null;
  let transcript = '';
  let hasNewTranscript = false;
  let recorder = null;
  let audioStream = null;
  let chunks = [];
  let recordingTimer = 0;
  let deleteVisitId = '';

  function request(path, options = {}) {
    return fetch(API + path, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) }
    });
  }
  function showLogin() {
    loginView.hidden = false;
    dashboardView.hidden = true;
    clearInterval(refreshTimer);
  }
  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    loadDashboard();
    clearInterval(refreshTimer);
    refreshTimer = setInterval(loadDashboard, 30000);
  }
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginError.hidden = true;
    const button = loginForm.querySelector('button');
    button.disabled = true;
    try {
      const response = await fetch(API + '/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: document.getElementById('username').value, password: document.getElementById('password').value })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível entrar.');
      token = data.token;
      sessionStorage.setItem(TOKEN_KEY, token);
      document.getElementById('password').value = '';
      showDashboard();
    } catch (error) {
      loginError.textContent = error.message || 'Não foi possível entrar.';
      loginError.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  async function loadDashboard() {
    if (busy) return;
    busy = true;
    dashboardError.hidden = true;
    try {
      const response = await request('/dashboard');
      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        token = '';
        sessionStorage.removeItem(TOKEN_KEY);
        showLogin();
        return;
      }
      if (!response.ok) throw Error(data?.error || 'Não foi possível carregar os dados.');
      renderMetrics(data.metrics || {});
      renderVisitors(data.visitors || []);
      document.getElementById('updated').textContent = 'Atualizado ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível carregar os dados.';
      dashboardError.hidden = false;
    } finally {
      busy = false;
    }
  }
  const metricsSpec = [
    ['unique_visitors', 'Visitas únicas', 'pink', 'Visitantes únicos identificados por um código anônimo.'],
    ['form_starts', 'Iniciaram', 'navy', 'Visitantes que começaram o formulário.'],
    ['completed_forms', 'Concluídos', 'blue', 'Formulários enviados com sucesso.'],
    ['conversions', 'Convertidos', 'green', 'Visitantes marcados como convertidos pela Kelly.'],
    ['active_seconds', 'Tempo de interação', 'gradient', 'Tempo ativo acumulado enquanto houve interação na página.']
  ];
  function renderMetrics(metrics) {
    const host = document.getElementById('metrics');
    host.replaceChildren(...metricsSpec.map(([key, label, tone, description]) => {
      const card = document.createElement('article');
      card.className = 'metric metric--' + tone;
      const head = document.createElement('div');
      head.className = 'metric-head';
      const title = document.createElement('span');
      title.className = 'metric-title';
      title.textContent = label;
      const value = document.createElement('strong');
      value.className = 'metric-value';
      value.textContent = key === 'active_seconds' ? formatTime(metrics[key]) : Number(metrics[key] || 0).toLocaleString('pt-BR');
      head.append(title, value);
      const detail = document.createElement('p');
      detail.className = 'metric-detail';
      detail.textContent = description;
      detail.hidden = !metricsExpanded;
      card.classList.toggle('is-expanded', metricsExpanded);
      card.append(head, detail);
      return card;
    }));
  }
  document.getElementById('metrics-toggle').addEventListener('click', event => {
    metricsExpanded = !metricsExpanded;
    const button = event.currentTarget;
    button.setAttribute('aria-expanded', String(metricsExpanded));
    button.setAttribute('aria-label', metricsExpanded ? 'Recolher todos os indicadores' : 'Expandir todos os indicadores');
    button.title = metricsExpanded ? 'Recolher todos os indicadores' : 'Expandir todos os indicadores';
    document.getElementById('metrics-toggle-icon').textContent = metricsExpanded ? '−' : '+';
    document.querySelectorAll('.metric-detail').forEach(detail => { detail.hidden = !metricsExpanded; });
    document.querySelectorAll('.metric').forEach(card => card.classList.toggle('is-expanded', metricsExpanded));
  });
  function formatTime(value) {
    let seconds = Math.max(0, Number(value) || 0);
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return hours ? hours + 'h ' + minutes + 'min' : minutes + 'min ' + rest + 's';
  }
  function renderVisitors(rows) {
    document.getElementById('count').textContent = rows.length + ' visitas';
    document.getElementById('visitor-modal-count').textContent = rows.length + ' visitas recentes';
    visitorList.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Ainda não há visitas registradas.';
      visitorList.append(empty);
      return;
    }
    rows.forEach(row => visitorList.append(makeVisitorRow(row)));
  }
  function makeVisitorRow(row) {
    const article = document.createElement('article');
    article.className = 'visitor-row';
    const person = document.createElement('div');
    person.className = 'person';
    const avatar = document.createElement('div');
    const avatarTone = row.converted ? 'avatar--green' : row.form_completed ? 'avatar--completed' : row.form_started ? 'avatar--started' : '';
    avatar.className = 'avatar ' + avatarTone;
    avatar.setAttribute('aria-label', row.converted ? 'Visitante convertido' : row.form_completed ? 'Formulário concluído' : row.form_started ? 'Iniciou o formulário' : 'Visitante anônimo');
    avatar.innerHTML = row.converted
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></svg>';
    const copy = document.createElement('div');
    copy.className = 'person-copy';
    const name = document.createElement('strong');
    name.textContent = row.responsible_name || 'Visitante ' + row.visit_number;
    const sub = document.createElement('small');
    sub.textContent = row.form_completed ? (row.student_name || 'Cadastro enviado') : 'Arabesque · visita anônima';
    copy.append(name, sub);
    person.append(avatar, copy);
    let pressTimer = 0;
    person.addEventListener('contextmenu', event => { event.preventDefault(); openDelete(row); });
    person.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      pressTimer = window.setTimeout(() => { pressTimer = 0; openDelete(row); }, 1000);
    });
    ['pointerup', 'pointercancel', 'pointerleave', 'pointermove'].forEach(type => person.addEventListener(type, () => {
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = 0;
    }, { passive: true }));

    const journey = document.createElement('div');
    journey.className = 'row-detail journey';
    const journeyTitle = document.createElement('strong');
    journeyTitle.textContent = row.converted ? 'Convertido' : row.form_completed ? 'Formulário concluído' : row.form_started ? 'Iniciou o formulário' : 'Visitou sem iniciar';
    const journeySub = document.createElement('span');
    journeySub.textContent = row.form_started && !row.form_completed ? 'Etapa ' + Math.max(1, Number(row.form_step || 1)) + ' de 7' : row.form_completed ? 'Cadastro recebido' : 'Nenhuma etapa iniciada';
    journey.append(journeyTitle, journeySub);

    const activity = document.createElement('div');
    activity.className = 'row-detail activity';
    const time = document.createElement('strong');
    time.textContent = 'Tempo ativo: ' + formatTime(row.active_seconds);
    const seen = document.createElement('span');
    seen.textContent = 'Última atividade: ' + new Date(row.last_seen_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    activity.append(time, seen);

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'status-button is-converted';
    action.setAttribute('aria-label', row.converted ? 'Desmarcar conversão' : 'Marcar como convertido');
    action.setAttribute('aria-pressed', String(Boolean(row.converted)));
    action.title = row.converted ? 'Tocar para desmarcar convertido' : 'Marcar como convertido';
    action.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    action.addEventListener('click', () => setConverted(row.id, !row.converted, action));
    article.append(person, journey, activity, action);
    return article;
  }
  async function setConverted(id, converted, button) {
    button.disabled = true;
    try {
      const response = await request('/visits/' + encodeURIComponent(id), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ converted })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível atualizar.');
      await loadDashboard();
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível atualizar.';
      dashboardError.hidden = false;
      button.disabled = false;
    }
  }
  function openDelete(row) {
    deleteVisitId = row.id;
    if (!deleteModal.open) deleteModal.showModal();
  }
  document.getElementById('delete-cancel').addEventListener('click', () => { deleteVisitId = ''; deleteModal.close(); });
  document.getElementById('delete-confirm').addEventListener('click', async event => {
    if (!deleteVisitId) return;
    const button = event.currentTarget;
    button.disabled = true;
    dashboardError.hidden = true;
    try {
      const response = await request('/visits/' + encodeURIComponent(deleteVisitId), { method: 'DELETE' });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível excluir esses dados.');
      deleteVisitId = '';
      deleteModal.close();
      await loadDashboard();
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível excluir esses dados.';
      dashboardError.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
  document.getElementById('journey-open').addEventListener('click', () => visitorsModal.showModal());
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
  document.getElementById('refresh').addEventListener('click', loadDashboard);
  document.getElementById('logout').addEventListener('click', async () => {
    try { await request('/logout', { method: 'POST' }); } catch (_error) { }
    token = '';
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
  });

  async function loadKnowledge() {
    const response = await request('/knowledge');
    const data = await response.json().catch(() => null);
    if (response.status === 401) {
      token = '';
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
      throw Error('Sua sessão expirou. Entre novamente.');
    }
    if (!response.ok) throw Error(data?.error || 'Não foi possível carregar as respostas.');
    knowledgeFacts = data.facts || [];
    return knowledgeFacts;
  }
  function renderKnowledge() {
    knowledgeList.replaceChildren();
    if (!knowledgeFacts.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Ainda não há respostas registradas. Volte às perguntas para começar.';
      knowledgeList.append(empty);
      return;
    }
    knowledgeFacts.forEach(fact => {
      const card = document.createElement('article');
      card.className = 'knowledge-item';
      const answer = document.createElement('button');
      answer.type = 'button';
      answer.className = 'knowledge-answer';
      const question = document.createElement('strong');
      question.textContent = fact.question;
      const text = document.createElement('span');
      text.textContent = fact.fact_text;
      const status = document.createElement('small');
      status.className = 'knowledge-status' + (fact.status === 'published' ? ' is-published' : fact.status === 'rejected' ? ' is-rejected' : '');
      status.textContent = fact.status === 'published' ? 'Publicado no chat público · toque para gravar novamente' : fact.status === 'rejected' ? 'Descartado · toque para gravar novamente' : 'Aguardando revisão · toque para gravar novamente';
      answer.append(question, text, status);
      answer.addEventListener('click', () => editFact(fact));
      const actions = document.createElement('div');
      actions.className = 'knowledge-actions';
      if (fact.status === 'pending') {
        actions.append(makeKnowledgeButton('Descartar', 'button-red', () => updateFact(fact.id, 'rejected')));
        actions.append(makeKnowledgeButton('Publicar para a Luna', 'button-green', () => updateFact(fact.id, 'published')));
      } else if (fact.status === 'published') {
        actions.append(makeKnowledgeButton('Retirar do chat', 'button-red', () => updateFact(fact.id, 'rejected')));
      } else {
        actions.append(makeKnowledgeButton('Voltar para revisão', 'button-light', () => updateFact(fact.id, 'pending')));
      }
      card.append(answer, actions);
      knowledgeList.append(card);
    });
  }
  function makeKnowledgeButton(label, style, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button ' + style;
    button.textContent = label;
    button.addEventListener('click', handler);
    return button;
  }
  async function updateFact(id, status) {
    try {
      const response = await request('/knowledge/' + encodeURIComponent(id), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível atualizar a resposta.');
      await loadKnowledge();
      renderKnowledge();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível atualizar a resposta.';
      teachMessage.classList.add('is-error');
    }
  }
  async function openKnowledge() {
    teachMessage.classList.remove('is-error');
    teachMessage.textContent = '';
    libraryView.hidden = false;
    questionView.hidden = true;
    document.querySelector('.teach-actions').hidden = true;
    try {
      await loadKnowledge();
      renderKnowledge();
    } catch (error) {
      const message = document.createElement('p');
      message.className = 'empty';
      message.textContent = error.message || 'Não foi possível carregar as respostas.';
      knowledgeList.replaceChildren(message);
    }
  }
  function returnToQuestions() {
    libraryView.hidden = true;
    questionView.hidden = false;
    document.querySelector('.teach-actions').hidden = false;
    editingFact = null;
    showQuestion();
  }
  async function openTeach() {
    if (!teachModal.open) teachModal.showModal();
    teachMessage.textContent = 'Carregando perguntas e respostas…';
    teachMessage.classList.remove('is-error');
    try {
      await loadKnowledge();
      const answered = new Set(knowledgeFacts.map(fact => fact.question));
      remainingQuestions = questionBank.filter(question => !answered.has(question));
      questionIndex = 0;
      editingFact = null;
      libraryView.hidden = true;
      questionView.hidden = false;
      document.querySelector('.teach-actions').hidden = false;
      showQuestion();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível carregar as perguntas.';
      teachMessage.classList.add('is-error');
    }
  }
  function showQuestion() {
    editingFact = null;
    transcript = '';
    hasNewTranscript = false;
    renderTranscript();
    setMicState('idle');
    const done = questionIndex >= remainingQuestions.length;
    document.getElementById('teach-progress').textContent = done ? 'FILA CONCLUÍDA' : 'PERGUNTA ' + (questionIndex + 1) + ' DE ' + remainingQuestions.length;
    document.getElementById('teach-question').textContent = done ? 'Todas as perguntas pendentes foram respondidas.' : remainingQuestions[questionIndex];
    teachMessage.textContent = done ? 'As respostas aguardam revisão na lista.' : '';
    teachMessage.classList.remove('is-error');
    recordButton.hidden = done;
    saveButton.hidden = true;
    document.getElementById('teach-see-answers').hidden = !done;
  }
  function editFact(fact) {
    editingFact = fact;
    transcript = fact.fact_text;
    hasNewTranscript = false;
    libraryView.hidden = true;
    questionView.hidden = false;
    document.querySelector('.teach-actions').hidden = false;
    renderTranscript();
    setMicState('idle');
    document.getElementById('teach-progress').textContent = 'ATUALIZAR RESPOSTA';
    document.getElementById('teach-question').textContent = fact.question;
    teachMessage.textContent = 'A resposta atual está carregada. Toque no microfone para gravar uma substituição.';
    teachMessage.classList.remove('is-error');
    recordButton.hidden = false;
    saveButton.hidden = true;
    document.getElementById('teach-see-answers').hidden = true;
  }
  function renderTranscript() {
    transcriptView.textContent = transcript;
    transcriptView.hidden = !transcript;
  }
  function micMarkup(state) {
    if (state === 'recording') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>';
    if (state === 'transcribing') return '<span class="mic-spinner" aria-hidden="true"></span>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg>';
  }
  function setMicState(state) {
    recordButton.dataset.state = state;
    recordButton.classList.toggle('is-recording', state === 'recording');
    recordButton.classList.toggle('is-transcribing', state === 'transcribing');
    recordButton.disabled = state === 'transcribing';
    recordButton.setAttribute('aria-label', state === 'recording' ? 'Enviar gravação' : state === 'transcribing' ? 'Transcrevendo resposta' : 'Gravar resposta');
    recordButton.title = recordButton.getAttribute('aria-label');
    recordButton.replaceChildren();
    recordButton.insertAdjacentHTML('beforeend', micMarkup(state));
  }
  function setTeachBusy(value) {
    recordButton.disabled = value;
    saveButton.disabled = value;
  }
  function stopTracks() {
    if (audioStream) audioStream.getTracks().forEach(track => track.stop());
    audioStream = null;
  }
  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      teachMessage.textContent = 'Não consegui acessar o microfone neste navegador.';
      teachMessage.classList.add('is-error');
      return;
    }
    try {
      teachMessage.textContent = '';
      teachMessage.classList.remove('is-error');
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferred = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(type => MediaRecorder.isTypeSupported(type));
      recorder = preferred ? new MediaRecorder(audioStream, { mimeType: preferred }) : new MediaRecorder(audioStream);
      chunks = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        clearTimeout(recordingTimer);
        stopTracks();
        transcribeRecording();
      };
      recorder.start();
      setMicState('recording');
      recordingTimer = setTimeout(() => {
        if (recorder?.state === 'recording') {
          teachMessage.textContent = 'Gravação encerrada após 60 segundos.';
          recorder.stop();
          setMicState('transcribing');
        }
      }, 60000);
    } catch (_error) {
      stopTracks();
      setMicState('idle');
      teachMessage.textContent = 'Não consegui acessar o microfone. Confira a permissão do navegador.';
      teachMessage.classList.add('is-error');
    }
  }
  async function transcribeRecording() {
    const blob = new Blob(chunks, { type: chunks[0]?.type || recorder?.mimeType || 'audio/webm' });
    if (!blob.size) {
      setMicState('idle');
      teachMessage.textContent = 'A gravação ficou vazia. Tente novamente.';
      teachMessage.classList.add('is-error');
      return;
    }
    if (blob.size > 6 * 1024 * 1024) {
      setMicState('idle');
      teachMessage.textContent = 'A gravação passou de 6 MB. Fale uma resposta mais curta.';
      teachMessage.classList.add('is-error');
      return;
    }
    setMicState('transcribing');
    teachMessage.textContent = '';
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(Error('Falha ao ler a gravação.'));
        reader.readAsDataURL(blob);
      });
      const response = await request('/knowledge/transcribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: dataUrl.split(',')[1] || '', audioMime: (blob.type || 'audio/webm').split(';')[0] })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui transcrever.');
      transcript = String(data.transcript || '').trim();
      hasNewTranscript = Boolean(transcript);
      renderTranscript();
      saveButton.hidden = !hasNewTranscript;
      teachMessage.textContent = hasNewTranscript ? '' : 'Não consegui identificar a resposta. Grave novamente.';
      setMicState('idle');
    } catch (error) {
      setMicState('idle');
      teachMessage.textContent = error.message || 'A transcrição falhou. Grave novamente.';
      teachMessage.classList.add('is-error');
    }
  }
  function openReplaceConfirm() {
    const dialog = document.getElementById('replace-confirm');
    if (!dialog.open) dialog.showModal();
  }
  recordButton.addEventListener('click', () => {
    if (recorder?.state === 'recording') {
      clearTimeout(recordingTimer);
      setMicState('transcribing');
      recorder.stop();
      return;
    }
    if (transcript) openReplaceConfirm();
    else startRecording();
  });
  document.getElementById('replace-cancel').addEventListener('click', () => document.getElementById('replace-confirm').close());
  document.getElementById('replace-confirm-button').addEventListener('click', () => {
    document.getElementById('replace-confirm').close();
    transcript = '';
    hasNewTranscript = false;
    renderTranscript();
    saveButton.hidden = true;
    startRecording();
  });
  saveButton.addEventListener('click', saveAnswer);
  async function saveAnswer() {
    if (!hasNewTranscript || transcript.trim().length < 2) return;
    setTeachBusy(true);
    teachMessage.textContent = 'Preparando a resposta…';
    teachMessage.classList.remove('is-error');
    try {
      const endpoint = editingFact ? '/knowledge/' + encodeURIComponent(editingFact.id) + '/rewrite' : '/knowledge';
      const question = editingFact?.question || remainingQuestions[questionIndex];
      const response = await request(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer: transcript })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui aprovar essa resposta.');
      hasNewTranscript = false;
      if (editingFact) {
        editingFact = null;
        await loadKnowledge();
        await openKnowledge();
      } else {
        remainingQuestions.splice(questionIndex, 1);
        questionIndex = Math.min(questionIndex, remainingQuestions.length);
        showQuestion();
        teachMessage.textContent = 'Resposta aprovada e enviada para revisão da Luna.';
      }
    } catch (error) {
      teachMessage.textContent = error.message || 'Não consegui aprovar essa resposta.';
      teachMessage.classList.add('is-error');
    } finally {
      setTeachBusy(false);
    }
  }

  async function loadKnowledge() {
    const response = await request('/knowledge');
    const data = await response.json().catch(() => null);
    if (response.status === 401) {
      token = '';
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
      throw Error('Sua sessão expirou. Entre novamente.');
    }
    if (!response.ok) throw Error(data?.error || 'Não foi possível carregar as respostas.');
    knowledgeFacts = data.facts || [];
    return knowledgeFacts;
  }
  function renderKnowledge() {
    knowledgeList.replaceChildren();
    if (!knowledgeFacts.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Ainda não há respostas registradas. Volte às perguntas para começar.';
      knowledgeList.append(empty);
      return;
    }
    knowledgeFacts.forEach(fact => {
      const card = document.createElement('article');
      card.className = 'knowledge-item';
      const answer = document.createElement('button');
      answer.type = 'button';
      answer.className = 'knowledge-answer';
      const question = document.createElement('strong');
      question.textContent = fact.question;
      const text = document.createElement('span');
      text.textContent = fact.fact_text;
      const status = document.createElement('small');
      status.className = 'knowledge-status' + (fact.status === 'published' ? ' is-published' : fact.status === 'rejected' ? ' is-rejected' : '');
      status.textContent = fact.status === 'published' ? 'Publicado no chat público · toque para gravar novamente' : fact.status === 'rejected' ? 'Descartado · toque para gravar novamente' : 'Aguardando revisão · toque para gravar novamente';
      answer.append(question, text, status);
      answer.addEventListener('click', () => editFact(fact));
      const actions = document.createElement('div');
      actions.className = 'knowledge-actions';
      if (fact.status === 'pending') {
        actions.append(makeKnowledgeButton('Descartar', 'button-red', () => updateFact(fact.id, 'rejected')));
        actions.append(makeKnowledgeButton('Publicar para a Luna', 'button-green', () => updateFact(fact.id, 'published')));
      } else if (fact.status === 'published') {
        actions.append(makeKnowledgeButton('Retirar do chat', 'button-red', () => updateFact(fact.id, 'rejected')));
      } else {
        actions.append(makeKnowledgeButton('Voltar para revisão', 'button-light', () => updateFact(fact.id, 'pending')));
      }
      card.append(answer, actions);
      knowledgeList.append(card);
    });
  }
  function makeKnowledgeButton(label, style, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button ' + style;
    button.textContent = label;
    button.addEventListener('click', handler);
    return button;
  }
  async function updateFact(id, status) {
    try {
      const response = await request('/knowledge/' + encodeURIComponent(id), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível atualizar a resposta.');
      await loadKnowledge();
      renderKnowledge();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível atualizar a resposta.';
      teachMessage.classList.add('is-error');
    }
  }
  async function openKnowledge() {
    teachMessage.classList.remove('is-error');
    teachMessage.textContent = '';
    libraryView.hidden = false;
    questionView.hidden = true;
    document.querySelector('.teach-actions').hidden = true;
    try {
      await loadKnowledge();
      renderKnowledge();
    } catch (error) {
      const message = document.createElement('p');
      message.className = 'empty';
      message.textContent = error.message || 'Não foi possível carregar as respostas.';
      knowledgeList.replaceChildren(message);
    }
  }
  function returnToQuestions() {
    libraryView.hidden = true;
    questionView.hidden = false;
    document.querySelector('.teach-actions').hidden = false;
    editingFact = null;
    showQuestion();
  }
  async function openTeach() {
    if (!teachModal.open) teachModal.showModal();
    teachMessage.textContent = 'Carregando perguntas e respostas…';
    teachMessage.classList.remove('is-error');
    try {
      await loadKnowledge();
      const answered = new Set(knowledgeFacts.map(fact => fact.question));
      remainingQuestions = questionBank.filter(question => !answered.has(question));
      questionIndex = 0;
      editingFact = null;
      libraryView.hidden = true;
      questionView.hidden = false;
      document.querySelector('.teach-actions').hidden = false;
      showQuestion();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível carregar as perguntas.';
      teachMessage.classList.add('is-error');
    }
  }
  document.getElementById('knowledge-open').addEventListener('click', openKnowledge);
  document.getElementById('knowledge-back').addEventListener('click', returnToQuestions);
  document.getElementById('teach-see-answers').addEventListener('click', openKnowledge);
  document.getElementById('teach-open').addEventListener('click', openTeach);
  document.getElementById('teach-close').addEventListener('click', () => {
    if (recorder?.state === 'recording') {
      clearTimeout(recordingTimer);
      recorder.stop();
    }
    stopTracks();
    teachModal.close();
  });
  teachModal.addEventListener('close', stopTracks);

  if (token) {
    request('/session').then(response => {
      if (response.ok) showDashboard();
      else {
        token = '';
        sessionStorage.removeItem(TOKEN_KEY);
        showLogin();
      }
    }).catch(showLogin);
  } else showLogin();
})();
