(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/admin';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';
  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const dashboardError = document.getElementById('dashboard-error');
  const visitorList = document.getElementById('visitor-list');
  const completedUsers = document.getElementById('completed-users');
  const visitorsModal = document.getElementById('visitors-modal');
  const deleteModal = document.getElementById('delete-visitor-modal');
  const leadActionsModal = document.getElementById('lead-actions-modal');
  const leadDeleteModal = document.getElementById('lead-delete-modal');
  const profileModal = document.getElementById('profile-modal');
  const profileMenuPopover = document.getElementById('profile-menu-popover');
  const profileMenuBackdrop = document.getElementById('profile-menu-backdrop');
  const profileOpenButton = document.getElementById('profile-open');
  const teachModal = document.getElementById('teach-modal');
  const questionView = document.getElementById('teach-question-view');
  const libraryView = document.getElementById('teach-library-view');
  const knowledgeList = document.getElementById('knowledge-list');
  const transcriptView = document.getElementById('teach-transcript');
  const teachMessage = document.getElementById('teach-message');
  const recordingIndicator = document.getElementById('teach-recording-indicator');
  const recordButton = document.getElementById('teach-record');
  const previousTeachButton = document.getElementById('teach-previous');
  const nextTeachButton = document.getElementById('teach-next');
  const saveButton = document.getElementById('teach-save');
  const questionBank = window.arabesqueTeachingQuestions || [];
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  const legacyAdminRequested = new URLSearchParams(window.location.search).get('view') === 'visitors';
  let refreshTimer = 0;
  let busy = false;
  let knowledgeFacts = [];
  let pendingKnowledgeSaves = 0;
  const pendingTeachQuestions = new Set();
  let remainingQuestions = [];
  let questionIndex = 0;
  const teachDrafts = new Map();
  let metricsExpanded = false;
  let editingFact = null;
  let transcript = '';
  let hasNewTranscript = false;
  let recorder = null;
  let audioStream = null;
  let chunks = [];
  let recordingTimer = 0;
  let deleteVisitId = '';
  let selectedCompletedLead = null;
  let profile = null;
  let profileViewStack = [];
  let selectedPasswordAdmin = null;
  let passwordVerificationToken = '';
  let perfumeFeedbackTimer = 0;
  let visitorTimeToggleTimer = 0;
  let showVisitEntryTime = false;
  let visitorTimeNodes = [];

  function request(path, options = {}) {
    return fetch(API + path, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) }
    });
  }
  function showLogin() {
    document.documentElement.classList.remove('checking-admin-session');
    loginView.hidden = false;
    dashboardView.hidden = true;
    clearInterval(refreshTimer);
  }
  function showDashboard(profileData) {
    document.documentElement.classList.remove('checking-admin-session');
    if (profileData) profile = profileData;
    updateProfileIdentity();
    loginView.hidden = true;
    dashboardView.hidden = false;
    loadDashboard();
    clearInterval(refreshTimer);
    refreshTimer = setInterval(loadDashboard, 30000);
  }
  function updateProfileIdentity() {
    const name = profile?.displayName || profile?.username || 'Administrador';
    document.getElementById('profile-menu-name').textContent = name;
    document.querySelector('#profile-modal .profile-modal-header .eyebrow').textContent = profile?.role === 'kelly' ? 'ÁREA DA KELLY' : 'ADMINISTRAÇÃO';
    document.getElementById('profile-password-open').hidden = profile?.role !== 'kelly';
    document.getElementById('profile-create-open').hidden = profile?.role !== 'kelly';
    const avatar = document.getElementById('profile-avatar-image');
    const hasOwnPhoto = Boolean(profile?.avatarDataUrl);
    avatar.src = profile?.avatarDataUrl || (profile?.role === 'kelly' ? '/assets/kellyinha.png' : '/admin/admin-avatar.svg');
    avatar.alt = hasOwnPhoto || profile?.role === 'kelly' ? `Foto de perfil de ${name}` : `Avatar de ${name}`;
    document.getElementById('profile-photo-label').textContent = hasOwnPhoto || profile?.role === 'kelly' ? 'Editar foto' : 'Adicionar foto';
  }
  function animatePerfumeQuestion() {
    const question = document.querySelector('#profile-perfume-view .profile-identity-prompt p');
    if (!question) return;
    const identity = document.querySelector('#profile-perfume-view .profile-identity-prompt label');
    if (identity) {
      const copy = document.createElement('span');
      copy.className = 'perfume-identity-copy';
      copy.textContent = identity.textContent || '';
      identity.replaceChildren(copy);
    }
    const text = question.textContent || '';
    question.replaceChildren(...Array.from(text, (character, index) => {
      const letter = document.createElement('span');
      letter.className = 'perfume-question-letter';
      letter.style.setProperty('--letter-index', index);
      letter.textContent = character;
      return letter;
    }));
  }
  function showProfileView(id, title, push = true) {
    const activeView = document.querySelector('.profile-view:not([hidden])')?.id;
    if (push && activeView) profileViewStack.push(activeView);
    document.querySelectorAll('.profile-view').forEach(view => { view.hidden = view.id !== id; });
    document.getElementById('profile-modal-title').textContent = title;
    document.getElementById('profile-back').hidden = profileViewStack.length === 0;
    if (id === 'profile-perfume-view') animatePerfumeQuestion();
    if (!profileModal.open) profileModal.showModal();
  }
  function positionProfileMenu() {
    const anchor = profileOpenButton.getBoundingClientRect();
    const width = profileMenuPopover.offsetWidth || 272;
    const height = profileMenuPopover.offsetHeight || 220;
    const left = Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12));
    let top = anchor.bottom + 10;
    if (top + height > window.innerHeight - 12) top = Math.max(12, anchor.top - height - 10);
    profileMenuPopover.style.left = left + 'px';
    profileMenuPopover.style.top = top + 'px';
  }
  function openProfileMenu() {
    profileViewStack = [];
    updateProfileIdentity();
    if (profileMenuPopover.matches(':popover-open')) {
      closeProfileMenu();
      return;
    }
    profileMenuBackdrop.hidden = false;
    if (typeof profileMenuPopover.showPopover === 'function') {
      profileMenuPopover.hidden = false;
      profileMenuPopover.showPopover();
      positionProfileMenu();
      requestAnimationFrame(positionProfileMenu);
    } else {
      profileMenuPopover.hidden = false;
      positionProfileMenu();
    }
    profileOpenButton.setAttribute('aria-expanded', 'true');
  }
  function closeProfileMenu() {
    profileMenuBackdrop.hidden = true;
    if (typeof profileMenuPopover.hidePopover === 'function') {
      if (profileMenuPopover.matches(':popover-open')) profileMenuPopover.hidePopover();
    } else profileMenuPopover.hidden = true;
    profileOpenButton.setAttribute('aria-expanded', 'false');
  }
  function profileBack() {
    const previous = profileViewStack.pop();
    if (!previous) { profileModal.close(); return; }
    const titles = { 'profile-name-view': 'Nome de perfil', 'profile-admins-view': 'Mudar senha', 'profile-perfume-view': 'Mudar senha', 'profile-oath-view': 'Confirmação', 'profile-password-view': 'Nova senha', 'profile-create-view': 'Criar administrador' };
    showProfileView(previous, titles[previous] || 'Perfil', false);
  }
  async function readProfileResponse(response) {
    const data = await response.json().catch(() => null);
    if (response.status === 401) {
      token = '';
      profile = null;
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
    }
    if (!response.ok) throw Error(data?.error || 'Não foi possível concluir agora.');
    return data;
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
      window.location.replace('/admin/gestao.html');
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
      renderCompletedUsers(data.completedUsers || []);
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível carregar os dados.';
      dashboardError.hidden = false;
    } finally {
      busy = false;
    }
  }
  const metricsSpec = [
    ['unique_visitors', 'Visitas únicas', 'pink'],
    ['form_starts', 'Iniciaram', 'navy'],
    ['completed_forms', 'Concluídos', 'blue'],
    ['conversions', 'Convertidos', 'green'],
    ['active_seconds', 'Tempo de interação', 'gradient']
  ];
  function renderMetrics(metrics) {
    const host = document.getElementById('metrics');
    host.hidden = !metricsExpanded;
    host.replaceChildren(...metricsSpec.map(([key, label, tone]) => {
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
      card.append(head);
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
    document.getElementById('metrics').hidden = !metricsExpanded;
  });
  function formatTime(value) {
    let seconds = Math.max(0, Number(value) || 0);
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return hours ? hours + 'h ' + minutes + 'min' : minutes + 'min ' + rest + 's';
  }
  function formatEntryTime(value) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return 'Entrada indisponível';
    return 'Entrada ' + new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date);
  }
  function renderVisitors(rows) {
    clearInterval(visitorTimeToggleTimer);
    visitorTimeNodes = [];
    showVisitEntryTime = false;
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
    visitorTimeToggleTimer = setInterval(() => {
      showVisitEntryTime = !showVisitEntryTime;
      visitorTimeNodes.forEach(({ value, row }) => {
        value.classList.add('is-changing');
        window.setTimeout(() => {
          if (!value.isConnected) return;
          value.textContent = showVisitEntryTime ? formatEntryTime(row.started_at) : formatTime(row.active_seconds);
          value.classList.remove('is-changing');
        }, 220);
      });
    }, 2000);
  }
  function makeVisitorRow(row) {
    const article = document.createElement('article');
    article.className = 'visitor-row' + (row.page_path === '/mirror' ? ' visitor-row--mirror' : '');
    const person = document.createElement('div');
    person.className = 'person';
    const avatar = makeJourneyAvatar(row);
    const copy = document.createElement('div');
    copy.className = 'person-copy';
    const name = document.createElement('strong');
    name.textContent = row.responsible_name || 'Visitante ' + row.visit_number;
    const activeTime = document.createElement('small');
    activeTime.className = 'person-active-time';
    activeTime.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    const activeValue = document.createElement('span');
    activeValue.className = 'person-active-value';
    activeValue.textContent = formatTime(row.active_seconds);
    visitorTimeNodes.push({ value: activeValue, row });
    activeTime.append(activeValue);
    copy.append(name, activeTime);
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

    const progress = document.createElement('div');
    progress.className = 'form-progress';
    const progressValue = row.form_completed ? 8 : Math.max(0, Math.min(8, Number(row.form_step) || 0));
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', 'Progresso do formulário');
    progress.setAttribute('aria-valuemin', '0');
    progress.setAttribute('aria-valuemax', '8');
    progress.setAttribute('aria-valuenow', String(progressValue));
    const progressFill = document.createElement('span');
    progressFill.className = 'form-progress-fill';
    progressFill.style.width = (progressValue / 8 * 100) + '%';
    progress.append(progressFill);

    article.append(person, progress);
    return article;
  }
  function makeJourneyAvatar(row) {
    const avatarTone = row.converted ? 'avatar--green' : row.form_completed ? 'avatar--completed' : row.form_started ? 'avatar--started' : '';
    const avatar = document.createElement('div');
    avatar.className = 'avatar ' + avatarTone;
    avatar.setAttribute('aria-label', 'Avatar do visitante');
    avatar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></svg>';
    return avatar;
  }
  function renderCompletedUsers(rows) {
    completedUsers.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'completed-users-empty';
      empty.textContent = 'Ainda não há formulários concluídos.';
      completedUsers.append(empty);
      return;
    }
    rows.forEach(row => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'completed-user-row' + (row.page_path === '/mirror' ? ' completed-user-row--mirror' : '');
      button.setAttribute('aria-label', `${row.responsible_name || 'Responsável'}, ${row.student_name || 'Aluna'}. Toque para abrir opções; segure para excluir.`);
      const avatar = makeJourneyAvatar(row);
      const copy = document.createElement('span');
      copy.className = 'completed-user-copy';
      const responsible = document.createElement('strong');
      responsible.textContent = row.responsible_name || 'Responsável';
      const student = document.createElement('small');
      student.textContent = row.student_name || 'Aluna';
      copy.append(responsible, student);
      button.append(avatar, copy);
      let pressTimer = 0;
      let pressStart = null;
      let suppressNextCompletedClick = false;
      let suppressClickTimer = 0;
      const suppressCompletedClick = () => {
        suppressNextCompletedClick = true;
        clearTimeout(suppressClickTimer);
        suppressClickTimer = window.setTimeout(() => { suppressNextCompletedClick = false; }, 1000);
      };
      button.addEventListener('contextmenu', event => {
        event.preventDefault();
        if (pressTimer) {
          clearTimeout(pressTimer);
          pressTimer = 0;
          suppressCompletedClick();
        }
        openLeadDelete(row);
      });
      button.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        pressStart = { x: event.clientX, y: event.clientY };
        pressTimer = window.setTimeout(() => {
          pressTimer = 0;
          suppressCompletedClick();
          openLeadDelete(row);
        }, 500);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => button.addEventListener(type, () => {
        if (pressTimer) clearTimeout(pressTimer);
        pressTimer = 0;
        pressStart = null;
      }, { passive: true }));
      button.addEventListener('pointermove', event => {
        if (!pressTimer || !pressStart) return;
        if (Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 12) {
          clearTimeout(pressTimer);
          pressTimer = 0;
          pressStart = null;
        }
      }, { passive: true });
      button.addEventListener('click', event => {
        if (suppressNextCompletedClick) {
          suppressNextCompletedClick = false;
          clearTimeout(suppressClickTimer);
          event.preventDefault();
          return;
        }
        openLeadActions(row);
      });
      completedUsers.append(button);
    });
  }
  function openLeadActions(row) {
    selectedCompletedLead = row;
    document.getElementById('lead-modal-avatar').replaceChildren(makeJourneyAvatar(row));
    document.getElementById('lead-modal-responsible').textContent = row.responsible_name || 'Responsável';
    document.getElementById('lead-modal-student').textContent = row.student_name || 'Aluna';
    const whatsappButton = document.getElementById('lead-whatsapp-contact');
    const phoneDigits = String(row.contact_phone || '').replace(/\D/g, '');
    const whatsappNumber = phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`;
    if (/^55\d{10,11}$/.test(whatsappNumber)) {
      whatsappButton.href = `https://wa.me/${whatsappNumber}`;
      whatsappButton.hidden = false;
    } else {
      whatsappButton.removeAttribute('href');
      whatsappButton.hidden = true;
    }
    document.getElementById('lead-confirm-enrollment').hidden = Boolean(row.converted);
    document.getElementById('lead-undo-enrollment').hidden = !row.converted;
    document.getElementById('lead-info-panel').hidden = true;
    document.getElementById('lead-info-open').textContent = 'Ver informações';
    document.getElementById('lead-info-open').setAttribute('aria-expanded', 'false');
    if (!leadActionsModal.open) leadActionsModal.showModal();
  }
  function formatLeadDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime())
      ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
      : 'Não informado';
  }
  function showLeadInformation(row) {
    const panel = document.getElementById('lead-info-panel');
    panel.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = 'Dados do formulário';
    panel.append(heading);
    const grid = document.createElement('div');
    grid.className = 'lead-info-grid';
    const entryType = row.entry_type === 'primeira_vez' ? 'Primeira vez' : 'Rematrícula';
    const fields = [
      ['Responsável', row.responsible_name],
      ['Aluna', row.student_name],
      ['Idade', row.student_age ? `${row.student_age} anos` : 'Não informado'],
      ['Modalidade', row.modality],
      ['Telefone / WhatsApp', row.contact_phone],
      ['Tipo de cadastro', entryType],
      ['Campanha', row.campaign || 'Plano TOP 2027'],
      ['Origem', row.page_path === '/mirror' ? 'Espelho de testes (/mirror)' : 'Página inicial'],
      ['Enviado em', formatLeadDate(row.created_at)],
      ['Autorização do responsável', row.consented_at ? `Confirmada · ${formatLeadDate(row.consented_at)}` : 'Confirmada']
    ];
    fields.forEach(([label, value]) => {
      const item = document.createElement('div');
      const name = document.createElement('small');
      name.textContent = label;
      const detail = document.createElement('strong');
      detail.textContent = value == null || String(value).trim() === '' ? 'Não informado' : String(value);
      item.append(name, detail);
      grid.append(item);
    });
    panel.append(grid);
  }
  document.getElementById('lead-info-open').addEventListener('click', event => {
    const panel = document.getElementById('lead-info-panel');
    const willOpen = panel.hidden;
    if (willOpen && selectedCompletedLead) showLeadInformation(selectedCompletedLead);
    panel.hidden = !willOpen;
    event.currentTarget.textContent = willOpen ? 'Ocultar informações' : 'Ver informações';
    event.currentTarget.setAttribute('aria-expanded', String(willOpen));
  });
  async function updateCompletedLead(converted, button) {
    if (!selectedCompletedLead?.lead_id) return;
    button.disabled = true;
    dashboardError.hidden = true;
    try {
      const response = await request('/leads/' + encodeURIComponent(selectedCompletedLead.lead_id), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ converted })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível atualizar a inscrição.');
      await loadDashboard();
      leadActionsModal.close();
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível atualizar a inscrição.';
      dashboardError.hidden = false;
    } finally {
      button.disabled = false;
    }
  }
  document.getElementById('lead-confirm-enrollment').addEventListener('click', event => updateCompletedLead(true, event.currentTarget));
  document.getElementById('lead-undo-enrollment').addEventListener('click', event => updateCompletedLead(false, event.currentTarget));
  document.getElementById('lead-delete-open').addEventListener('click', () => {
    if (!selectedCompletedLead) return;
    openLeadDelete(selectedCompletedLead);
  });
  function openLeadDelete(row) {
    selectedCompletedLead = row;
    document.getElementById('lead-delete-copy').textContent = `Os dados de ${selectedCompletedLead.student_name || 'esta aluna'} e do responsável serão removidos. Esta ação não pode ser desfeita.`;
    if (!leadDeleteModal.open) leadDeleteModal.showModal();
  }
  document.getElementById('lead-delete-cancel').addEventListener('click', () => leadDeleteModal.close());
  document.getElementById('lead-delete-confirm').addEventListener('click', async event => {
    if (!selectedCompletedLead?.lead_id) return;
    const button = event.currentTarget;
    button.disabled = true;
    dashboardError.hidden = true;
    try {
      const response = await request('/leads/' + encodeURIComponent(selectedCompletedLead.lead_id), { method: 'DELETE' });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não foi possível excluir a inscrição.');
      leadDeleteModal.close();
      leadActionsModal.close();
      selectedCompletedLead = null;
      await loadDashboard();
    } catch (error) {
      dashboardError.textContent = error.message || 'Não foi possível excluir a inscrição.';
      dashboardError.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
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
  profileOpenButton.addEventListener('click', openProfileMenu);
  document.getElementById('profile-photo-open').addEventListener('click', () => {
    closeProfileMenu();
    document.getElementById('profile-photo-input').click();
  });
  document.getElementById('profile-photo-input').addEventListener('change', async event => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      if (!file.type.startsWith('image/')) throw Error('Escolha um arquivo de imagem.');
      const bitmap = await createImageBitmap(file);
      const side = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext('2d');
      context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
      bitmap.close();
      const avatarDataUrl = canvas.toDataURL('image/webp', 0.82);
      if (avatarDataUrl.length > 180000) throw Error('Essa imagem ficou muito grande. Escolha outra foto.');
      const response = await request('/profile/avatar', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ avatarDataUrl }) });
      const data = await readProfileResponse(response);
      profile = data.profile;
      updateProfileIdentity();
    } catch (error) {
      window.alert(error.message || 'Não foi possível salvar essa foto.');
    } finally {
      event.currentTarget.value = '';
    }
  });
  profileMenuBackdrop.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    closeProfileMenu();
    profileOpenButton.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !profileMenuPopover.matches(':popover-open')) return;
    event.preventDefault();
    closeProfileMenu();
    profileOpenButton.focus();
  });
  profileMenuPopover.addEventListener('toggle', event => {
    const isOpen = event.newState === 'open';
    profileOpenButton.setAttribute('aria-expanded', String(isOpen));
    profileMenuBackdrop.hidden = !isOpen;
  });
  window.addEventListener('resize', () => { if (profileMenuPopover.matches(':popover-open')) positionProfileMenu(); });
  document.getElementById('profile-modal-close').addEventListener('click', () => profileModal.close());
  document.getElementById('profile-back').addEventListener('click', profileBack);
  document.querySelectorAll('[data-profile-view]').forEach(button => button.addEventListener('click', () => {
    closeProfileMenu();
    profileViewStack = [];
    const input = document.getElementById('profile-display-name');
    input.value = profile?.displayName || '';
    document.querySelector('#profile-name-form .profile-feedback').textContent = '';
    showProfileView(button.dataset.profileView, 'Nome de perfil', false);
  }));
  document.getElementById('profile-name-form').addEventListener('submit', async event => {
    event.preventDefault();
    const feedback = event.currentTarget.querySelector('.profile-feedback');
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const response = await request('/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName: document.getElementById('profile-display-name').value }) });
      const data = await readProfileResponse(response);
      profile = data.profile;
      updateProfileIdentity();
      feedback.textContent = 'Nome atualizado.';
    } catch (error) { feedback.textContent = error.message; }
    finally { button.disabled = false; }
  });
  document.getElementById('profile-password-open').addEventListener('click', async () => {
    closeProfileMenu();
    if (profile?.role !== 'kelly') return;
    profileViewStack = [];
    document.querySelectorAll('.profile-view').forEach(view => { view.hidden = true; });
    const button = document.getElementById('profile-password-open');
    button.disabled = true;
    try {
      const data = await readProfileResponse(await request('/admins'));
      const admins = data.admins || [];
      if (admins.length > 1) {
        const host = document.getElementById('profile-admin-list');
        host.replaceChildren();
        admins.forEach(admin => {
          const choice = document.createElement('button');
          choice.type = 'button';
          choice.className = 'profile-admin-choice';
          choice.innerHTML = `<span><strong></strong><small></small></span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
          choice.querySelector('strong').textContent = admin.displayName;
          choice.querySelector('small').textContent = admin.username;
          choice.addEventListener('click', () => beginPerfumeCheck(admin));
          host.append(choice);
        });
        showProfileView('profile-admins-view', 'Mudar senha');
      } else if (admins[0]) beginPerfumeCheck(admins[0]);
      else throw Error('Nenhum administrador ativo foi encontrado.');
    } catch (error) {
      dashboardError.textContent = error.message;
      dashboardError.hidden = false;
    } finally { button.disabled = false; }
  });
  function beginPerfumeCheck(admin) {
    profileModal.classList.remove('is-perfume-feedback');
    clearTimeout(perfumeFeedbackTimer);
    perfumeFeedbackTimer = 0;
    selectedPasswordAdmin = admin;
    passwordVerificationToken = '';
    document.getElementById('profile-perfume').value = '';
    document.getElementById('profile-truth-check').checked = false;
    document.getElementById('profile-truth-check').disabled = false;
    document.querySelector('.profile-truth-label').classList.remove('is-approved');
    const button = document.getElementById('verify-perfume');
    button.className = 'button profile-verify-button';
    button.textContent = 'Verificar perfume';
    button.disabled = false;
    document.getElementById('perfume-feedback').hidden = true;
    document.getElementById('perfume-request-error').hidden = true;
    showProfileView('profile-perfume-view', 'Mudar senha');
  }
  document.getElementById('profile-perfume-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!selectedPasswordAdmin) return;
    const button = document.getElementById('verify-perfume');
    const feedback = document.getElementById('perfume-feedback');
    const requestError = document.getElementById('perfume-request-error');
    clearTimeout(perfumeFeedbackTimer);
    feedback.hidden = true;
    requestError.hidden = true;
    button.disabled = true;
    button.className = 'button profile-verify-button is-verifying';
    button.innerHTML = '<span class="verify-spinner" aria-hidden="true"></span> Verificando perfume';
    try {
      const response = await request('/password/verify-perfume', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: selectedPasswordAdmin.id, perfume: document.getElementById('profile-perfume').value }) });
      const data = await readProfileResponse(response);
      if (!data.verified) {
        button.className = 'button profile-verify-button is-rejected';
        button.innerHTML = '<svg class="verify-result-icon" viewBox="0 0 24 24" aria-label="Reprovado"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></svg>';
        await new Promise(resolve => window.setTimeout(resolve, 1000));
        profileModal.classList.add('is-perfume-feedback');
        button.className = 'button profile-verify-button';
        button.textContent = 'Verificar perfume';
        feedback.hidden = false;
        perfumeFeedbackTimer = window.setTimeout(() => {
          feedback.hidden = true;
          profileModal.classList.remove('is-perfume-feedback');
          button.disabled = false;
          document.getElementById('profile-perfume').focus();
        }, 3000);
        return;
      }
      passwordVerificationToken = data.verificationToken;
      button.className = 'button profile-verify-button is-approved';
      button.innerHTML = '<svg class="verify-result-icon" viewBox="0 0 24 24" aria-label="Aprovado"><circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/></svg>';
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      document.getElementById('profile-new-password').value = '';
      document.getElementById('profile-confirm-password').value = '';
      document.querySelector('#profile-password-form .profile-feedback').textContent = '';
      document.getElementById('profile-truth-check').checked = false;
      document.getElementById('profile-truth-check').disabled = false;
      document.querySelector('.profile-truth-label').classList.remove('is-approved');
      showProfileView('profile-oath-view', 'Confirmação');
    } catch (error) {
      profileModal.classList.remove('is-perfume-feedback');
      requestError.textContent = error.message || 'A Ana não conseguiu verificar agora. Tente novamente.';
      requestError.hidden = false;
      button.className = 'button profile-verify-button';
      button.textContent = 'Verificar perfume';
      button.disabled = false;
    }
  });
  document.getElementById('profile-truth-check').addEventListener('change', async event => {
    const checkbox = event.currentTarget;
    if (!checkbox.checked || !passwordVerificationToken) return;
    const truthLabel = checkbox.closest('.profile-truth-label');
    checkbox.disabled = true;
    try {
      const response = await request('/password/confirm-truth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verificationToken: passwordVerificationToken, confirmed: true }) });
      const data = await readProfileResponse(response);
      passwordVerificationToken = data.verificationToken;
      truthLabel.classList.add('is-approved');
      await new Promise(resolve => window.setTimeout(resolve, 1000));
      showProfileView('profile-password-view', 'Nova senha');
    } catch (error) {
      checkbox.checked = false;
      truthLabel.classList.remove('is-approved');
    } finally { checkbox.disabled = false; }
  });
  document.getElementById('profile-password-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const password = document.getElementById('profile-new-password').value;
    const confirm = document.getElementById('profile-confirm-password').value;
    const feedback = form.querySelector('.profile-feedback');
    const button = form.querySelector('button[type="submit"]');
    if (password.length < 4 || confirm.length < 4) { feedback.textContent = 'Pelo menos 4 digitos'; return; }
    if (password !== confirm) { feedback.textContent = 'As senhas não conferem.'; return; }
    button.disabled = true;
    try {
      await readProfileResponse(await request('/password/change', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: selectedPasswordAdmin?.id, verificationToken: passwordVerificationToken, password }) }));
      passwordVerificationToken = '';
      feedback.textContent = 'Senha atualizada com sucesso.';
      form.reset();
      if (selectedPasswordAdmin?.role === 'kelly') checkPasswordReminder();
    } catch (error) { feedback.textContent = error.message; }
    finally { button.disabled = false; }
  });
  document.getElementById('profile-create-open').addEventListener('click', () => {
    closeProfileMenu();
    if (profile?.role !== 'kelly') return;
    profileViewStack = [];
    document.querySelectorAll('.profile-view').forEach(view => { view.hidden = true; });
    document.getElementById('profile-create-form').reset();
    document.querySelector('#profile-create-form .profile-feedback').textContent = '';
    showProfileView('profile-create-view', 'Criar administrador', false);
  });
  document.getElementById('profile-create-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const feedback = form.querySelector('.profile-feedback');
    const button = form.querySelector('button[type="submit"]');
    const password = document.getElementById('new-admin-password').value;
    if (password !== document.getElementById('new-admin-password-confirm').value) { feedback.textContent = 'As senhas não conferem.'; return; }
    button.disabled = true;
    try {
      const data = await readProfileResponse(await request('/admins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: document.getElementById('new-admin-username').value, displayName: document.getElementById('new-admin-name').value, password }) }));
      form.reset();
      feedback.textContent = 'Administrador ' + data.profile.displayName + ' criado com sucesso.';
    } catch (error) { feedback.textContent = error.message; }
    finally { button.disabled = false; }
  });
  document.getElementById('profile-logout').addEventListener('click', () => { closeProfileMenu(); logoutAdmin(); });
  async function logoutAdmin() {
    try { await request('/logout', { method: 'POST' }); } catch (_error) { }
    token = '';
    profile = null;
    sessionStorage.removeItem(TOKEN_KEY);
    if (profileModal.open) profileModal.close();
    showLogin();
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
      status.textContent = fact.status === 'published' ? 'Disponível no chat público' : fact.status === 'rejected' ? 'Descartado' : 'Disponível no chat público';
      answer.append(question, text, status);
      answer.addEventListener('click', () => editFact(fact));
      const actions = document.createElement('div');
      actions.className = 'knowledge-actions';
      actions.append(makeKnowledgeButton('Descartar', 'button-red', () => updateFact(fact.id, 'rejected')));
      actions.append(makeKnowledgeButton('Gravar novamente', 'button-light', () => editFact(fact)));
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
      remainingQuestions = questionBank.filter(question => !answered.has(question) && !pendingTeachQuestions.has(question));
      questionIndex = 0;
      editingFact = null;
      libraryView.hidden = true;
      questionView.hidden = false;
      showQuestion();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível carregar as perguntas.';
      teachMessage.classList.add('is-error');
    }
  }
  function showQuestion() {
    editingFact = null;
    const done = questionIndex >= remainingQuestions.length;
    const activeQuestion = done ? '' : remainingQuestions[questionIndex];
    transcript = activeQuestion ? (teachDrafts.get(activeQuestion) || '') : '';
    hasNewTranscript = transcript.trim().length >= 2;
    renderTranscript(!done);
    setMicState('idle');
    document.getElementById('teach-progress').textContent = done ? 'FILA CONCLUÍDA' : 'PERGUNTA ' + (questionIndex + 1) + ' DE ' + remainingQuestions.length;
    document.getElementById('teach-question').textContent = done ? 'Todas as perguntas pendentes foram respondidas.' : remainingQuestions[questionIndex];
    teachMessage.textContent = done
      ? (pendingKnowledgeSaves ? 'A Ana está preparando ' + pendingKnowledgeSaves + (pendingKnowledgeSaves === 1 ? ' resposta no servidor.' : ' respostas no servidor.') : 'As respostas aguardam revisão na lista.')
      : '';
    teachMessage.classList.remove('is-error');
    recordButton.hidden = done;
    saveButton.hidden = !hasNewTranscript;
    document.getElementById('teach-see-answers').hidden = !done;
    updateTeachNavigationControls();
  }
  function updateTeachNavigationControls() {
    const editing = Boolean(editingFact);
    const busyTranscribing = recordButton.dataset.state !== 'idle';
    previousTeachButton.hidden = editing;
    nextTeachButton.hidden = editing;
    previousTeachButton.disabled = editing || questionView.hidden || questionIndex <= 0 || busyTranscribing;
    nextTeachButton.disabled = editing || questionView.hidden || questionIndex >= remainingQuestions.length - 1 || busyTranscribing;
  }
  function navigateTeachQuestion(direction) {
    if (!teachModal.open || questionView.hidden || editingFact || recordButton.dataset.state !== 'idle') return false;
    const currentQuestion = remainingQuestions[questionIndex];
    if (currentQuestion && transcript.trim()) teachDrafts.set(currentQuestion, transcript);
    else if (currentQuestion) teachDrafts.delete(currentQuestion);
    const nextIndex = questionIndex + direction;
    if (nextIndex < 0 || nextIndex >= remainingQuestions.length) return false;
    questionIndex = nextIndex;
    showQuestion();
    return true;
  }
  previousTeachButton.addEventListener('click', () => navigateTeachQuestion(-1));
  nextTeachButton.addEventListener('click', () => navigateTeachQuestion(1));
  let teachSwipeStart = null;
  questionView.addEventListener('touchstart', event => {
    if (!teachModal.open || questionView.hidden || editingFact || event.touches.length !== 1 || event.target.closest('textarea,input,select,[contenteditable="true"]')) {
      teachSwipeStart = null;
      return;
    }
    teachSwipeStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  questionView.addEventListener('touchend', event => {
    if (!teachSwipeStart || !event.changedTouches.length) return;
    const start = teachSwipeStart;
    teachSwipeStart = null;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    navigateTeachQuestion(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (!teachModal.open || questionView.hidden || editingFact || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!direction) return;
    const editingField = event.target.closest('textarea,input,select,[contenteditable="true"]');
    if (editingField && editingField !== transcriptView) return;
    if (editingField === transcriptView) {
      const atEdge = direction > 0
        ? transcriptView.selectionStart === transcriptView.value.length && transcriptView.selectionEnd === transcriptView.value.length
        : transcriptView.selectionStart === 0 && transcriptView.selectionEnd === 0;
      if (!atEdge) return;
    }
    if (navigateTeachQuestion(direction)) event.preventDefault();
  });
  function editFact(fact) {
    editingFact = fact;
    transcript = fact.fact_text;
    hasNewTranscript = false;
    libraryView.hidden = true;
    questionView.hidden = false;
    renderTranscript(true);
    setMicState('idle');
    document.getElementById('teach-progress').textContent = 'ATUALIZAR RESPOSTA';
    document.getElementById('teach-question').textContent = fact.question;
    teachMessage.textContent = 'Edite a resposta ou use o microfone para gravar uma substituição.';
    teachMessage.classList.remove('is-error');
    recordButton.hidden = false;
    saveButton.hidden = true;
    document.getElementById('teach-see-answers').hidden = true;
  }
  function renderTranscript(visible = questionIndex < remainingQuestions.length || Boolean(editingFact)) {
    transcriptView.value = transcript;
    transcriptView.hidden = !visible;
    transcriptView.disabled = !visible;
    document.getElementById('teach-answer-label').hidden = !visible;
  }
  transcriptView.addEventListener('input', () => {
    transcript = transcriptView.value;
    hasNewTranscript = transcript.trim().length >= 2;
    saveButton.hidden = !hasNewTranscript;
    teachMessage.textContent = '';
    teachMessage.classList.remove('is-error');
  });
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
    transcriptView.disabled = state === 'recording' || state === 'transcribing';
    recordingIndicator.hidden = state !== 'recording';
    recordButton.setAttribute('aria-label', state === 'recording' ? 'Enviar gravação' : state === 'transcribing' ? 'Transcrevendo resposta' : 'Gravar resposta');
    recordButton.title = recordButton.getAttribute('aria-label');
    recordButton.replaceChildren();
    recordButton.insertAdjacentHTML('beforeend', micMarkup(state));
    updateTeachNavigationControls();
  }
  function setTeachBusy(value) {
    recordButton.disabled = value;
    saveButton.disabled = value;
    transcriptView.disabled = value;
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
    const answer = transcript.trim();
    const isEditing = Boolean(editingFact);
    const endpoint = isEditing ? '/knowledge/' + encodeURIComponent(editingFact.id) + '/rewrite' : '/knowledge';
    const question = editingFact?.question || remainingQuestions[questionIndex];
    const payload = JSON.stringify({ question, answer });
    hasNewTranscript = false;
    teachMessage.classList.remove('is-error');

    if (!isEditing) {
      pendingKnowledgeSaves++;
      pendingTeachQuestions.add(question);
      teachDrafts.delete(question);
      remainingQuestions.splice(questionIndex, 1);
      questionIndex = Math.min(questionIndex, remainingQuestions.length);
      showQuestion();
      teachMessage.textContent = 'Resposta enviada para processamento. Pode seguir para a próxima pergunta.';
      setTeachBusy(false);
      void persistAnswerInBackground(endpoint, payload, question, answer);
      return;
    }

    setTeachBusy(true);
    teachMessage.textContent = 'Atualizando resposta…';
    try {
      const response = await request(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: payload
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui aprovar essa resposta.');
      editingFact = null;
      await loadKnowledge();
      await openKnowledge();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não consegui aprovar essa resposta.';
      teachMessage.classList.add('is-error');
    } finally {
      setTeachBusy(false);
    }
  }

  async function persistAnswerInBackground(endpoint, payload, question, answer) {
    try {
      const response = await request(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui salvar essa resposta.');
      pendingTeachQuestions.delete(question);
      if (!libraryView.hidden && teachModal.open) {
        await loadKnowledge();
        renderKnowledge();
      }
    } catch (error) {
      pendingTeachQuestions.delete(question);
      teachDrafts.set(question, answer);
      const insertionIndex = Math.min(questionIndex, remainingQuestions.length);
      const visibleQuestion = questionView.hidden || editingFact ? '' : document.getElementById('teach-question').textContent;
      const visibleDraft = transcript.trim();
      remainingQuestions.splice(insertionIndex, 0, question);
      if (editingFact) {
        // Keep an open answer edit in place while the background save is restored.
      } else if (visibleQuestion && remainingQuestions.includes(visibleQuestion)) {
        if (visibleDraft) teachDrafts.set(visibleQuestion, visibleDraft);
        questionIndex = remainingQuestions.indexOf(visibleQuestion);
        document.getElementById('teach-progress').textContent = 'PERGUNTA ' + (questionIndex + 1) + ' DE ' + remainingQuestions.length;
      } else if (!questionView.hidden) {
        showQuestion();
      }
      teachMessage.textContent = (error.message || 'Não consegui salvar essa resposta.') + ' Ela voltou para a fila.';
      teachMessage.classList.add('is-error');
    } finally {
      pendingKnowledgeSaves = Math.max(0, pendingKnowledgeSaves - 1);
      if (questionIndex >= remainingQuestions.length && !editingFact && !questionView.hidden && teachModal.open) {
        teachMessage.textContent = pendingKnowledgeSaves
          ? 'A Ana está preparando ' + pendingKnowledgeSaves + (pendingKnowledgeSaves === 1 ? ' resposta no servidor.' : ' respostas no servidor.')
          : 'As respostas estão prontas para revisão na lista.';
      }
      if (!libraryView.hidden) renderKnowledge();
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
      empty.textContent = pendingKnowledgeSaves
        ? 'A Ana está preparando ' + pendingKnowledgeSaves + (pendingKnowledgeSaves === 1 ? ' resposta no servidor…' : ' respostas no servidor…')
        : 'Ainda não há respostas registradas. Volte às perguntas para começar.';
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
      status.textContent = fact.status === 'published' ? 'Disponível no chat público' : fact.status === 'rejected' ? 'Descartado' : 'Disponível no chat público';
      answer.append(question, text, status);
      answer.addEventListener('click', () => editFact(fact));
      const actions = document.createElement('div');
      actions.className = 'knowledge-actions';
      actions.append(makeKnowledgeButton('Descartar', 'button-red', () => updateFact(fact.id, 'rejected')));
      actions.append(makeKnowledgeButton('Gravar novamente', 'button-light', () => editFact(fact)));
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
      remainingQuestions = questionBank.filter(question => !answered.has(question) && !pendingTeachQuestions.has(question));
      questionIndex = 0;
      editingFact = null;
      libraryView.hidden = true;
      questionView.hidden = false;
      showQuestion();
    } catch (error) {
      teachMessage.textContent = error.message || 'Não foi possível carregar as perguntas.';
      teachMessage.classList.add('is-error');
    }
  }
  document.getElementById('knowledge-open').addEventListener('click', openKnowledge);
  document.getElementById('knowledge-back').addEventListener('click', returnToQuestions);
  document.getElementById('teach-see-answers').addEventListener('click', openKnowledge);
  document.getElementById('teach-open').addEventListener('click', () => { closeProfileMenu(); openTeach(); });
  document.getElementById('teach-close').addEventListener('click', () => {
    if (recorder?.state === 'recording') {
      clearTimeout(recordingTimer);
      recorder.stop();
    }
    stopTracks();
    teachModal.close();
  });
  teachModal.addEventListener('close', stopTracks);

  document.getElementById('general-admin-toggle').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const destination = event.currentTarget.href;
    document.documentElement.classList.add('is-switching-admin-view');
    window.setTimeout(() => window.location.assign(destination), 110);
  });

  if (token) {
    request('/session').then(response => {
      if (response.ok) return response.json().then(data => {
        if (!legacyAdminRequested) {
          window.location.replace('/admin/gestao.html');
          return;
        }
        showDashboard(data.profile);
      });
      else {
        token = '';
        profile = null;
        sessionStorage.removeItem(TOKEN_KEY);
        showLogin();
      }
    }).catch(showLogin);
  } else showLogin();
})();
