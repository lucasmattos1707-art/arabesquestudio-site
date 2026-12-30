(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/admin';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';
  const token = sessionStorage.getItem(TOKEN_KEY) || '';
  const content = document.getElementById('content');
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');
  const toastNode = document.getElementById('toast');
  const cryptoHoldProgress = document.createElement('div');
  cryptoHoldProgress.className = 'crypto-hold-progress';
  cryptoHoldProgress.setAttribute('aria-hidden', 'true');
  cryptoHoldProgress.innerHTML = `<div class="crypto-hold-indicator"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="crypto-hold-track" cx="32" cy="32" r="27"></circle><circle class="crypto-hold-ring" cx="32" cy="32" r="27"></circle></svg><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/></svg></div><span>Segure para abrir a ficha protegida</span>`;
  document.body.append(cryptoHoldProgress);
  let cryptoHoldTimer=0, cryptoHoldFrame=0, cryptoHoldStartedAt=0, cryptoHoldRow=null;
  let cryptoHoldStartX=0, cryptoHoldStartY=0, suppressStudentClickUntil=0;
  let activeRegistrationStudent=null;
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
    user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>',
    layers:'<path d="m12 2 10 6-10 6L2 8zm-10 11 10 6 10-6M2 18l10 6 10-6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    money:'<circle cx="12" cy="12" r="10"/><path d="M12 6v12m3-10H10a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9"/>',
    check:'<path d="m5 12 4 4L19 6"/>', shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/>',
    file:'<path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 0v6h5M8 13h7M8 17h7"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    chart:'<path d="M3 3v18h18M7 16v-4m5 4V8m5 8V5"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3-1-1 3 2 2v4l-2 2 1 3 3-1 3 1 1 3h4l1-3 3-1 3 1 1-3-2-2v-4l2-2-1-3-3 1-3-1-1-3z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', chevron:'<path d="m9 18 6-6-6-6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    trash:'<path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6"/>',
    trend:'<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
    gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8c-9 0-7-8-2-5 1 1 2 5 2 5Zm0 0c9 0 7-8 2-5-1 1-2 5-2 5Z"/>',
    alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    camera:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>'
  };
  const pages = [
    ['dashboard','Dashboard','home'],['alunas','Alunas','users'],['turmas','Turmas e Horários','layers'],
    ['lojinha','Lojinha','gift'],['matriculas','Matrículas','calendar'],['financeiro','Financeiro','money'],['frequencia','Frequência','check'],['aulas','Aulas','calendar'],
    ['autorizacoes','Autorizações','shield'],['documentos','Documentos','file'],['notificacoes','Notificações','bell'],
    ['relatorios','Relatórios','chart'],['configuracoes','Configurações','settings']
  ];
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.file}</svg>`;
  const solidPhotoIcon = '<svg class="photo-camera-solid" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 16.5a5.25 5.25 0 1 1 0-10.5 5.25 5.25 0 0 1 0 10.5ZM18 11a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/></svg>';
  const KPI_SOLID = {
    users:'<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.4 0-8 2.6-8 6v2h16v-2c0-3.4-3.6-6-8-6ZM17 4a3.5 3.5 0 0 1 0 7 6 6 0 0 0 0-7Zm1 9c3 .5 5 2.7 5 5.5V21h-4v-2c0-2.4-1-4.4-2.7-6H18Z"/>',
    user:'<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-5.5 0-9 3-9 6.5V22h18v-1.5C21 17 17.5 14 12 14Z"/>',
    clock:'<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-1.2 5a1.2 1.2 0 0 1 2.4 0v5.4l3.5 2.2a1.2 1.2 0 1 1-1.3 2l-4-2.5a1.2 1.2 0 0 1-.6-1V6Z"/>',
    money:'<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm1 4v1.1c1.8.2 3.2 1.2 3.6 2.8l-2.2.6c-.3-.9-1.1-1.4-2.4-1.4-1.1 0-1.8.5-1.8 1.2 0 .8 1 1.1 2.5 1.5 2.1.5 4.1 1.3 4.1 3.7 0 2-1.5 3.3-3.8 3.5V19h-2v-1.1c-2.1-.3-3.6-1.4-4-3.2l2.3-.6c.3 1.1 1.3 1.7 2.8 1.7 1.3 0 2.1-.5 2.1-1.3 0-.9-1-1.2-2.6-1.6-2.1-.5-4-1.2-4-3.6 0-1.9 1.4-3.1 3.4-3.3V5h2Z"/>'
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ACTIVE_STUDENT_STATUSES = ['Confirmado','Convertido'];
  const money = value => Number(value || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const dateBR = value => value ? String(value).slice(0,10).split('-').reverse().join('/') : 'Não informado';
  const getClass = id => classes.find(group => String(group.id) === String(id));
  const ageFromBirth = value => {
    if (!value) return '';
    const birth = new Date(`${value}T12:00:00`), now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) years--;
    return years >= 0 ? years : '';
  };
  const pill = value => `<span class="pill ${['Confirmado','Convertido','Ativa','Em dia'].includes(value) ? 'ok' : 'wait'}">${esc(value || 'Cadastro')}</span>`;
  const cardTitle = (ic,label,extra='') => `<h3 class="card-title">${icon(ic)}${esc(label)}${extra}</h3>`;
  const fictitiousTitle = (ic,label,extra='') => `<h3 class="card-title">${icon(ic)}${esc(label)}<sup class="fictional-mark" title="Dados fictícios" aria-label="Dados fictícios">*</sup>${extra}</h3>`;
  const pageHead = (title,description,action='') => `<div class="section-head"><div><h2>${esc(title)}</h2><p>${esc(description)}</p></div>${action}</div>`;
  const buttonLink = (label,page) => `<button class="link" type="button" data-page="${page}">${esc(label)} ›</button>`;
  const closeButton = () => `<button class="icon-btn" type="button" data-action="close" aria-label="Fechar">${icon('close')}</button>`;
  let students = [];
  let overdueOrders = [], overdueToday = '';
  let classes = [];
  let current = 'dashboard';
  let query = '';
  let studentFilter = 'active';
  let classFilter = 'all';
  let attendanceClass = '';
  let attendance = {};
  let toastTimer = 0;
  let photoUrls = [];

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
    toastTimer = setTimeout(() => toastNode.classList.remove('show'), 3200);
  }

  function closeDrawer() {
    drawer.classList.remove('show'); overlay.classList.remove('show'); document.body.style.overflow = '';
    drawer.classList.remove('registration-full-modal'); activeRegistrationStudent=null;
    photoUrls.forEach(url => URL.revokeObjectURL(url)); photoUrls = [];
  }

  function showDrawer(markup) {
    closeDrawer();
    drawer.innerHTML = markup; drawer.classList.add('show'); overlay.classList.add('show'); document.body.style.overflow = 'hidden';
    drawer.querySelector('[data-action="close"]')?.focus();
    loadPhotoImages(drawer);
  }

  async function loadPhotoImages(root) {
    root.querySelectorAll('[data-photo-student]').forEach(async node => {
      try {
        const response = await fetch(`${API}/general-management/students/${encodeURIComponent(node.dataset.photoStudent)}/photo`, {headers:{Authorization:`Bearer ${token}`}});
        if (!response.ok) return;
        const url = URL.createObjectURL(await response.blob()); photoUrls.push(url);
        if (node.tagName === 'IMG') node.src = url;
        else { node.innerHTML = `<img src="${url}" alt="">${node.dataset.photoApproved==='true'?'<span class="photo-approved" aria-label="Foto aprovada" title="Foto aprovada"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.2 8.2 3.1 3.1 6.5-6.6"/></svg></span>':''}`; node.classList.add('has-photo'); }
      } catch {}
    });
  }

  function sourceLabel(student) {
    if (student.sourceLeadId && student.sourcePagePath === '/mirror') return '<span class="student-source mirror">Espelho</span>';
    return `<span class="student-source">${student.sourceLeadId ? 'Plano TOP' : 'Cadastro admin'}</span>`;
  }

  function defaultStudentPortrait(student) {
    if (!student?.id) return '';
    const ordered=[...students].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const index=ordered.findIndex(item=>String(item.id)===String(student.id));
    return index<0?'':`/admin/student-portraits-v2/${String(index%50+1).padStart(2,'0')}.webp`;
  }

  function avatar(student, large = false) {
    const size = large ? ' avatar-large' : '';
    const photo = student?.hasPhoto ? ` data-photo-student="${esc(student.id)}" data-photo-approved="true"` : '';
    const approved = student?.hasPhoto ? '<span class="photo-approved" aria-label="Foto aprovada" title="Foto aprovada"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.2 8.2 3.1 3.1 6.5-6.6"/></svg></span>' : '';
    const placeholder=defaultStudentPortrait(student);
    const inside = student?.hasPhoto ? '' : placeholder ? `<img src="${esc(placeholder)}" alt="">` : `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="14" r="8"/><path d="M6 35c0-8 6-13 14-13s14 5 14 13Z"/></svg>`;
    return `<span class="avatar${size}"${photo}>${inside}${approved}</span>`;
  }

  function studentMini(student, note='') {
    return `<button type="button" class="mini-row" data-student="${esc(student.id)}">${avatar(student)}<span class="student-mini-copy"><span class="mini-name">${esc(student.studentName)}</span><span class="mini-sub">${esc(note || student.responsibleName || 'Cadastro incompleto')}</span></span><span class="push tiny">${esc(getClass(student.classId)?.name || 'Sem turma')}</span></button>`;
  }

  function overdueParts(studentId){return overdueOrders.filter(o=>String(o.studentId)===String(studentId)).flatMap(o=>o.installments.filter(p=>p.status==='pending'&&p.dueDate&&p.dueDate<overdueToday).map(p=>({order:o,part:p})));}
  function overdueBadge(student){const count=overdueParts(student.id).length;return count?`<button class="student-overdue-badge" type="button" data-overdue-student="${esc(student.id)}" aria-label="${count} pagamentos atrasados de ${esc(student.studentName)}">${count}</button>`:'';}
  async function refreshOverdue(){const result=await request('/shop/overdue');overdueOrders=result.orders||[];overdueToday=result.today||'';const table=document.getElementById('studentTable');if(table&&current==='alunas'){table.innerHTML=studentRows(filteredStudents());loadPhotoImages(table);}}
  function showOverdue(studentId){const student=students.find(s=>String(s.id)===String(studentId)),parts=overdueParts(studentId);showDrawer(`<div class="drawer-head"><div><h2>Pagamentos atrasados</h2><span class="tiny">${esc(student?.studentName||'Aluna')}</span></div>${closeButton()}</div>${parts.length?parts.map(({order,part})=>`<section class="student-payment-card"><strong>${order.paymentType==='agendado'?'Pagamento agendado':`${part.number}ª parcela`} · ${money(part.amountCents/100)}</strong><p>Venceu em ${dateBR(part.dueDate)}</p><p>${esc(order.items.map(i=>`${i.quantity}× ${i.name}${i.sizeName?` (Tamanho ${i.sizeName})`:""}${i.color?` · ${i.color}`:""}`).join(', '))}</p><button class="secondary" type="button" data-receive-order="${esc(order.id)}" data-part="${part.number}" data-overdue-owner="${esc(studentId)}">Marcar como recebido</button></section>`).join(''):'<p class="notice">Nenhum pagamento atrasado.</p>'}`);}
  function studentRows(list) {
    if (!list.length) return '<tr><td class="empty">Nenhuma aluna encontrada.</td></tr>';
    return list.map(student => `<tr data-student-row data-student="${esc(student.id)}"><td><div class="student-name-only"><span class="student-avatar-open" data-student-open data-student="${esc(student.id)}" role="button" tabindex="0" aria-label="Abrir ficha de ${esc(student.studentName)}">${avatar(student)}</span><span class="student-name-label" data-student-open data-student="${esc(student.id)}" role="button" tabindex="0" aria-label="Abrir ficha de ${esc(student.studentName)}">${esc(student.studentName)}</span>${overdueBadge(student)}<button class="student-view-button" type="button" data-student="${esc(student.id)}" aria-label="Ver ficha de ${esc(student.studentName)}" title="Ver ficha">${icon('eye')}</button></div></td></tr>`).join('');
  }

  function stopCryptoHold() {
    clearTimeout(cryptoHoldTimer); cryptoHoldTimer=0;
    cancelAnimationFrame(cryptoHoldFrame); cryptoHoldFrame=0;
    document.body.classList.remove('crypto-hold-active');
    cryptoHoldProgress.style.setProperty('--crypto-hold-progress', '0');
    cryptoHoldRow=null;
  }
  function animateCryptoHold() {
    if(!cryptoHoldRow)return;
    const progress=Math.min(1,(performance.now()-cryptoHoldStartedAt)/2000);
    cryptoHoldProgress.style.setProperty('--crypto-hold-progress', String(progress));
    const ring=cryptoHoldProgress.querySelector('.crypto-hold-ring');
    if(ring)ring.style.strokeDashoffset=String(169.65*(1-progress));
    if(progress<1) cryptoHoldFrame=requestAnimationFrame(animateCryptoHold);
  }
  document.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||event.target.closest?.('[data-overdue-student]'))return;
    const row=event.target.closest?.('[data-student-row]'); if(!row)return;
    stopCryptoHold(); cryptoHoldRow=row;
    cryptoHoldStartX=event.clientX; cryptoHoldStartY=event.clientY; cryptoHoldStartedAt=performance.now();
    cryptoHoldProgress.classList.add('is-visible'); document.body.classList.add('crypto-hold-active');
    cryptoHoldFrame=requestAnimationFrame(animateCryptoHold);
    cryptoHoldTimer=setTimeout(()=>{
      if(!cryptoHoldRow)return;
      const studentId=cryptoHoldRow.dataset.student;
      suppressStudentClickUntil=Date.now()+900;
      stopCryptoHold(); cryptoHoldProgress.classList.remove('is-visible');
      openRegistrationDetails(studentId);
    },2000);
  },{passive:true});
  document.addEventListener('pointermove',event=>{
    if(!cryptoHoldRow)return;
    if(Math.hypot(event.clientX-cryptoHoldStartX,event.clientY-cryptoHoldStartY)>14){
      stopCryptoHold(); cryptoHoldProgress.classList.remove('is-visible');
    }
  },{passive:true});
  document.addEventListener('pointerup',()=>{
    if(!cryptoHoldRow)return;
    stopCryptoHold(); cryptoHoldProgress.classList.remove('is-visible');
  },{passive:true});
  document.addEventListener('pointercancel',()=>{
    stopCryptoHold(); cryptoHoldProgress.classList.remove('is-visible');
  },{passive:true});

  function studentTable(list = filteredStudents()) {
    return `<div class="tablewrap"><table class="data-table student-name-table"><thead><tr><th>Aluna</th></tr></thead><tbody id="studentTable">${studentRows(list)}</tbody></table></div>`;
  }

  function getClassOptions(selected = '') {
    return `<option value="">Sem turma por enquanto</option>${classes.map(group => `<option value="${esc(group.id)}" ${String(group.id) === String(selected) ? 'selected' : ''}>${esc(group.name)} · ${esc(group.available)} vagas</option>`).join('')}`;
  }

  function filteredStudents() {
    const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    return students.filter(student => {
      const text = norm([student.studentName,student.responsibleName,student.phone,getClass(student.classId)?.name,student.modality].join(' '));
      return (!query || text.includes(norm(query)))
        && (studentFilter === 'active' ? ACTIVE_STUDENT_STATUSES.includes(student.status) : studentFilter === 'all' || student.status === studentFilter)
        && (classFilter === 'all' || String(student.classId) === String(classFilter));
    });
  }

  function classCards(list = classes) {
    if (!list.length) return '<section class="card empty-card"><div class="kpi-icon">'+icon('layers')+'</div><h3>Nenhuma turma cadastrada</h3><p>Use “Nova turma” para criar a primeira turma do Studio.</p></section>';
    return `<div class="subgrid">${list.map(group => `<section class="card class-card"><div class="class-card-head"><span class="kpi-icon"><svg class="kpi-solid" viewBox="0 0 24 24" aria-hidden="true">${KPI_SOLID.users}</svg></span><div><small>Turma</small><h3>${esc(group.name)}</h3></div></div><p>${esc(group.ageRange)} · ${esc(group.modality)}</p><p>${esc(group.teacher)} · ${esc(group.days)} às ${esc(group.time)}</p><div class="progress"><span style="width:${Math.min(100,Number(group.enrolled)/Math.max(1,Number(group.capacity))*100)}%"></span></div><div class="row"><b>${esc(group.enrolled)}/${esc(group.capacity)} matriculadas</b> · <span class="tiny">${esc(group.available)} vagas</span></div><div class="class-actions"><button class="secondary" type="button" data-class="${esc(group.id)}">Ver turma</button><button class="link" type="button" data-attendance="${esc(group.id)}">Chamada ›</button></div></section>`).join('')}</div>`;
  }

  function statCard(ic,value,label,page,fictitious=false) {
    return `<button type="button" class="card kpi" data-page="${page}"><span class="kpi-top"><svg class="kpi-solid" viewBox="0 0 24 24" aria-hidden="true">${KPI_SOLID[ic] || KPI_SOLID.user}</svg><b>${esc(value)}</b></span><span class="kpi-label">${esc(label)}${fictitious?'<sup class="fictional-mark" title="Dado fictício" aria-label="Dado fictício">*</sup>':''}</span></button>`;
  }

  function fictionalRow(name,note,trailing='') {
    return `<div class="mini-row demo-row">${avatar()}<span class="student-mini-copy"><span class="mini-name">${esc(name)}</span><span class="mini-sub">${esc(note)}</span></span>${trailing?`<span class="push tiny">${esc(trailing)}</span>`:''}</div>`;
  }

  function ageBands() {
    const ranges = [[3,5,'3–5'],[6,8,'6–8'],[9,11,'9–11'],[12,14,'12–14'],[15,99,'15+']];
    const counts = ranges.map(([min,max]) => students.filter(student => Number(student.age)>=min && Number(student.age)<=max).length);
    const max = Math.max(1,...counts);
    return `<div class="bars">${counts.map(value=>`<div class="bar-col"><b>${value}</b><div class="bar" style="height:${value ? Math.max(7,value/max*85) : 2}%"></div></div>`).join('')}</div><div class="barlabels">${ranges.map(range=>`<span>${range[2]}<br>anos</span>`).join('')}</div>`;
  }

  function todayClasses() {
    return [['14:00','Ballet Baby','3–5 anos','12/15'],['15:00','Ballet Infantil I','6–8 anos','14/15']].map(([time,name,age,vacancies])=>`<div class="mini-row demo-row"><span class="time">${time}</span><span><span class="mini-name">${name}</span><span class="mini-sub">${age}</span></span><span class="push tiny">${vacancies}</span></div>`).join('');
  }

  function dashboard() {
    const activeCount = students.filter(student => ACTIVE_STUDENT_STATUSES.includes(student.status)).length;
    const recent = students.slice(0,3);
    const alerts=[['12 mensalidades em atraso','financeiro','alert'],['8 autorizações pendentes','autorizacoes','shield'],['4 documentos pendentes','documentos','file'],['7 matrículas para renovação','matriculas','calendar'],['2 planos próximos do término','financeiro','clock']];
    return `<div class="kpis">${statCard('users',students.length,'Alunas matriculadas','alunas')}${statCard('user',activeCount,'Alunas ativas','alunas')}${statCard('clock','12','Mensalidades atrasadas','financeiro',true)}${statCard('money','R$ 17.840,00','Recebido no mês','financeiro',true)}</div>
      <div class="dashgrid"><div class="dashleft"><div class="twocol">
        <section class="card">${fictitiousTitle('money','Resumo financeiro do mês',buttonLink('Detalhes','financeiro'))}<div class="finance-flex"><div class="finance-values"><div class="finance-row">Total recebido <b>R$ 17.840,00</b></div><div class="finance-row">Total a receber <b>R$ 8.250,00</b></div><div class="finance-row">Atrasados <b>R$ 1.680,00</b></div><div class="finance-row">Descontos <b>R$ 720,00</b></div></div><div class="donut"><div class="donut-inner"><b>R$ 26.090,00</b><small>Previsto no mês</small></div></div></div><div class="legend"><span><i class="swatch"></i>Recebido R$ 17.840,00</span><span><i class="swatch" style="background:#f8bad4"></i>A receber R$ 8.250,00</span></div></section>
        <section class="card">${cardTitle('users','Alunas por faixa etária')}${ageBands()}</section></div>
        <div class="threecol"><section class="card">${fictitiousTitle('calendar','Turmas de hoje',buttonLink('Agenda','turmas'))}<div class="mini-list">${todayClasses()}</div></section>
        <section class="card">${fictitiousTitle('trend','Frequência da semana')}<div class="stat-large">92%</div><span class="tiny">Presença média <b class="green-t">↑ 3%</b></span><svg class="linechart" viewBox="0 0 200 100" preserveAspectRatio="none" aria-label="Frequência semanal fictícia"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#ef5a99" stop-opacity=".5"/><stop offset="1" stop-color="#fce5ef" stop-opacity=".2"/></linearGradient></defs><path d="M0 70L50 48L100 60L150 32L200 19V94H0Z" fill="url(#area)"/><path d="M0 70L50 48L100 60L150 32L200 19" fill="none" stroke="#e92b79" stroke-width="2.5"/>${[[0,70],[50,48],[100,60],[150,32],[200,19]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#e92b79" stroke="white"/>`).join('')}</svg><div class="barlabels"><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span></div></section>
        <section class="card">${fictitiousTitle('layers','Contratos e planos')}<div class="donut plan-donut"><div class="donut-inner"><b>164</b><small>Planos ativos</small></div></div><div class="plan-legend">${[['Mensal','62%','#e92b79'],['Semestral','24%','#f58db7'],['Anual','14%','#f9c8dc']].map(a=>`<div><i class="swatch" style="background:${a[2]}"></i>${a[0]}<b>${a[1]}</b></div>`).join('')}</div></section></div>
        <div class="twocol"><section class="card banner"><small>Uma nova temporada</small><h2>Plano<br>2027</h2><button type="button" data-page="matriculas">Ver cadastros ›</button></section><section class="card">${cardTitle('users','Cadastros recentes',buttonLink('Ver todas','alunas'))}${recent.map((student,index)=>studentMini(student,index===0?'Mais recente':student.responsibleName)).join('') || '<p class="empty">Nenhum cadastro ainda.</p>'}</section></div>
      </div><div class="dashright"><section class="card">${fictitiousTitle('bell','Alertas e pendências','<span class="count">5</span>')}${alerts.map((a,i)=>`<button class="mini-row" type="button" data-page="${a[1]}"><span class="alert-icon ${i>2?'warn':''}">${icon(a[2])}</span><span class="mini-name">${esc(a[0])}</span><span class="push">${icon('chevron')}</span></button>`).join('')}</section>
      <section class="card">${fictitiousTitle('gift','Aniversariantes do mês')}${fictionalRow('Maria Clara Alves','6 anos · 12 de dezembro')}${fictionalRow('Isabela Martins','9 anos · 18 de dezembro')}${fictionalRow('Luiza Ferreira','8 anos · 27 de dezembro')}</section>
      <section class="card">${fictitiousTitle('calendar','Próximos eventos')}${[['20','DEZ','Encontro de fim de ano','Evento demonstrativo'],['10','JAN','Início do Plano 2027','Retorno das aulas']].map(e=>`<div class="mini-row demo-row"><span class="event-date"><b>${e[0]}</b><small>${e[1]}</small></span><span><span class="mini-name">${e[2]}</span><span class="mini-sub">${e[3]}</span></span></div>`).join('')}</section></div></div>`;
  }

  function alunasPage() {
    const otherStatuses=[...new Set(students.map(student=>student.status).filter(Boolean))].filter(status=>!ACTIVE_STUDENT_STATUSES.includes(status));
    return pageHead('Cadastro de alunas',`${filteredStudents().length} de ${students.length} cadastros.`, '<button class="primary" type="button" data-action="newstudent">'+icon('plus')+' Nova aluna</button>')
      + `<section class="card"><div class="toolbar"><input class="field" id="studentSearch" placeholder="Buscar nome, responsável ou turma" value="${esc(query)}"><select class="field" id="studentFilter"><option value="active" ${studentFilter==='active'?'selected':''}>Ativas</option><option value="all" ${studentFilter==='all'?'selected':''}>Todos os status</option>${otherStatuses.map(status=>`<option value="${esc(status)}" ${studentFilter===status?'selected':''}>${esc(status)}</option>`).join('')}</select><select class="field" id="classFilter"><option value="all">Todas as turmas</option>${classes.map(group=>`<option value="${esc(group.id)}" ${String(classFilter)===String(group.id)?'selected':''}>${esc(group.name)}</option>`).join('')}</select></div>${studentTable()}</section>`;
  }

  function classesPage() {
    return pageHead('Turmas e horários','Organize modalidades, professoras, vagas e horários.',`<button class="primary" type="button" data-action="newclass">${icon('plus')} Nova turma</button>`)
      + classCards();
  }

  function matriculasPage() {
    return pageHead('Matrículas','Acompanhe cadastros recebidos e complete as informações antes da confirmação.',`<button class="primary" type="button" data-page="alunas">${icon('plus')} Ver alunas</button>`)
      + `<section class="notice">Os cadastros do Plano TOP são pedidos de contato. Valor, plano e confirmação de matrícula ainda não têm um fluxo ligado.</section><section class="card">${cardTitle('calendar','Cadastros recebidos')}${studentTable(students)}</section>`;
  }

  function financeiroPage() {
    return pageHead('Financeiro','Mensalidades, vencimentos e pagamentos.')
      + `<div class="subgrid finance-summary">${[['Recebido no mês','R$ 0,00'],['A receber','R$ 0,00'],['Em atraso','R$ 0,00']].map(([label,value])=>`<div class="card future-content"><span class="tiny unavailable-text">${label}</span><div class="stat-large unavailable-text" style="font-size:27px;margin-top:8px">${value}</div></div>`).join('')}</div><section class="card future-content">${cardTitle('money','Mensalidades')}<div class="tablewrap"><table class="data-table"><thead><tr><th>Aluna</th><th>Plano</th><th>Mensalidade</th><th>Vencimento</th><th>Status</th><th>Ação</th></tr></thead><tbody>${students.length?students.map(student=>`<tr><td><button class="student-cell" type="button" data-student="${esc(student.id)}">${avatar(student)}<span class="student-cell-copy"><b>${esc(student.studentName)}</b></span></button></td><td class="unavailable-text">—</td><td class="unavailable-text">R$ 0,00</td><td class="unavailable-text">—</td><td class="unavailable-text">Sem dados</td><td class="unavailable-text">—</td></tr>`).join(''):'<tr><td colspan="6" class="empty unavailable-text">Nenhuma mensalidade registrada.</td></tr>'}</tbody></table></div></section>`;
  }

  function classSelect(selected = '') { return `<option value="">Selecione uma turma</option>${classes.map(group=>`<option value="${esc(group.id)}" ${String(group.id)===String(selected)?'selected':''}>${esc(group.name)}</option>`).join('')}`; }

  function attendanceRows(list,date,classId) {
    if (!list.length) return '<div class="empty">Nenhuma aluna vinculada a esta turma.</div>';
    return list.map(student=>`<label class="mini-row">${avatar(student)}<span class="mini-name">${esc(student.studentName)}</span><span class="push tiny unavailable-text">Presença sem gravação conectada</span><input type="checkbox" class="check" disabled aria-label="Frequência ainda não conectada"></label>`).join('');
  }

  function frequenciaPage() {
    const selectedClass = getClass(attendanceClass) || classes[0];
    const date = new Date().toISOString().slice(0,10);
    const list = selectedClass ? students.filter(student=>String(student.classId)===String(selectedClass.id)) : [];
    return pageHead('Frequência','Faça a chamada das alunas por turma e data.') + `<section class="card"><div class="toolbar"><select id="attendanceClass" class="field">${classSelect(selectedClass?.id || '')}</select><input id="attendanceDate" type="date" class="field" value="${date}"></div>${cardTitle('check',selectedClass?.name || 'Selecione uma turma')}<div id="attendanceList">${attendanceRows(list,date,selectedClass?.id || '')}</div><button class="primary" style="margin-top:15px" type="button" data-action="saveattendance" disabled>Salvar chamada</button><p class="field-hint unavailable-text">O fluxo de gravação da frequência ainda não está conectado.</p></section>`;
  }

  function dataStatusRows(title,fieldName) {
    return `<section class="card">${cardTitle(fieldName==='documentos'?'file':'shield',title)}${students.length?students.map(student=>`<div class="mini-row">${avatar(student)}<button class="mini-name" type="button" data-student="${esc(student.id)}">${esc(student.studentName)}</button><span class="push unavailable-text">Sem dados</span><button class="link" type="button" data-student="${esc(student.id)}">Ver ficha ›</button></div>`).join(''):'<div class="empty unavailable-text">Nenhum registro.</div>'}</section>`;
  }

  function documentPage(authorizations=false) {
    const title = authorizations ? 'Autorizações' : 'Documentos';
    const description = authorizations ? 'Controle as permissões de participação, imagem e saída.' : 'Acompanhe contratos, termos e documentos anexados.';
    const card = authorizations ? 'Permissões e autorizações' : 'Documentação das alunas';
    return pageHead(title,description) + `<section class="notice future-content">${authorizations?'As autorizações ainda não têm campos ou gravação no sistema.':'Envio e armazenamento de documentos ainda não têm um fluxo conectado.'}</section>` + dataStatusRows(card,authorizations?'autorizacoes':'documentos');
  }

  function notificationsPage() {
    return pageHead('Notificações','Central de lembretes, vencimentos e pendências.')
      + `<section class="card future-content">${cardTitle('bell','Alertas automáticos')}<div class="empty unavailable-text">Ainda não há alertas com dados conectados.</div></section><section class="card future-content" style="margin-top:14px">${cardTitle('gift','Aniversários')}<div class="empty unavailable-text">Preencha datas de nascimento para habilitar os lembretes.</div></section>`;
  }

  function exportCSV(type) {
    const columns = type==='classes'
      ? [['Turma','Faixa etária','Modalidade','Professora','Dias','Horário','Vagas'],...classes.map(group=>[group.name,group.ageRange,group.modality,group.teacher,group.days,group.time,group.capacity])]
      : type==='finance'
        ? [['Aluna','Plano','Mensalidade','Status'],...students.map(student=>[student.studentName,'','','Sem dados'])]
        : [['Aluna','Idade','Turma','Responsável','Telefone','CPF','RG','Endereço','Cidade','Escola','Turno'],...students.map(student=>[student.studentName,student.age,getClass(student.classId)?.name||'',student.responsibleName,student.phone,student.cpf,student.rg,student.address,student.city,student.school,student.schoolShift])];
    const csv='\ufeff'+columns.map(row=>row.map(value=>'"'+String(value??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(';')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download=`arabesque-${type}.csv`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function reportsPage() {
    return pageHead('Relatórios','Exporte os dados que já existem no cadastro.') + `<div class="subgrid">${[['users','Cadastro de alunas','Nome, turma, idade, responsável e dados pessoais','students'],['money','Mensalidades','Valores e vencimentos ainda sem dados','finance'],['layers','Turmas e vagas','Modalidade, professora, horários e ocupação','classes']].map(row=>`<section class="card ${row[3]==='finance'?'future-content':''}">${cardTitle(row[0],row[1])}<p class="tiny ${row[3]==='finance'?'unavailable-text':''}">${esc(row[2])}</p><button class="secondary" type="button" data-export="${row[3]}">${icon('download')} Exportar CSV</button></section>`).join('')}</div>`;
  }

  function settingsPage() {
    return pageHead('Configurações','Preferências do Studio.') + `<section class="card future-content">${cardTitle('settings','Dados do Studio')}<form id="settingsForm" class="formgrid"><label>Nome do Studio<input class="field" name="studio" value="Arabesque Studio de Dança" disabled></label><label>Cidade<input class="field" name="city" value="Itaberaba – BA" disabled></label><label>E-mail<input class="field" type="email" placeholder="E-mail do Studio" disabled></label><label>Telefone<input class="field" type="tel" placeholder="Telefone do Studio" disabled></label><label class="wide"><span><input type="checkbox" class="check" disabled> Lembretes de aniversário</span></label><label class="wide"><span><input type="checkbox" class="check" disabled> Lembretes de vencimento e renovação</span></label><div class="wide unavailable-text">Salvamento de preferências ainda sem fluxo conectado.</div></form></section>`;
  }

  const pageRenderers = {
    lojinha:()=>`<div id="shop-mount"></div>`, dashboard, alunas:alunasPage, turmas:classesPage, matriculas:matriculasPage, financeiro:financeiroPage,
    frequencia:frequenciaPage, aulas:()=>`<iframe class="lessons-frame" title="Aulas" src="/admin/aulas.html?v=lesson-plan-categories-v4" loading="lazy"></iframe>`, autorizacoes:()=>documentPage(true), documentos:()=>documentPage(false),
    notificacoes:notificationsPage, relatorios:reportsPage, configuracoes:settingsPage
  };

  function renderNav() {
    const item = ([id,label,ic]) => `<button type="button" data-page="${id}" class="${current===id?'active':''}" ${current===id?'aria-current="page"':''}>${icon(ic)}<span>${esc(label)}</span></button>`;
    document.getElementById('nav').innerHTML = `<div class="nav-label">Gestão do Studio</div><nav class="nav">${pages.map(item).join('')}</nav>`;
    document.getElementById('mobileNav').innerHTML = `<button type="button" data-page="dashboard" class="${current==='dashboard'?'active':''}">${icon('home')}Resumo</button><button type="button" data-page="alunas" class="${current==='alunas'?'active':''}">${icon('users')}Alunas</button><button type="button" data-page="turmas" class="${current==='turmas'?'active':''}">${icon('layers')}Turmas</button><button type="button" data-action="menu">${icon('menu')}Menu</button>`;
  }

  function go(page) {
    if (!pageRenderers[page]) return;
    current=page; document.body.classList.toggle('aulas-fullscreen',page==='aulas'); renderNav();
    const labels={lojinha:['Lojinha','Produtos, estoque e vendas do Studio'],dashboard:['Olá, Arabesque','Aqui está o resumo do Studio.'],alunas:['Cadastro de alunas','Arabesque Studio de Dança · Gestão'],turmas:['Turmas e horários','Arabesque Studio de Dança · Gestão'],matriculas:['Matrículas','Arabesque Studio de Dança · Gestão'],financeiro:['Financeiro','Arabesque Studio de Dança · Gestão'],frequencia:['Frequência','Arabesque Studio de Dança · Gestão'],aulas:['Aulas','Planejamento e acompanhamento das aulas do Studio'],autorizacoes:['Autorizações','Arabesque Studio de Dança · Gestão'],documentos:['Documentos','Arabesque Studio de Dança · Gestão'],notificacoes:['Notificações','Arabesque Studio de Dança · Gestão'],relatorios:['Relatórios','Arabesque Studio de Dança · Gestão'],configuracoes:['Configurações','Arabesque Studio de Dança · Gestão']};
    document.getElementById('pageTitle').textContent=labels[page][0]; document.getElementById('pageSubtitle').textContent=labels[page][1];
    content.innerHTML=pageRenderers[page](); document.getElementById('globalSearchBox').hidden=page==='turmas'||page==='lojinha'||page==='aulas';
    if(page==='alunas') refreshOverdue().catch(()=>toast('Não foi possível carregar os pagamentos atrasados.'));
    if(page==='lojinha') window.initArabesqueShop(document.getElementById('shop-mount'), request, token, students, loadPhotoImages, defaultStudentPortrait);
    window.scrollTo(0,0); loadPhotoImages(content);
  }

  function details(rows) { return `<div class="detail-list">${rows.map(([label,value,missing=false])=>`<div class="${missing?'future-detail':''}"><small>${esc(label)}</small><b>${esc(value || 'Não informado')}</b></div>`).join('')}</div>`; }
  function savedRegistrationRows(student, step, labels) {
    const values=student?.registrationData?.[`step${step}`]||{};
    return labels.map(([key,label])=>[label,values[key]||'']);
  }
  function registrationDocumentMarkup(student) {
    const attachments=student?.registrationData?.step7?.attachments||[];
    if(!attachments.length)return '<p class="field-hint">Nenhum arquivo digital foi enviado.</p>';
    return `<section class="registration-document-list"><h3>Arquivos digitais</h3>${attachments.map(file=>`<button class="registration-document-download" type="button" data-registration-document="${esc(file.id)}" data-file-name="${esc(file.name)}" data-student-id="${esc(student.id)}">${icon('file')}<span>${esc(file.name)} <small>${esc(file.mimeType==='application/pdf'?'PDF':'Foto')}</small></span></button>`).join('')}</section>`;
  }
  const registrationFieldLabels={responsible1Name:'Nome completo',responsible1Relationship:'Grau de parentesco',responsible1Cpf:'CPF',responsible1BirthDate:'Data de nascimento',responsible1Phone:'Telefone / WhatsApp',responsible1Email:'E-mail',responsible1Profession:'Profissão',responsible2Name:'Nome completo',responsible2Relationship:'Grau de parentesco',responsible2Cpf:'CPF',responsible2Phone:'Telefone / WhatsApp',responsible2Email:'E-mail',responsible2Profession:'Profissão',studentName:'Nome completo',birthDate:'Data de nascimento',age:'Idade',cpf:'CPF',rg:'RG',address:'Endereço completo',city:'Cidade',school:'Escola onde estuda',schoolShift:'Turno escolar',modality:'Modalidade',financialResponsibleName:'Responsável financeiro',financialRelationship:'Grau de parentesco',financialCpf:'CPF',financialPhone:'Telefone / WhatsApp',billingEmail:'E-mail financeiro',billingAddress:'Endereço de cobrança',allergies:'Alergias',medications:'Medicamentos',medicalRestrictions:'Restrições médicas ou de movimento',specialCare:'Cuidados especiais',healthNotes:'Informações adicionais de saúde',documentNotes:'Observações sobre documentos',desiredStartDate:'Data desejada para início',importantDate:'Outra data importante',importantDateDescription:'Descrição da data',dateNotes:'Observações sobre datas',signatureFullName:'Nome na assinatura'};
  function registrationStepMarkup(data,step,title,student,masked=false) {
    const values=data?.[`step${step}`]||{};
    const rows=Object.entries(values).filter(([key,value])=>key!=='attachments'&&key!=='signatureEvidence'&&value!==''&&value!==null&&value!==undefined);
    const files=step===7?(masked?registrationMaskedDocumentMarkup(student):registrationDocumentMarkup(student)):'';
    return `<section class="full-registration-step"><h3>${esc(title)}</h3>${rows.length?details(rows.map(([key,value])=>[registrationFieldLabels[key]||key.replace(/([A-Z])/g,' $1'),typeof value==='boolean'?(value?'Sim':'Não'):String(value)])):'<p class="field-hint">Sem informações preenchidas.</p>'}${files}</section>`;
  }
  function registrationMaskedDocumentMarkup(student) {
    const attachments=student?.registrationData?.step7?.attachments||[];
    if(!attachments.length)return '<p class="field-hint">Nenhum arquivo informado.</p>';
    return `<section class="registration-document-list"><h3>Arquivos protegidos</h3>${attachments.map(file=>`<div class="registration-document-download is-masked">${icon('file')}<span>${esc(file.name)} <small>${esc(file.mimeType==='application/pdf'?'PDF':'Imagem')} · conteúdo oculto</small></span></div>`).join('')}</section>`;
  }
  async function openRegistrationDetails(id) {
    const student=students.find(item=>String(item.id)===String(id)); if(!student)return;
    showDrawer(`<div class="drawer-head"><div><h2>Ficha da aluna</h2><span class="tiny">${esc(student.studentName)}</span></div>${closeButton()}</div><div class="full-registration-loading">Abrindo ficha…</div>`);
    drawer.classList.add('registration-full-modal');
    try {
      const result=await request(`/general-management/students/${encodeURIComponent(id)}/registration-details`);
      if(!drawer.classList.contains('show'))return;
      if(result.protected){
        const masked=result.student||{}, data=masked.registrationData||{};
        const protectedPhoto=(label,available)=>`<section class="full-registration-photo"><h3>${esc(label)}</h3><p class="field-hint">${available?'Imagem protegida · visualização disponível para Kelly':'Nenhuma imagem enviada.'}</p></section>`;
        drawer.innerHTML=`<div class="drawer-head"><div><h2>Ficha protegida</h2><span class="tiny">${esc(masked.studentName||student.studentName)}</span></div><button class="student-delete-button" type="button" data-student-delete="${esc(student.id)}" aria-label="Excluir aluna" title="Excluir aluna">${icon('trash')}</button>${closeButton()}</div><div class="registration-protected registration-protected--compact">${icon('shield')}<p>Os dados preenchidos aparecem criptografados. A Kelly visualiza a ficha sem criptografia.</p><button class="primary registration-create-link" type="button" data-action="create-student-form" data-student-id="${esc(student.id)}">Criar ficha de cadastro</button></div>${protectedPhoto('Foto da aluna',masked.hasStudentPhoto)}${protectedPhoto('Foto do responsável',masked.hasResponsiblePhoto)}${protectedPhoto('Foto do RG ou habilitação',masked.hasResponsibleDocumentPhoto)}${registrationStepMarkup(data,1,'Responsável principal',masked,true)}${registrationStepMarkup(data,2,'Responsável secundário',masked,true)}${registrationStepMarkup(data,4,'Dados da aluna',masked,true)}${registrationStepMarkup(data,5,'Dados financeiros',masked,true)}${registrationStepMarkup(data,6,'Informações de saúde',masked,true)}${registrationStepMarkup(data,7,'Documentos da aluna',masked,true)}${registrationStepMarkup(data,8,'Dados e autorizações',masked,true)}${details(authorizationRows(masked))}`;
        drawer.querySelector('[data-action="close"]')?.focus(); return;
      }
      const full=result.student||{}, data=full.registrationData||{}; activeRegistrationStudent=full;
      const photoBlock=(type,label,available)=>`<section class="full-registration-photo"><h3>${esc(label)}</h3>${available?`<img data-registration-asset="${esc(id)}" data-asset-type="${type}" alt="${esc(label)}">`:'<p class="field-hint">Nenhuma imagem enviada.</p>'}</section>`;
      drawer.innerHTML=`<div class="drawer-head"><div><h2>${esc(full.studentName||student.studentName)}</h2><span class="tiny">${esc(full.className||'Sem turma')}</span></div><button class="student-delete-button" type="button" data-student-delete="${esc(student.id)}" aria-label="Excluir aluna" title="Excluir aluna">${icon('trash')}</button>${closeButton()}</div>${photoBlock('student-photo','Foto da aluna',full.hasStudentPhoto)}${photoBlock('responsible-photo','Foto do responsável',full.hasResponsiblePhoto)}${photoBlock('document-photo','Foto do RG ou habilitação',full.hasResponsibleDocumentPhoto)}${registrationStepMarkup(data,1,'Responsável principal',full)}${registrationStepMarkup(data,2,'Responsável secundário',full)}${registrationStepMarkup(data,4,'Dados da aluna',full)}${registrationStepMarkup(data,5,'Dados financeiros',full)}${registrationStepMarkup(data,6,'Informações de saúde',full)}${registrationStepMarkup(data,7,'Documentos da aluna',full)}${registrationStepMarkup(data,8,'Dados e autorizações',full)}${details(authorizationRows(full))}`;
      drawer.querySelector('[data-action="close"]')?.focus(); loadRegistrationAssets(drawer);
    } catch(error) { if(drawer.classList.contains('show')) drawer.innerHTML=`<div class="drawer-head"><div><h2>Não foi possível abrir a ficha</h2></div>${closeButton()}</div><p class="notice">${esc(error.message||'Tente novamente em instantes.')}</p>`; }
  }
  async function loadRegistrationAssets(root) {
    root.querySelectorAll('[data-registration-asset]').forEach(async node=>{
      try { const response=await fetch(`${API}/general-management/students/${encodeURIComponent(node.dataset.registrationAsset)}/registration-assets/${encodeURIComponent(node.dataset.assetType)}`,{headers:{Authorization:`Bearer ${token}`}}); if(!response.ok)return; const url=URL.createObjectURL(await response.blob()); photoUrls.push(url); node.src=url; } catch {}
    });
  }
  function authorizationRows(student) {
    const labels={participation:'Participação nas aulas',image:'Uso de imagem',events:'Apresentações e eventos',pickup:'Saída com pessoas indicadas'};
    return Object.entries(labels).map(([key,label])=>{
      const decision=student?.registrationAuthorizations?.[key]?.decision;
      return [label,typeof decision==='boolean'?(decision?'Autorizado':'Não autorizado'):typeof decision==='string'?decision:'Aguardando responsável'];
    });
  }

  function studentFormMarkup(student=null,initial=false) {
    const age=student?.age ?? '';
    const action=student?'Salvar alterações':'Salvar cadastro';
    if(initial) return `<form id="studentForm" class="formgrid student-initial-form registration-form" data-id=""><label class="wide">Nome completo<input name="studentName" class="field" maxlength="120" required autofocus></label><label class="wide">Turma<select name="classId" class="field" required><option value="">${classes.length?'Selecione uma turma':'Nenhuma turma cadastrada'}</option>${classes.map(group=>`<option value="${esc(group.id)}">${esc(group.name)}</option>`).join('')}</select>${classes.length?'':'<span class="field-hint">Cadastre uma turma antes de incluir a aluna.</span>'}</label><div class="photo-field photo-field--quick wide"><span>Foto da aluna <span class="tiny">(opcional)</span></span><div class="photo-picker photo-picker--quick"><span class="photo-placeholder">${icon('camera')}<span>Sem foto</span></span><button class="photo-picker-action" type="button" data-action="capture-student-photo">${solidPhotoIcon} Enviar foto</button><input name="photoFile" type="file" accept="image/*" capture="user" class="photo-input" hidden><input name="photoWebp" type="hidden"></div><span class="field-hint">Não é necessário fazer a foto agora.</span></div><button class="primary wide" type="submit">Cadastrar aluna</button></form>`;
    const photo=student?.hasPhoto?`<img class="photo-preview" data-photo-student="${esc(student.id)}" alt="Foto atual da aluna">`:'<span class="photo-placeholder">'+icon('camera')+'<span>Adicionar foto</span></span>';
    return `<div class="student-form-note">Foto processada em WebP 400 × 400, com ajuste suave de iluminação e cor.</div><form id="studentForm" class="formgrid student-complete-form" data-id="${esc(student?.id||'')}">
      <label class="photo-field wide">Foto da aluna<span class="photo-picker">${photo}<span class="photo-picker-action">${icon('camera')} Capturar foto</span><input name="photoFile" type="file" accept="image/*" capture="user" class="photo-input"></span><input name="photoWebp" type="hidden"><span class="field-hint">A câmera frontal será aberta para capturar a foto.</span></label>
      <label class="wide">Nome completo<input name="studentName" class="field" maxlength="120" required value="${esc(student?.studentName||'')}"></label>
      <label>Data de nascimento<input name="birthDate" type="date" class="field" max="${new Date().toISOString().slice(0,10)}" value="${esc(String(student?.birthDate||'').slice(0,10))}"></label>
      <label>Idade<input name="age" type="number" class="field" min="1" max="99" value="${esc(age)}" ${student?.birthDate?'readonly':''} required></label>
      <label>CPF<input name="cpf" class="field" inputmode="numeric" maxlength="14" placeholder="Se possuir" value="${esc(student?.cpf||'')}"></label>
      <label>RG<input name="rg" class="field" maxlength="30" placeholder="Se possuir" value="${esc(student?.rg||'')}"></label>
      <label class="wide">Endereço completo<input name="address" class="field" maxlength="250" value="${esc(student?.address||'')}"></label>
      <label>Cidade<input name="city" class="field" maxlength="100" value="${esc(student?.city||'')}"></label>
      <label>Escola onde estuda<input name="school" class="field" maxlength="150" value="${esc(student?.school||'')}"></label>
      <label>Turno escolar<select name="schoolShift" class="field"><option value="">Selecione</option>${['Matutino','Vespertino','Noturno','Integral'].map(value=>`<option ${student?.schoolShift===value?'selected':''}>${value}</option>`).join('')}</select></label>
      <label>Modalidade<select name="modality" class="field" required><option value="">Selecione</option>${['Ballet','Jazz','Ballet e Jazz'].map(value=>`<option ${student?.modality===value?'selected':''}>${value}</option>`).join('')}</select></label>
      <label class="wide">Nome do responsável<input name="responsibleName" class="field" maxlength="120" required value="${esc(student?.responsibleName||'')}"></label>
      <label class="wide">Telefone / WhatsApp<input name="phone" class="field" inputmode="tel" autocomplete="tel" placeholder="DDD + número" minlength="10" maxlength="15" required value="${esc(student?.phone||'')}"></label>
      <label class="wide">Turma (opcional)<select name="classId" class="field"><option value="">Sem turma por enquanto</option>${classes.map(group=>`<option value="${esc(group.id)}" ${String(group.id)===String(student?.classId)?'selected':''}>${esc(group.name)} · ${esc(group.available)} vagas</option>`).join('')}</select></label>
      <input name="ageOrigin" type="hidden" value="${student?.birthDate?'birthDate':'age'}">
      <button class="primary wide" type="submit">${esc(action)}</button>
      ${student?'<button class="student-form-link-button wide" type="button" data-action="create-student-form" data-student-id="'+esc(student.id)+'">Criar ficha de cadastro</button>':''}
    </form>`;
  }

  function studentForm(id='') {
    const student=id?students.find(item=>String(item.id)===String(id)):null;
    showDrawer(`<div class="drawer-head">${student?avatar(student,true):`<span class="avatar avatar-large">${icon('user')}</span>`}<div><h2>${student?'Editar aluna':'Nova aluna'}</h2><span class="tiny">${student?'Ficha completa da aluna':'Cadastro inicial'}</span></div>${closeButton()}</div>${studentFormMarkup(student,!student)}`);
  }

  function openStudent(id,tab='personal') {
    const student=students.find(item=>String(item.id)===String(id)); if(!student)return;
    const tabs=[['personal','Dados pessoais'],['guardians','Responsáveis'],['financial','Financeiro'],['payments','Pagamentos'],['health','Saúde'],['docs','Documentos'],['dates','Datas']];
    let panel='';
    if(tab==='personal') panel=studentFormMarkup(student);
    else if(tab==='guardians') panel=`${details([['Responsável 1',student.responsibleName],['WhatsApp do responsável 1',student.phone],...savedRegistrationRows(student,1,[['responsible1Relationship','Grau de parentesco'],['responsible1Cpf','CPF'],['responsible1BirthDate','Data de nascimento'],['responsible1Email','E-mail'],['responsible1Profession','Profissão']]),...savedRegistrationRows(student,2,[['responsible2Name','Responsável 2'],['responsible2Relationship','Grau de parentesco do responsável 2'],['responsible2Cpf','CPF do responsável 2'],['responsible2Phone','WhatsApp do responsável 2'],['responsible2Email','E-mail do responsável 2'],['responsible2Profession','Profissão do responsável 2']])])}`;
    else if(tab==='financial') panel=`${details([...savedRegistrationRows(student,5,[['financialResponsibleName','Responsável financeiro'],['financialRelationship','Grau de parentesco'],['financialCpf','CPF do responsável financeiro'],['financialPhone','Telefone do financeiro'],['paymentDayPreference','Vencimento'],['billingEmail','E-mail financeiro'],['billingAddress','Endereço de cobrança']]),['Mensalidade','Ainda não informada',true],['Plano contratado','Ainda não informado',true],['Histórico de pagamentos','Ainda não disponível',true]])}`;
    else if(tab==='payments') panel='<section class="student-shop-payments">Carregando pagamentos da lojinha…</section>';
    else if(tab==='health') panel=`${details(savedRegistrationRows(student,6,[['allergies','Alergias'],['medications','Medicamentos de uso contínuo'],['medicalRestrictions','Restrições médicas ou de movimento'],['specialCare','Cuidados especiais'],['healthNotes','Informações adicionais de saúde']]))}`;
    else if(tab==='docs') panel=`${details([['CPF da aluna',student.cpf],['RG da aluna',student.rg],...savedRegistrationRows(student,7,[['birthCertificateNumber','Número da certidão de nascimento'],['guardianDocumentNumber','Documento do responsável'],['proofOfAddressHolder','Nome no comprovante de endereço'],['documentNotes','Observações sobre documentos']]),['Foto frontal do RG ou habilitação',student.hasResponsibleDocumentPhoto?'Foto salva':'Ainda não enviada'],['Foto do responsável',student.hasResponsiblePhoto?'Foto salva':'Ainda não enviada'],...authorizationRows(student)])}${registrationDocumentMarkup(student)}`;
    else panel=`${details([['Aniversário',student.birthDate?dateBR(student.birthDate):''],['Idade calculada',student.age?`${student.age} anos`:'' ],...savedRegistrationRows(student,8,[['desiredStartDate','Data desejada para início'],['importantDate','Outra data importante'],['importantDateDescription','Descrição da data'],['dateNotes','Observações sobre datas']]),['Renovação da matrícula','Ainda não informada',true],['Próximo vencimento','Ainda não informado',true],['Término do plano','Ainda não informado',true]])}`;
    showDrawer(`<div class="drawer-head">${avatar(student,true)}<div><h2>${esc(student.studentName)}</h2><span class="tiny">${student.age?`${esc(student.age)} anos · `:''}${esc(student.modality||'Dados pendentes')}</span></div><button class="student-delete-button" type="button" data-student-delete="${esc(student.id)}" aria-label="Excluir aluna" title="Excluir aluna">${icon('trash')}</button>${closeButton()}</div><div class="tabs">${tabs.map(([key,label])=>`<button type="button" data-student="${esc(student.id)}" data-tab="${key}" class="${tab===key?'active':''}">${label}</button>`).join('')}</div>${panel}`);
    if(tab==='payments') loadStudentShopPayments(student.id);
  }

  async function loadStudentShopPayments(studentId) {
    const target=drawer.querySelector('.student-shop-payments');
    try {const data=await request('/shop/orders?studentId='+encodeURIComponent(studentId));if(!target?.isConnected)return;const amount=cents=>money(cents/100);const date=value=>!value?'—':String(value).includes('T')?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo'}).format(new Date(value)):dateBR(value);const methods={pix:'Pix',credito:'Cartão de crédito',debito:'Cartão de débito',dinheiro:'Dinheiro',boleto:'Boleto',cheque:'Cheque',carne:'Carnê'};target.innerHTML=data.orders.length?`<h3>Compras da lojinha</h3>${data.orders.map(order=>`<section class="student-payment-card"><strong>${amount(order.totalCents)} · ${date(order.createdAt)}</strong><p>${esc(order.items.map(i=>`${i.quantity}× ${i.name}`).join(', '))}</p><p>${esc(methods[order.method]||order.method)} · ${order.paymentType==='avista'?'À vista':order.paymentType==='agendado'?'Agendado':'Parcelado'}</p>${order.installments.map(part=>`<div><span>${order.installments.length>1?`${part.number}ª parcela · ${date(part.dueDate)}`:order.paymentType==='agendado'?`Agendado · ${date(part.dueDate)}`:'À vista'}</span><b>${amount(part.amountCents)} · ${part.status==='received'?'Recebido':'Pendente'}</b>${part.status==='pending'?`<button type="button" class="link" data-pay-order="${esc(order.id)}" data-part="${part.number}" data-pay-student="${esc(studentId)}">Marcar recebido</button>`:''}</div>`).join('')}</section>`).join('')}`:'<p class="notice">Nenhuma compra da lojinha registrada para esta aluna.</p>';}catch(e){if(target?.isConnected)target.textContent=e.message||'Não foi possível carregar os pagamentos.';}
  }


  function classForm() {
    showDrawer(`<div class="drawer-head"><div><h2>Nova turma</h2><span class="tiny">Cadastre uma turma real do Studio</span></div>${closeButton()}</div><form id="classForm" class="formgrid registration-form"><label class="wide">Nome da turma<input class="field" name="name" maxlength="100" required></label><label>Idade mínima<input class="field" type="number" name="ageMin" min="1" max="99" step="1" inputmode="numeric" required></label><label>Idade máxima<input class="field" type="number" name="ageMax" min="1" max="99" step="1" inputmode="numeric" required></label><label>Modalidade<select class="field" name="modality" required><option value="">Selecione</option><option>Ballet</option><option>Jazz</option><option>Ballet e Jazz</option></select></label><label class="wide">Professora<input class="field" name="teacher" maxlength="120" required></label><label class="wide">Dias da semana<details class="weekday-picker"><summary data-weekday-summary>Selecione os dias</summary><div class="weekday-options">${['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'].map(day=>`<label><input type="checkbox" name="weekday" value="${day}"><span>${day}</span></label>`).join('')}</div></details></label><label>Horário<input class="field" type="time" name="time" required></label><label>Limite de vagas<input class="field" type="number" min="1" max="100" name="capacity" required></label><button class="primary wide" type="submit">Salvar turma</button></form>`);
  }

  function openClass(id) {
    const group=getClass(id); if(!group)return;
    const members=students.filter(student=>String(student.classId)===String(group.id));
    showDrawer(`<div class="drawer-head"><div><h2>${esc(group.name)}</h2><span class="tiny">${esc(group.modality)} · ${esc(group.ageRange)}</span></div><button class="class-delete-button" type="button" data-class-delete="${esc(group.id)}" aria-label="Excluir turma" title="Excluir turma">${icon('trash')}</button>${closeButton()}</div>${details([['Modalidade',group.modality],['Professora',group.teacher],['Dias',group.days],['Horário',group.time],['Limite',group.capacity],['Matriculadas',group.enrolled],['Vagas',group.available],['Lista de espera','—',true]])}<h3>Alunas da turma</h3>${members.length?members.map(student=>studentMini(student,student.age?`${student.age} anos`:'Idade não informada')).join(''):'<p class="empty">Nenhuma aluna vinculada a esta turma.</p>'}<button class="primary" style="margin-top:15px" type="button" data-attendance="${esc(group.id)}">Fazer chamada</button>`);
  }

  function confirmDeleteClass(id) {
    const group=getClass(id); if(!group)return;
    showDrawer(`<div class="drawer-head"><div><h2>Excluir turma?</h2><span class="tiny">Confirme a remoção</span></div>${closeButton()}</div><div class="notice">A turma <b>${esc(group.name)}</b> será excluída. As alunas vinculadas ficarão sem turma e poderão ser associadas a outra depois.</div><div class="class-delete-actions"><button class="secondary" type="button" data-class="${esc(group.id)}">Manter turma</button><button class="button-red" type="button" data-class-delete-confirm="${esc(group.id)}">${icon('trash')} Excluir turma</button></div>`);
  }

  async function deleteClass(id,button) {
    if(button)button.disabled=true;
    try{
      await request(`/general-management/classes/${encodeURIComponent(id)}`,{method:'DELETE'});
      closeDrawer();await loadData();current='turmas';go('turmas');toast('Turma excluída.');
    }catch(error){toast(error.message||'Não foi possível excluir a turma.');if(button)button.disabled=false;}
  }

  function confirmDeleteStudent(id) {
    const student=students.find(item=>String(item.id)===String(id)); if(!student)return;
    showDrawer(`<div class="drawer-head"><div><h2>Excluir aluna?</h2><span class="tiny">Confirme a remoção</span></div>${closeButton()}</div><div class="notice">A ficha de <b>${esc(student.studentName)}</b> e os dados associados serão excluídos permanentemente.</div><div class="class-delete-actions"><button class="secondary" type="button" data-action="close">Manter ficha</button><button class="button-red" type="button" data-student-delete-confirm="${esc(student.id)}">${icon('trash')} Excluir aluna</button></div>`);
  }

  async function deleteStudent(id,button) {
    if(button)button.disabled=true;
    try{
      await request(`/general-management/students/${encodeURIComponent(id)}`,{method:'DELETE'});
      closeDrawer();await loadData();current='alunas';go('alunas');toast('Aluna excluída.');
    }catch(error){toast(error.message||'Não foi possível excluir a aluna.');if(button)button.disabled=false;}
  }

  function toggleMenu(open) {
    document.getElementById('sidebar').classList.toggle('open',open);
    document.getElementById('navBackdrop').classList.toggle('show',open);
  }

  function setPhotoPreview(form,src) {
    const picker=form.querySelector('.photo-picker');
    const action=form.querySelector('.photo-picker-action');
    picker.querySelector('.photo-placeholder')?.remove();
    let preview=picker.querySelector('.photo-preview');
    if(!preview){ preview=document.createElement('img'); preview.className='photo-preview'; preview.alt='Prévia da foto da aluna'; picker.insertBefore(preview,action); }
    preview.src=src; preview.hidden=false;
  }

  async function processPhoto(file) {
    const image=await new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir esta imagem.'))};img.src=url;});
    const side=400,canvas=document.createElement('canvas');canvas.width=side;canvas.height=side;
    const context=canvas.getContext('2d');
    const scale=Math.max(side/image.naturalWidth,side/image.naturalHeight),width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    context.filter='brightness(1.05) saturate(1.08) contrast(1.02)';
    context.drawImage(image,(side-width)/2,(side-height)/2,width,height);
    const webp=canvas.toDataURL('image/webp',.86);
    if(!webp.startsWith('data:image/webp;base64,')) throw new Error('Este navegador não conseguiu converter a foto para WebP.');
    return webp;
  }

  function updateAgeFromDate(form) {
    const date=form.elements.birthDate.value;
    const age=form.elements.age;
    if(date){ age.value=ageFromBirth(date); age.readOnly=true; form.elements.ageOrigin.value='birthDate'; }
    else { age.readOnly=false; form.elements.ageOrigin.value='age'; }
  }

  async function loadData() {
    const data=await request('/general-management');
    students=Array.isArray(data.students)?data.students:[];
    classes=Array.isArray(data.classes)?data.classes:[];
    if(!attendanceClass && classes.length) attendanceClass=classes[0].id;
    go(current);
  }

  async function createStudentFormLink(studentId, button) {
    button.disabled = true;
    const originalText = button.textContent;
    button.textContent = 'Criando link…';
    try {
      const result = await request(`/general-management/students/${encodeURIComponent(studentId)}/public-form-link`, { method:'POST' });
      const token = String(result?.token || '');
      if (!/^\d{32}$/.test(token)) throw new Error('A API não retornou um link individual válido. Tente criar a ficha novamente.');
      const student = students.find(item => String(item.id) === String(studentId));
      const link = new URL(`/${token}`, window.location.origin).href;
      const phone = String(student?.phone || '').replace(/\D/g, '');
      const whatsappPhone = phone.length >= 10 ? (phone.startsWith('55') ? phone : `55${phone}`) : '';
      const message = `Oi ${student?.responsibleName || ''} O formulário da ${student?.studentName || 'aluna'} está pronto!\n${link}\n\nPor favor preencha os dados corretamente, isso garante total segurança e comprometimento em cada detalhe ❤`;
      const whatsapp = whatsappPhone ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}` : '';
      showDrawer(`<div class="drawer-head"><div><h2>Ficha de cadastro criada</h2><span class="tiny">${esc(student?.studentName || 'Aluna')}</span></div>${closeButton()}</div><p class="student-form-link-label">Link individual da ficha</p><div class="student-form-link-value"><input class="field" type="text" readonly value="${esc(link)}" aria-label="Link da ficha"><button class="student-form-link-copy" type="button" data-copy-form-link="${esc(link)}">Copiar link</button></div>${whatsapp?`<a class="student-form-link-whatsapp" href="${esc(whatsapp)}" target="_blank" rel="noopener noreferrer">Enviar para WhatsApp</a>`:'<p class="field-hint">A ficha foi criada. O cadastro ainda não tem WhatsApp do responsável, então você pode copiar o link e enviar por outro meio.</p>'}`);
    } catch (error) {
      toast(error.message || 'Não foi possível criar a ficha agora.');
      button.disabled = false;
      button.textContent = originalText;
    }
  }

  async function downloadRegistrationDocument(studentId, documentId, button) {
    button.disabled=true;
    try {
      const response=await fetch(`${API}/general-management/students/${encodeURIComponent(studentId)}/registration-documents/${encodeURIComponent(documentId)}`,{headers:{Authorization:`Bearer ${token}`}});
      if(response.status===401){sessionStorage.removeItem(TOKEN_KEY);window.location.replace('/admin/');return;}
      if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'Não foi possível baixar o documento.');}
      const blob=await response.blob(),url=URL.createObjectURL(blob),anchor=document.createElement('a');
      anchor.href=url;anchor.download=button.dataset.fileName||'documento';document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    } catch(error){toast(error.message||'Não foi possível baixar o documento.');}
    finally{button.disabled=false;}
  }

  window.addEventListener('message',event=>{
    if(event.origin!==window.location.origin||event.data?.type!=='arabesque-aulas-dashboard')return;
    closeDrawer();query='';go('dashboard');
  });

  document.addEventListener('click',event=>{
    const documentButton=event.target.closest('[data-registration-document]');
    if(documentButton){downloadRegistrationDocument(documentButton.dataset.studentId,documentButton.dataset.registrationDocument,documentButton);return;}
    const overdueButton=event.target.closest('[data-overdue-student]');if(overdueButton){event.stopPropagation();showOverdue(overdueButton.dataset.overdueStudent);return;}
    const payButton=event.target.closest('[data-pay-order]');if(payButton){payButton.disabled=true;request('/shop/orders/'+encodeURIComponent(payButton.dataset.payOrder)+'/installments/'+encodeURIComponent(payButton.dataset.part)+'/receive',{method:'POST'}).then(async()=>{await refreshOverdue();loadStudentShopPayments(payButton.dataset.payStudent);toast('Pagamento marcado como recebido.');}).catch(e=>{payButton.disabled=false;toast(e.message||'Não foi possível atualizar o pagamento.');});return;}
    const receiveButton=event.target.closest('[data-receive-order]');if(receiveButton){receiveButton.disabled=true;request('/shop/orders/'+encodeURIComponent(receiveButton.dataset.receiveOrder)+'/installments/'+encodeURIComponent(receiveButton.dataset.part)+'/receive',{method:'POST'}).then(async()=>{await refreshOverdue();showOverdue(receiveButton.dataset.overdueOwner);toast('Pagamento marcado como recebido.');}).catch(e=>{receiveButton.disabled=false;toast(e.message||'Não foi possível atualizar o pagamento.');});return;}
    const studentRow=event.target.closest('[data-student-row]');
    if(studentRow){
      if(Date.now()<suppressStudentClickUntil){event.preventDefault();event.stopPropagation();return;}
      openStudent(studentRow.dataset.student,'personal'); return;
    }
    const studentOpen=event.target.closest('[data-student-open]');
    if(studentOpen){openStudent(studentOpen.dataset.student,'personal');return;}
    const button=event.target.closest('button'); if(!button)return;
    const data=button.dataset;
    if(data.page){ closeDrawer(); query=''; go(data.page); toggleMenu(false); }
    else if(data.action==='newstudent') studentForm();
    else if(data.action==='capture-student-photo') drawer.querySelector('#studentForm [name="photoFile"]')?.click();
    else if(data.action==='create-student-form') createStudentFormLink(data.studentId,button);
    else if(button.hasAttribute('data-copy-form-link')) navigator.clipboard.writeText(button.dataset.copyFormLink).then(()=>toast('Link copiado.')).catch(()=>{const input=drawer.querySelector('.student-form-link-value input');input?.select();toast('Selecione e copie o link.');});
    else if(data.action==='newclass') classForm();
    else if(data.classDelete) confirmDeleteClass(data.classDelete);
    else if(data.classDeleteConfirm) deleteClass(data.classDeleteConfirm,button);
    else if(data.studentDelete) confirmDeleteStudent(data.studentDelete);
    else if(data.studentDeleteConfirm) deleteStudent(data.studentDeleteConfirm,button);
    else if(data.action==='close') closeDrawer();
    else if(data.action==='menu') toggleMenu(true);
    else if(data.action==='saveattendance') toast('O fluxo de gravação da frequência ainda não está conectado.');
    else if(data.student) openStudent(data.student,data.tab||'personal');
    else if(data.class) openClass(data.class);
    else if(data.attendance){ attendanceClass=data.attendance; closeDrawer(); go('frequencia'); }
    else if(data.export) exportCSV(data.export);
  });

  document.addEventListener('contextmenu',event=>{
    const studentRow=event.target.closest?.('[data-student-row]');
    if(!studentRow)return;
    event.preventDefault();
    if(event.pointerType==='touch'||window.matchMedia('(pointer: coarse)').matches)return;
    openRegistrationDetails(studentRow.dataset.student);
  });

  document.addEventListener('input',event=>{
    if(event.target.id==='studentSearch'){ query=event.target.value; const table=document.getElementById('studentTable'); if(table){const filtered=filteredStudents();table.innerHTML=studentRows(filtered);loadPhotoImages(table);const count=content.querySelector('.section-head p');if(count)count.textContent=`${filtered.length} de ${students.length} cadastros.`;} }
    if(event.target.form?.id==='studentForm' && event.target.name==='ageOrigin' && event.target.value==='birthDate') updateAgeFromDate(event.target.form);
  });

  document.addEventListener('keydown',event=>{
    if(event.key!=='Enter'&&event.key!==' ')return;
    const studentOpen=event.target.closest?.('[data-student-open]');
    if(studentOpen){event.preventDefault();openStudent(studentOpen.dataset.student,'personal');}
  });

  document.addEventListener('change',async event=>{
    const target=event.target;
    if(target.id==='studentFilter'){ studentFilter=target.value; go('alunas'); }
    else if(target.id==='classFilter'){ classFilter=target.value; go('alunas'); }
    else if(target.id==='attendanceClass'||target.id==='attendanceDate'){
      if(target.id==='attendanceClass') attendanceClass=target.value;
      const selected=getClass(attendanceClass); const date=document.getElementById('attendanceDate').value;
      document.getElementById('content').querySelector('.card-title').innerHTML=icon('check')+esc(selected?.name||'Selecione uma turma');
      document.getElementById('attendanceList').innerHTML=attendanceRows(selected?students.filter(student=>String(student.classId)===String(selected.id)):[],date,selected?.id||'');
    } else if(target.dataset.attend){
      const date=document.getElementById('attendanceDate')?.value||''; attendance[`${date}-${attendanceClass}-${target.dataset.attend}`]=target.checked;
    } else if(target.name==='birthDate'&&target.form?.id==='studentForm') updateAgeFromDate(target.form);
    else if(target.name==='photoFile'&&target.files?.[0]){
      const form=target.form; toastNode.textContent='Preparando foto em WebP 400 × 400…'; toastNode.classList.add('show');
      try{ const data=await processPhoto(target.files[0]); form.elements.photoWebp.value=data.split(',')[1]; setPhotoPreview(form,data); toast('Foto otimizada e pronta para salvar.'); }
      catch(error){ target.value=''; toast(error.message||'Não foi possível processar a foto.'); }
    }
  });

  document.addEventListener('submit',async event=>{
    const form=event.target;
    if(!['studentForm','classForm','settingsForm'].includes(form.id))return;
    event.preventDefault();
    if(form.id==='settingsForm'){toast('Esse fluxo de configuração ainda está sem salvamento conectado.');return;}
    const submit=form.querySelector('[type="submit"]'); if(submit)submit.disabled=true;
    try{
      const body=Object.fromEntries(new FormData(form));
      let path='',method='POST';
      if(form.id==='studentForm'){
        delete body.photoFile; delete body.ageOrigin;
        body.phone=String(body.phone||'').replace(/\D/g,'');
        if(!body.photoWebp)delete body.photoWebp;
        if(body.birthDate)body.age=ageFromBirth(body.birthDate);
        const id=form.dataset.id;
        path=id?`/general-management/students/${encodeURIComponent(id)}`:'/general-management/students';
        method=id?'PUT':'POST';
      }else {
        const min=Number(body.ageMin),max=Number(body.ageMax);
        const days=[...form.querySelectorAll('[name="weekday"]:checked')].map(input=>input.value);
        if(min>max){toast('A idade máxima precisa ser igual ou maior que a mínima.');if(submit)submit.disabled=false;return;}
        if(!days.length){toast('Selecione pelo menos um dia da semana.');if(submit)submit.disabled=false;return;}
        body.days=days.join(' / ');
        delete body.weekday;
        path='/general-management/classes';
      }
      const result=await request(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      closeDrawer(); await loadData();
      if(form.id==='studentForm'){current='alunas';go('alunas');toast(form.dataset.id?'Cadastro da aluna atualizado.':'Aluna cadastrada.');}
      else {current='turmas';go('turmas');toast('Turma cadastrada.');}
    }catch(error){toast(error.message||'Não foi possível salvar.');if(submit)submit.disabled=false;}
  });

  document.addEventListener('change',event=>{
    if(event.target.name!=='weekday')return;
    const picker=event.target.closest('.weekday-picker');
    if(!picker)return;
    const selected=[...picker.querySelectorAll('[name="weekday"]:checked')].map(input=>input.value);
    picker.querySelector('[data-weekday-summary]').textContent=selected.length?selected.join(' · '):'Selecione os dias';
  });

  document.getElementById('menuToggle').innerHTML=icon('menu');
  document.getElementById('menuToggle').addEventListener('click',()=>toggleMenu(true));
  document.getElementById('navBackdrop').addEventListener('click',()=>toggleMenu(false));
  document.getElementById('searchIcon').innerHTML=icon('search');
  document.querySelector('.admin-view-toggle').addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();const destination=event.currentTarget.href;document.documentElement.classList.add('is-switching-admin-view');window.setTimeout(()=>window.location.assign(destination),110);});
  document.getElementById('globalSearch').addEventListener('keydown',event=>{if(event.key==='Enter'){query=event.target.value;studentFilter='active';classFilter='all';go('alunas');}});
  overlay.addEventListener('click',closeDrawer);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeDrawer();toggleMenu(false);}});
  loadData().catch(error=>{content.innerHTML=`<section class="card empty"><strong>Não foi possível abrir a administração.</strong><p>${esc(error.message)}</p><button class="primary" type="button" onclick="location.reload()">Tentar novamente</button></section>`;});
})();
