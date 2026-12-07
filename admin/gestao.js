(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/admin';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';
  const token = sessionStorage.getItem(TOKEN_KEY) || '';
  const content = document.getElementById('content');
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');
  const toastNode = document.getElementById('toast');
  const icons = {
    home: '<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
    layers: '<path d="m12 2 10 6-10 6L2 8zm-10 11 10 6 10-6M2 18l10 6 10-6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    money: '<circle cx="12" cy="12" r="10"/><path d="M12 6v12m3-10H10a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9"/>',
    check: '<path d="m5 12 4 4L19 6"/>', shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/>',
    file: '<path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 0v6h5M8 13h7M8 17h7"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    chart: '<path d="M3 3v18h18M7 16v-4m5 4V8m5 8V5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3-1-1 3 2 2v4l-2 2 1 3 3-1 3 1 1 3h4l1-3 3-1 3 1 1-3-2-2v-4l2-2-1-3-3 1-3-1-1-3z"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', chevron: '<path d="m9 18 6-6-6-6"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.file}</svg>`;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const pages = [
    ['dashboard', 'Dashboard', 'home', true], ['alunas', 'Alunas', 'users', true], ['turmas', 'Turmas e Horários', 'layers', true],
    ['matriculas', 'Matrículas', 'calendar', false], ['financeiro', 'Financeiro', 'money', false], ['frequencia', 'Frequência', 'check', false],
    ['autorizacoes', 'Autorizações', 'shield', false], ['documentos', 'Documentos', 'file', false], ['notificacoes', 'Notificações', 'bell', false],
    ['relatorios', 'Relatórios', 'chart', false], ['configuracoes', 'Configurações', 'settings', false]
  ];
  let current = 'dashboard';
  let students = [];
  let classes = [];
  let query = '';
  let toastTimer = 0;

  async function request(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      window.location.replace('/admin/');
      throw new Error('Sua sessão expirou. Entre novamente.');
    }
    if (!response.ok) throw new Error(data.error || 'Não foi possível concluir agora.');
    return data;
  }

  function toast(message) {
    toastNode.textContent = message;
    toastNode.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastNode.classList.remove('show'), 3000);
  }

  function closeDrawer() {
    drawer.classList.remove('show');
    overlay.classList.remove('show');
    document.body.style.overflow = '';
  }

  function showDrawer(markup) {
    drawer.innerHTML = markup;
    drawer.classList.add('show');
    overlay.classList.add('show');
    document.body.style.overflow = 'hidden';
    drawer.querySelector('[data-action="close"]')?.focus();
  }

  function sectionHead(title, description, action = '') {
    return `<div class="section-head"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>${action}</div>`;
  }

  function statCard(label, value, iconName, faded = false) {
    return `<article class="card kpi${faded ? ' future-card' : ''}"><span class="kpi-top">${icon(iconName)}<b>${escapeHtml(value)}</b></span><span class="kpi-label">${escapeHtml(label)}</span></article>`;
  }

  function sourceTag(student) {
    if (student.sourceLeadId && student.sourcePagePath === '/mirror') return '<span class="student-source mirror">Espelho</span>';
    return `<span class="student-source">${student.sourceLeadId ? 'Plano TOP' : 'Cadastro admin'}</span>`;
  }

  function studentRows(list) {
    if (!list.length) return '<div class="empty-state"><strong>Nenhuma aluna cadastrada ainda.</strong>Quando houver um cadastro completo no Plano TOP ou uma nova aluna criada aqui, ela aparecerá nesta lista.</div>';
    return `<div class="tablewrap"><table class="data-table"><thead><tr><th>Aluna</th><th>Idade · modalidade</th><th class="hide-mobile">Responsável</th><th>Turma</th><th>Origem</th></tr></thead><tbody>${list.map(student => `<tr><td><button class="student-cell" type="button" data-student="${escapeHtml(student.id)}"><span class="avatar"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="14" r="8"/><path d="M6 35c0-8 6-13 14-13s14 5 14 13Z"/></svg></span><span><b>${escapeHtml(student.studentName)}</b><span class="tiny">${escapeHtml(student.status || 'Cadastro')}</span></span></button></td><td>${escapeHtml(student.age)} anos · ${escapeHtml(student.modality)}</td><td class="hide-mobile">${escapeHtml(student.responsibleName)}</td><td>${escapeHtml(student.className || 'Sem turma')}</td><td>${sourceTag(student)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function classCards(list) {
    if (!list.length) return '<div class="empty-state"><strong>Nenhuma turma cadastrada.</strong>Crie a primeira turma para começar a organizar as aulas.</div>';
    return `<div class="subgrid">${list.map(group => `<section class="card class-card"><div class="kpi-icon" style="margin-bottom:12px">${icon('layers')}</div><h3>${escapeHtml(group.name)}</h3><p>${escapeHtml(group.modality)} · ${escapeHtml(group.ageRange)}</p><p>${escapeHtml(group.teacher)} · ${escapeHtml(group.days)} às ${escapeHtml(group.time)}</p><div class="progress"><span style="width:${Math.min(100, Number(group.enrolled) / Math.max(1, Number(group.capacity)) * 100)}%"></span></div><div class="row"><b>${escapeHtml(group.enrolled)}/${escapeHtml(group.capacity)} alunas</b> · <span class="tiny">${escapeHtml(group.available)} vagas</span></div><div style="display:flex;gap:8px;margin-top:15px"><button class="secondary" type="button" data-class="${escapeHtml(group.id)}">Ver turma</button></div></section>`).join('')}</div>`;
  }

  function unavailableCard(title, message) {
    return `<section class="card future-card"><h3 class="card-title">${icon('file')}${escapeHtml(title)}</h3><p class="future-label">${escapeHtml(message)}</p></section>`;
  }

  function renderNav() {
    const navItem = ([id, label, iconName, enabled]) => `<button type="button" data-page="${id}" class="${current === id ? 'active' : ''}" ${current === id ? 'aria-current="page"' : ''} ${enabled ? '' : 'disabled aria-disabled="true" title="Ainda não conectado ao fluxo de dados"'}>${icon(iconName)}<span>${escapeHtml(label)}</span></button>`;
    document.getElementById('nav').innerHTML = `<div class="nav-label">Gestão do studio</div><nav class="nav">${pages.slice(0, 3).map(navItem).join('')}</nav><div class="nav-label">Em preparação</div><nav class="nav">${pages.slice(3).map(navItem).join('')}</nav>`;
    document.getElementById('mobileNav').innerHTML = `<button type="button" data-page="dashboard" class="${current === 'dashboard' ? 'active' : ''}">${icon('home')}Resumo</button><button type="button" data-page="alunas" class="${current === 'alunas' ? 'active' : ''}">${icon('users')}Alunas</button><button type="button" data-page="turmas" class="${current === 'turmas' ? 'active' : ''}">${icon('layers')}Turmas</button><a href="/admin/" class="mobile-admin-link">${icon('chevron')}Visitantes</a>`;
  }

  function dashboard() {
    const leadCount = students.filter(student => student.sourceLeadId).length;
    const latest = students.slice(0, 5);
    const activeClasses = classes.slice(0, 4);
    return `<div class="kpis">${statCard('Alunas no cadastro', students.length, 'users')}${statCard('Turmas criadas', classes.length, 'layers')}${statCard('Cadastros pelo Plano TOP', leadCount, 'calendar')}${statCard('Documentos e dados complementares', 'Depois', 'file', true)}</div>
      <div class="dashgrid"><div class="dashleft"><section class="card">${sectionHead('Alunas recentes', 'Cadastros completos do Plano TOP e novos perfis.', '<button class="link" type="button" data-page="alunas">Ver todas</button>')}${studentRows(latest)}</section>
      <section class="card">${sectionHead('Turmas e horários', 'Turmas cadastradas no Arabesque.', `<button class="primary" type="button" data-action="newclass">${icon('plus')} Nova turma</button>`)}${classCards(activeClasses)}</section></div>
      <div class="dashright">${unavailableCard('Documentação e dados pessoais', 'Foto, nascimento, CPF, RG, endereço, cidade, escola e turno ainda não existem no fluxo atual.')}${unavailableCard('Financeiro e pagamentos', 'Ainda sem dados conectados ao cadastro de alunas.')}${unavailableCard('Frequência e autorizações', 'Ainda sem registros no sistema atual.')}</div></div>`;
  }

  function studentsPage() {
    const list = students.filter(student => !query || [student.studentName, student.responsibleName, student.phone, student.className, student.modality].join(' ').toLowerCase().includes(query.toLowerCase()));
    const action = `<button class="primary" type="button" data-action="newstudent">${icon('plus')} Nova aluna</button>`;
    return sectionHead('Cadastro de alunas', `${students.length} cadastros disponíveis. Os dados atuais já bastam para criar o perfil; o restante pode ser completado depois.`, action)
      + `<section class="card"><div class="toolbar"><input class="field" id="studentSearch" placeholder="Buscar aluna, responsável ou turma" value="${escapeHtml(query)}"></div><div id="studentTable">${studentRows(list)}</div></section>`
      + `<div class="subgrid" style="margin-top:14px">${unavailableCard('Dados para completar depois', 'Foto · Data de nascimento · CPF · RG · Endereço completo · Cidade · Escola · Turno escolar')}</div>`;
  }

  function classesPage() {
    return sectionHead('Turmas e horários', `${classes.length} turmas criadas. Não há turmas padrão; somente as que o studio cadastrar aparecem aqui.`, `<button class="primary" type="button" data-action="newclass">${icon('plus')} Nova turma</button>`)
      + classCards(classes);
  }

  function go(page) {
    if (!['dashboard', 'alunas', 'turmas'].includes(page)) return;
    current = page;
    renderNav();
    const labels = { dashboard: ['Administração do Arabesque', 'Cadastros e turmas do Studio'], alunas: ['Cadastro de alunas', 'Dados recebidos pelo formulário do Plano TOP e novos cadastros'], turmas: ['Turmas e horários', 'Crie as turmas reais do Studio'] };
    document.getElementById('pageTitle').textContent = labels[page][0];
    document.getElementById('pageSubtitle').textContent = labels[page][1];
    content.innerHTML = page === 'dashboard' ? dashboard() : page === 'alunas' ? studentsPage() : classesPage();
    document.getElementById('globalSearchBox').hidden = page === 'turmas';
    window.scrollTo(0, 0);
  }

  function details(rows) {
    return `<div class="detail-list">${rows.map(([label, value]) => `<div><small>${escapeHtml(label)}</small><b>${escapeHtml(value || 'Não informado')}</b></div>`).join('')}</div>`;
  }

  function openStudent(id) {
    const student = students.find(item => item.id === id);
    if (!student) return;
    showDrawer(`<div class="drawer-head"><div><h2>${escapeHtml(student.studentName)}</h2><span class="tiny">${escapeHtml(student.age)} anos · ${escapeHtml(student.modality)}</span></div><button class="icon-btn" type="button" data-action="close" aria-label="Fechar">${icon('close')}</button></div>
      ${details([['Responsável', student.responsibleName], ['Telefone / WhatsApp', student.phone], ['Turma', student.className || 'Sem turma'], ['Origem', student.sourceLeadId ? (student.sourcePagePath === '/mirror' ? 'Espelho de testes' : 'Formulário Plano TOP') : 'Cadastro pelo admin'], ['Situação do cadastro', student.status || 'Cadastro manual']])}
      <section class="detail-future"><h3>Informações para preencher depois</h3><p>Foto da aluna</p><p>Data de nascimento (idade calculada automaticamente)</p><p>CPF e RG</p><p>Endereço completo e cidade</p><p>Escola e turno escolar</p><p>Documentação e autorizações</p></section>`);
  }

  function openClass(id) {
    const group = classes.find(item => item.id === id);
    if (!group) return;
    const members = students.filter(student => student.classId === group.id);
    showDrawer(`<div class="drawer-head"><div><h2>${escapeHtml(group.name)}</h2><span class="tiny">${escapeHtml(group.modality)} · ${escapeHtml(group.ageRange)}</span></div><button class="icon-btn" type="button" data-action="close" aria-label="Fechar">${icon('close')}</button></div>
      ${details([['Professora', group.teacher], ['Dias', group.days], ['Horário', group.time], ['Limite de vagas', group.capacity], ['Alunas vinculadas', group.enrolled], ['Vagas disponíveis', group.available]])}
      <h3>Alunas da turma</h3>${members.length ? members.map(student => `<button type="button" class="mini-row" data-student="${escapeHtml(student.id)}"><span class="mini-name">${escapeHtml(student.studentName)}</span><span class="push tiny">${escapeHtml(student.age)} anos</span></button>`).join('') : '<p class="empty">Nenhuma aluna vinculada ainda.</p>'}`);
  }

  function classSelect(selected = '') {
    return `<option value="">Sem turma por enquanto</option>${classes.map(group => `<option value="${escapeHtml(group.id)}" ${group.id === selected ? 'selected' : ''}>${escapeHtml(group.name)} · ${escapeHtml(group.available)} vagas</option>`).join('')}`;
  }

  function studentForm() {
    showDrawer(`<div class="drawer-head"><div><h2>Nova aluna</h2><span class="tiny">Informações que já temos no fluxo de cadastro</span></div><button class="icon-btn" type="button" data-action="close" aria-label="Fechar">${icon('close')}</button></div>
      <p class="field-hint">Nome, idade, modalidade e contato já bastam para criar o perfil. Os outros dados podem ser adicionados depois.</p>
      <form id="studentForm" class="formgrid">
        <label class="wide">Nome completo<input name="studentName" class="field" maxlength="120" required></label>
        <label>Idade<input name="age" type="number" class="field" min="1" max="99" required></label>
        <label>Modalidade<select name="modality" class="field" required><option value="">Selecione</option><option>Ballet</option><option>Jazz</option><option>Ballet e Jazz</option></select></label>
        <label class="wide">Nome do responsável<input name="responsibleName" class="field" maxlength="120" required></label>
        <label class="wide">Telefone / WhatsApp<input name="phone" class="field" inputmode="tel" autocomplete="tel" placeholder="DDD + número" minlength="10" maxlength="15" required></label>
        <label class="wide">Turma (opcional)<select name="classId" class="field">${classSelect()}</select></label>
        <section class="future-fields wide" aria-label="Dados que poderão ser preenchidos depois"><strong>Complementar depois</strong><span>Foto da aluna</span><span>Data de nascimento</span><span>CPF e RG</span><span>Endereço completo e cidade</span><span>Escola e turno escolar</span><span>Documentos e autorizações</span></section>
        <button class="primary wide" type="submit">Salvar cadastro</button>
      </form>`);
  }

  function classForm() {
    showDrawer(`<div class="drawer-head"><div><h2>Nova turma</h2><span class="tiny">Cadastre somente turmas reais do Studio</span></div><button class="icon-btn" type="button" data-action="close" aria-label="Fechar">${icon('close')}</button></div>
      <form id="classForm" class="formgrid">
        <label class="wide">Nome da turma<input class="field" name="name" maxlength="100" required></label>
        <label>Faixa etária<input class="field" name="ageRange" maxlength="80" placeholder="Ex.: 6 a 8 anos" required></label>
        <label>Modalidade<select class="field" name="modality" required><option value="">Selecione</option><option>Ballet</option><option>Jazz</option><option>Ballet e Jazz</option></select></label>
        <label class="wide">Professora<input class="field" name="teacher" maxlength="120" required></label>
        <label>Dias<input class="field" name="days" maxlength="100" placeholder="Seg / Qua" required></label>
        <label>Horário<input class="field" type="time" name="time" required></label>
        <label class="wide">Limite de vagas<input class="field" type="number" min="1" max="100" name="capacity" required></label>
        <button class="primary wide" type="submit">Salvar turma</button>
      </form>`);
  }

  function toggleMenu(on) {
    document.getElementById('sidebar').classList.toggle('open', on);
    document.getElementById('navBackdrop').classList.toggle('show', on);
  }

  async function loadData() {
    const data = await request('/general-management');
    students = Array.isArray(data.students) ? data.students : [];
    classes = Array.isArray(data.classes) ? data.classes : [];
    go(current);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.page) { query = ''; go(data.page); toggleMenu(false); }
    else if (data.action === 'newstudent') studentForm();
    else if (data.action === 'newclass') classForm();
    else if (data.action === 'close') closeDrawer();
    else if (data.action === 'menu') toggleMenu(true);
    else if (data.student) openStudent(data.student);
    else if (data.class) openClass(data.class);
  });

  document.addEventListener('input', event => {
    if (event.target.id !== 'studentSearch') return;
    query = event.target.value;
    const list = students.filter(student => !query || [student.studentName, student.responsibleName, student.phone, student.className, student.modality].join(' ').toLowerCase().includes(query.toLowerCase()));
    document.getElementById('studentTable').innerHTML = studentRows(list);
  });

  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!['studentForm', 'classForm'].includes(form.id)) return;
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const formData = Object.fromEntries(new FormData(form));
      const path = form.id === 'studentForm' ? '/general-management/students' : '/general-management/classes';
      if (form.id === 'studentForm') formData.phone = String(formData.phone || '').replace(/\D/g, '');
      const result = await request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      closeDrawer();
      await loadData();
      go(form.id === 'studentForm' ? 'alunas' : 'turmas');
      toast(form.id === 'studentForm' ? 'Aluna cadastrada.' : 'Turma criada.');
    } catch (error) {
      toast(error.message || 'Não foi possível salvar.');
      submitButton.disabled = false;
    }
  });

  document.getElementById('menuToggle').innerHTML = icon('menu');
  document.getElementById('menuToggle').addEventListener('click', () => toggleMenu(true));
  document.getElementById('navBackdrop').addEventListener('click', () => toggleMenu(false));
  document.getElementById('searchIcon').innerHTML = icon('search');
  document.getElementById('globalSearch').addEventListener('input', event => {
    query = event.target.value;
    if (current === 'alunas') go('alunas');
    const field = document.getElementById('studentSearch');
    if (field) { field.value = query; field.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  document.getElementById('globalSearch').addEventListener('keydown', event => {
    if (event.key === 'Enter') { go('alunas'); const field = document.getElementById('studentSearch'); field?.focus(); }
  });
  overlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeDrawer(); toggleMenu(false); } });

  async function boot() {
    if (!token) { window.location.replace('/admin/'); return; }
    try {
      await request('/session');
      renderNav();
      await loadData();
    } catch (error) {
      if (error.message && !/expirou/i.test(error.message)) {
        content.innerHTML = `<section class="card"><h2>Não foi possível carregar a administração.</h2><p>${escapeHtml(error.message)}</p><button class="secondary" type="button" id="general-retry">Tentar novamente</button></section>`;
        document.getElementById('general-retry')?.addEventListener('click', boot);
      }
    }
  }
  boot();
})();
