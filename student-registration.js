(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/public/student-registration';
  const token = location.pathname.match(/^\/(\d{32})\/?$/)?.[1] || '';
  const root = document.getElementById('registration-root');
  const modal = document.getElementById('legal-confirm-modal');
  const legalCheck = document.getElementById('legal-check-input');
  const legalConfirmButton = document.getElementById('legal-confirm-button');
  const steps = [
    ['Responsável 1','Informe os dados do responsável legal principal.'],
    ['Responsável 2 (opcional)','Adicione outro responsável e fotografe o documento do responsável 1.'],
    ['Foto do responsável','Use a câmera para registrar uma foto frontal do responsável 1.'],
    ['Dados da aluna','Confira e complete os dados de identificação da aluna.'],
    ['Financeiro','Preencha os dados de quem acompanha as questões financeiras.'],
    ['Saúde','Compartilhe informações importantes para o cuidado durante as aulas.'],
    ['Documentos','Informe os dados solicitados por escrito. Não é necessário anexar arquivos.'],
    ['Datas e autorizações','Adicione datas importantes e confirme as autorizações.']
  ];
  const authorizations = [
    {key:'participation',title:'Participação nas aulas',required:true,text:'Confirmo que a aluna pode participar das aulas de dança do Arabesque Studio. Comprometo-me a informar à equipe qualquer condição de saúde, necessidade de cuidado ou mudança que possa ajudar a manter a participação segura.'},
    {key:'image',title:'Uso de imagem',text:'Autorizo o Studio a registrar e utilizar imagens da aluna em atividades institucionais e de divulgação do Arabesque. A decisão é facultativa e pode ser recusada.'},
    {key:'events',title:'Apresentações e eventos',text:'Autorizo a participação da aluna em apresentações, ensaios abertos e atividades especiais organizadas pelo Studio, com comunicação prévia à família.'},
    {key:'pickup',title:'Saída com pessoas indicadas',text:'Autorizo a saída da aluna com as pessoas descritas no campo “Pessoas autorizadas a buscar”. A equipe poderá solicitar documento de identificação.'}
  ];
  const successMark = '<svg class="field-success" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#23985e"/><path d="m7 12 3.2 3.2L17.5 8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let state = null;
  let currentStep = 1;
  let pendingAuthorization = null;
  let busy = false;
  const cameraPhotos = {};
  const cameraStreams = {};

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const stepData = n => state?.student?.registrationData?.[`step${n}`] || {};
  const mergedValues = () => ({
    studentName:state.student.studentName || '', birthDate:String(state.student.birthDate || '').slice(0,10), age:state.student.age ?? '',
    cpf:state.student.cpf || '', rg:state.student.rg || '', address:state.student.address || '', city:state.student.city || '', school:state.student.school || '',
    schoolShift:state.student.schoolShift || '', modality:state.student.modality || '', responsibleName:state.student.responsibleName || '', phone:state.student.phone || '',
    responsible1Name:state.student.responsibleName || '', responsible1Phone:state.student.phone || '',
    ...stepData(1), ...stepData(2), ...stepData(3), ...stepData(4), ...stepData(5), ...stepData(6), ...stepData(7), ...stepData(8)
  });
  function field(name,label,{type='text',wide=false,placeholder='',options=null,help=''}={}){
    const values=mergedValues(), value=values[name] ?? '', saved=Number(state?.student?.stepProgress||0)>=currentStep && String(value).trim()!=='';
    let input='';
    if(type==='textarea') input=`<textarea id="field-${name}" name="${name}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
    else if(type==='select') input=`<select id="field-${name}" name="${name}"><option value="">Selecione</option>${(options||[]).map(option=>`<option value="${esc(option)}" ${value===option?'selected':''}>${esc(option)}</option>`).join('')}</select>`;
    else input=`<input id="field-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${type==='date'?'max="2099-12-31"':''}>`;
    return `<label class="public-field ${wide?'wide':''} ${saved?'is-saved':''}" for="field-${name}"><span>${label}</span><span class="public-control">${input}${successMark}</span>${help?`<small class="field-help">${help}</small>`:''}</label>`;
  }
  function navMarkup(){return `<nav class="step-nav" aria-label="Etapas do cadastro">${steps.map(([name],index)=>{const number=index+1,enabled=number<=Number(state.student.stepProgress||0)+1;return `<button class="step-tab ${number===currentStep?'active':''} ${number<=Number(state.student.stepProgress||0)?'completed':''}" type="button" data-step="${number}" ${enabled?'':'disabled'}><span class="step-number">${number<=Number(state.student.stepProgress||0)?'✓':number}</span><span>${name}</span></button>`}).join('')}</nav>`;}
  function cameraCaptureMarkup(key,title,facing,stored){const documentIcon='<svg class="camera-large-icon" viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M25 8h34l22 22v52a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Zm31 6v19h19L56 14ZM32 42a5 5 0 0 0-5 5v24a5 5 0 0 0 5 5h37a5 5 0 0 0 5-5V47a5 5 0 0 0-5-5H32Zm18.5 5a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/></svg>';
    const cameraIcon='<svg class="camera-large-icon" viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M31 17h34l7 12h9a9 9 0 0 1 9 9v37a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9V38a9 9 0 0 1 9-9h9l7-12Zm7 9-7 12H15v37h66V38H65l-7-12H38Zm10 13a18 18 0 1 1 0 36 18 18 0 0 1 0-36Zm0 8a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"/></svg>';
    return `<section class="camera-capture" data-camera="${key}" data-facing="${facing}">${key==='document'?documentIcon:cameraIcon}<h3>${title}</h3><p>${stored?'Já existe uma foto salva. Se precisar, faça outra pela câmera.':'A foto será feita agora pela câmera, sem envio de arquivo.'}</p><video playsinline muted hidden></video><canvas hidden></canvas><img class="camera-preview" alt="Prévia da captura" ${cameraPhotos[key]?'':'hidden'} src="${cameraPhotos[key]||''}"><div class="camera-actions"><button class="pink-camera-button" type="button" data-camera-start="${key}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>Fazer uma foto</button><button class="primary-button" type="button" data-camera-take="${key}" hidden>Capturar foto</button></div><span class="camera-status" aria-live="polite"></span></section>`;}
  function stopCamera(key){cameraStreams[key]?.getTracks().forEach(track=>track.stop());delete cameraStreams[key];}
  function stopAllCameras(){Object.keys(cameraStreams).forEach(stopCamera);}
  async function startCamera(key,button){
    const section=button.closest('[data-camera]'),video=section.querySelector('video'),capture=section.querySelector('[data-camera-take]'),status=section.querySelector('.camera-status');
    if(!navigator.mediaDevices?.getUserMedia){status.textContent='A câmera não está disponível neste navegador.';return;}
    try{stopCamera(key);const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:section.dataset.facing},width:{ideal:1600},height:{ideal:1200}}});cameraStreams[key]=stream;video.srcObject=stream;video.hidden=false;await video.play();capture.hidden=false;button.hidden=true;status.textContent='Posicione a câmera de frente e toque em “Capturar foto”.';}
    catch(error){status.textContent=error.name==='NotAllowedError'?'Permita o acesso à câmera para continuar.':'Não foi possível abrir a câmera neste dispositivo.';}
  }
  async function captureCamera(key,button){
    const section=button.closest('[data-camera]'),video=section.querySelector('video'),canvas=section.querySelector('canvas'),preview=section.querySelector('.camera-preview'),status=section.querySelector('.camera-status');
    if(!video.videoWidth){status.textContent='Aguarde a câmera abrir.';return;}
    let sx=0,sy=0,sw=video.videoWidth,sh=video.videoHeight,maxW=key==='responsible'?600:1400,maxH=key==='responsible'?600:1100;
    if(key==='responsible'){const side=Math.min(sw,sh);sx=(sw-side)/2;sy=(sh-side)/2;sw=sh=side;}
    const scale=Math.min(1,maxW/sw,maxH/sh);canvas.width=Math.round(sw*scale);canvas.height=Math.round(sh*scale);canvas.getContext('2d').drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));if(!blob){status.textContent='Não foi possível preparar a foto.';return;}
    cameraPhotos[key]=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
    preview.src=cameraPhotos[key];preview.hidden=false;video.hidden=true;button.hidden=true;section.querySelector('[data-camera-start]').hidden=false;stopCamera(key);status.textContent='Foto pronta para salvar nesta etapa.';
  }
  function docMarkup(){return `<div class="step-copy-card">Para preservar os dados com clareza, preencha cada informação abaixo em texto. Este formulário não recebe anexos de documentos.</div><div class="document-fields">${[
    field('cpf','CPF da aluna (se possuir)',{placeholder:'Somente números ou pontuação'}),
    field('rg','RG da aluna (se possuir)',{placeholder:'Número do documento'}),
    field('birthCertificateNumber','Número da certidão de nascimento',{placeholder:'Número de registro'}),
    field('guardianDocumentNumber','Documento do responsável legal',{placeholder:'CPF ou RG do responsável'}),
    field('proofOfAddressHolder','Nome que consta no comprovante de endereço',{placeholder:'Nome completo'})
  ].map(markup=>`<div class="document-field">${markup}</div>`).join('')}${field('documentNotes','Observações sobre os documentos',{type:'textarea',wide:true,placeholder:'Se algum dado ainda estiver sendo providenciado, informe aqui.'})}</div>`;}
  function authMarkup(){
    const saved=state.student.authorizations||{};
    const next=authorizations.find(item=>typeof saved[item.key]?.decision!=='boolean');
    const banner=`<div class="important-banner"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1.7 20h20.6L12 2Zm0 5.2c.55 0 1 .45 1 1v5.2a1 1 0 0 1-2 0V8.2c0-.55.45-1 1-1Zm0 10.3a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg><span><strong>Importante</strong><p>Revise cada autorização. A participação nas aulas é necessária; as demais opções podem ser autorizadas ou recusadas. Confirme até concluir todas.</p></span></div>`;
    if(!next) return `<div class="auth-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Autorizações revisadas.</div>`;
    const position=authorizations.findIndex(item=>item.key===next.key)+1;
    return `${banner}<article class="authorization-card"><p class="authorization-counter">AUTORIZAÇÃO ${position} DE ${authorizations.length}${next.required?' · NECESSÁRIA':''}</p><h4>${next.title}</h4><p>${next.text}</p><div class="authorization-buttons"><button class="primary-button" type="button" data-authorization="${next.key}" data-decision="true">Autorizar</button>${next.required?'':`<button class="secondary-button" type="button" data-authorization="${next.key}" data-decision="false">Não autorizo</button>`}</div></article>`;
  }
  function render(){
    if(!state)return;
    stopAllCameras();
    const name=esc(state.student.studentName||'Aluna');
    const studentFields=`<div class="step-fields">${field('studentName','Nome completo',{wide:true})}${field('birthDate','Data de nascimento',{type:'date'})}${field('age','Idade',{type:'number',placeholder:'Anos'})}${field('cpf','CPF da aluna',{placeholder:'Se possuir'})}${field('rg','RG da aluna',{placeholder:'Se possuir'})}${field('address','Endereço completo',{wide:true})}${field('city','Cidade')}${field('school','Escola onde estuda')}${field('schoolShift','Turno escolar',{type:'select',options:['Matutino','Vespertino','Noturno','Integral']})}${field('modality','Modalidade',{type:'select',options:['Ballet','Jazz','Ballet e Jazz']})}<div class="step-copy-card wide">Turma atual: <strong>${esc(state.student.className||'Ainda não definida')}</strong></div></div>`;
    const responsibleOne=`<h3 class="step-subheading">Responsável 1</h3><div class="step-fields">${field('responsible1Name','Nome completo')}${field('responsible1Relationship','Grau de parentesco')}${field('responsible1Cpf','CPF',{placeholder:'Se possuir'})}${field('responsible1BirthDate','Data de nascimento',{type:'date'})}${field('responsible1Phone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('responsible1Email','E-mail',{type:'email'})}${field('responsible1Profession','Profissão')}</div>`;
    const responsibleTwo=`<h3 class="step-subheading">Responsável 2 <span>(opcional)</span></h3><div class="step-fields">${field('responsible2Name','Nome completo')}${field('responsible2Relationship','Grau de parentesco')}${field('responsible2Cpf','CPF',{placeholder:'Se possuir'})}${field('responsible2Phone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('responsible2Email','E-mail',{type:'email'})}${field('responsible2Profession','Profissão')}</div>${cameraCaptureMarkup('document','Foto frontal do RG ou da habilitação do responsável 1','environment',state.student.hasDocumentPhoto)}`;
    const financeFields=`<div class="step-fields">${field('financialResponsibleName','Responsável financeiro')}${field('financialRelationship','Grau de parentesco')}${field('financialCpf','CPF do responsável financeiro',{placeholder:'Se possuir'})}${field('financialPhone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('paymentDayPreference','Melhor dia para vencimento',{type:'select',options:['Dia 5','Dia 10','Dia 15','Dia 20','Dia 25']})}${field('billingEmail','E-mail para assuntos financeiros',{type:'email'})}${field('billingAddress','Endereço de cobrança',{wide:true})}</div>`;
    const healthFields=`<div class="step-fields">${field('allergies','Alergias',{type:'textarea',wide:true,placeholder:'Se não houver, escreva “Não possui”.'})}${field('medications','Medicamentos de uso contínuo',{type:'textarea',wide:true})}${field('medicalRestrictions','Restrições médicas ou de movimento',{type:'textarea',wide:true})}${field('specialCare','Cuidados especiais',{type:'textarea',wide:true})}${field('physicianName','Nome do médico')}${field('physicianPhone','Telefone do médico',{type:'tel'})}${field('healthNotes','Outras informações de saúde',{type:'textarea',wide:true})}</div>`;
    const dateFields=`<div class="step-fields">${field('desiredStartDate','Data desejada para início das aulas',{type:'date'})}${field('importantDate','Outra data importante',{type:'date'})}${field('importantDateDescription','O que acontece nesta data',{wide:true})}${field('dateNotes','Observações sobre datas',{type:'textarea',wide:true})}</div><section class="legal-pillars"><h3>Confirmação da matrícula</h3><p>Revise estes pontos antes de finalizar:</p><ul><li><strong>Identidade:</strong> dados e fotos do responsável para conferência.</li><li><strong>Responsabilidade:</strong> confirmação de que você representa legalmente a aluna.</li><li><strong>Assinatura eletrônica:</strong> seu nome digitado registra a manifestação de vontade nesta ficha.</li><li><strong>Dados pessoais:</strong> as informações são usadas para cadastro, segurança e comunicação sobre as aulas. Você pode pedir acesso, correção ou exclusão à administração do Studio.</li><li><strong>Autorizações da aluna:</strong> participação, imagem, eventos e saída são avaliadas separadamente.</li></ul><label class="legal-consent"><input type="checkbox" name="privacyConsent" value="true" ${mergedValues().privacyConsent?'checked':''}><span>Como responsável legal, autorizo o uso dos dados desta ficha para organizar a matrícula, as aulas e os cuidados da aluna.</span></label>${field('signatureFullName','Digite seu nome completo para assinar eletronicamente',{wide:true,placeholder:'Igual ao nome do responsável 1'})}<label class="legal-consent"><input type="checkbox" name="signatureConsent" value="true" ${mergedValues().signatureConsent?'checked':''}><span>Confirmo que li as informações e assino eletronicamente esta ficha em nome da aluna.</span></label></section><h3 class="step-heading" style="margin-top:24px">Autorizações específicas da aluna</h3>${authMarkup()}`;
    const contentByStep={1:responsibleOne,2:responsibleTwo,3:cameraCaptureMarkup('responsible','Foto frontal do responsável 1','user',state.student.hasResponsiblePhoto),4:studentFields,5:financeFields,6:healthFields,7:docMarkup(),8:dateFields};
    const main=`<p class="eyebrow">FICHA DE CADASTRO INDIVIDUAL</p><h1 class="registration-title">Cadastro de ${name}</h1><p class="registration-intro">As informações já preenchidas aparecem abaixo. Revise e complete os dados; cada etapa é salva ao avançar.</p>${navMarkup()}<section class="step-content"><h2 class="step-heading">${steps[currentStep-1][0]}</h2><p class="step-description">${steps[currentStep-1][1]}</p><form id="step-form" novalidate>${contentByStep[currentStep]||''}</form><div class="step-actions">${currentStep>1?'<button class="secondary-button" type="button" data-action="previous">Etapa anterior</button>':'<span></span>'}<button class="primary-button" type="button" data-action="next" ${busy?'disabled':''}>${busy?'Salvando…':currentStep===8?'Salvar e concluir':'Salvar e continuar'}</button></div></section>`;
    if(Number(state.student.stepProgress||0)>=8&&allAuthorizationsDone()){
      stopAllCameras();
      root.innerHTML=`<div class="finish-state"><span class="finish-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><p class="eyebrow">FICHA ATUALIZADA</p><h2>Obrigada, ${name}!</h2><p>As informações da ficha de ${name} foram salvas e enviadas ao Arabesque Studio. A equipe poderá entrar em contato se precisar confirmar algum dado.</p></div>`;
      return;
    }
    root.innerHTML=main;
  }  function allAuthorizationsDone(){
    const saved=state?.student?.authorizations||{};
    return authorizations.every(item=>typeof saved[item.key]?.decision==='boolean')&&saved.participation?.decision===true;
  }
  async function request(path,options={}){
    const response=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})},cache:'no-store'});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'Não foi possível concluir agora.');
    return data;
  }
  async function load(){
    if(!token){showError('Link incompleto','Abra o endereço individual enviado pelo Arabesque.');return;}
    try{
      const data=await request(`/${token}`);
      state={student:data.student};
      currentStep=Math.min(Number(data.student.stepProgress||0)+1,8);
      if(data.student.stepProgress>=8&&!allAuthorizationsDone())currentStep=8;
      render();
    }catch(error){showError('Não foi possível abrir a ficha',error.message);}
  }
  function showError(title,message){root.innerHTML=`<div class="error-state"><p class="eyebrow">ARABESQUE STUDIO DE DANÇA</p><h2>${esc(title)}</h2><p>${esc(message)}</p><p class="field-help">Peça ao Studio um novo link individual para continuar.</p></div>`;}
  function showToast(message){let node=document.querySelector('.page-toast');if(!node){node=document.createElement('div');node.className='page-toast';document.body.append(node);}node.textContent=message;node.classList.add('show');setTimeout(()=>node.classList.remove('show'),2600);}
  function setAgeFromBirthDate(form){const birth=form.elements.birthDate?.value,age=form.elements.age;if(!birth||!age)return;const date=new Date(`${birth}T12:00:00`),now=new Date();let years=now.getFullYear()-date.getFullYear();if(now.getMonth()<date.getMonth()||(now.getMonth()===date.getMonth()&&now.getDate()<date.getDate()))years--;if(years>=1&&years<=99)age.value=years;}
  async function saveStep(){
    if(busy)return;
    const form=document.getElementById('step-form');
    if(currentStep===4){setAgeFromBirthDate(form);if(String(form.elements.studentName.value||'').trim().length<2){form.elements.studentName.focus();showToast('Confira o nome completo da aluna.');return;}}
    if(currentStep===1&&String(form.elements.responsible1Name.value||'').trim().length<2){form.elements.responsible1Name.focus();showToast('Informe o nome completo do responsável 1.');return;}
    if(currentStep===8){if(!form.elements.privacyConsent.checked||!form.elements.signatureConsent.checked){showToast('Confirme o tratamento dos dados e a assinatura eletrônica.');return;}if(String(form.elements.signatureFullName.value||'').trim().length<3){form.elements.signatureFullName.focus();showToast('Digite seu nome completo para assinar.');return;}}
    stopAllCameras();busy=true;render();
    try{
      const data=Object.fromEntries(new FormData(form).entries());
      const photos={};if(currentStep===2&&cameraPhotos.document)photos.document=cameraPhotos.document;if(currentStep===3&&cameraPhotos.responsible)photos.responsible=cameraPhotos.responsible;
      const result=await request(`/${token}/step/${currentStep}`,{method:'PUT',body:JSON.stringify({data,photos})});
      stopAllCameras();
      state.student.registrationData=state.student.registrationData||{};
      state.student.registrationData[`step${currentStep}`]=data;
      state.student.stepProgress=result.stepProgress;
      if(currentStep===1)Object.assign(state.student,{responsibleName:data.responsible1Name,phone:data.responsible1Phone});
      if(currentStep===2&&photos.document)state.student.hasDocumentPhoto=true;
      if(currentStep===3&&photos.responsible)state.student.hasResponsiblePhoto=true;
      if(currentStep===4){Object.assign(state.student,{studentName:data.studentName,birthDate:data.birthDate,age:data.birthDate?Number(data.age||state.student.age):data.age,cpf:data.cpf,rg:data.rg,address:data.address,city:data.city,school:data.school,schoolShift:data.schoolShift,modality:data.modality});}
      if(currentStep<8){currentStep++;render();window.scrollTo({top:0,behavior:'smooth'});}
      else if(allAuthorizationsDone()){render();}
      else{busy=false;render();showToast('Responda cada autorização para concluir a ficha.');window.scrollTo({top:0,behavior:'smooth'});}
    }catch(error){busy=false;render();showToast(error.message||'Não foi possível salvar esta etapa.');}
    finally{busy=false;}
  }
  async function saveAuthorization(key,decision){
    try{
      const data=await request(`/${token}/authorization/${key}`,{method:'PUT',body:JSON.stringify({decision,legalConfirmation:true})});
      state.student.authorizations=data.authorizations;
      modal.close();pendingAuthorization=null;legalCheck.checked=false;legalConfirmButton.disabled=true;
      render();
      if(allAuthorizationsDone()&&Number(state.student.stepProgress)>=8)render();
    }catch(error){showToast(error.message||'Não foi possível registrar a decisão.');}
  }
  function openAuthorizationConfirmation(key,decision){
    pendingAuthorization={key,decision};
    const item=authorizations.find(value=>value.key===key);
    document.getElementById('legal-title').textContent=decision?'Confirmar autorização':'Registrar que não autoriza';
    document.getElementById('legal-description').textContent=decision?`Você está autorizando: ${item.title}.`:`Você está recusando: ${item.title}.`;
    legalCheck.checked=false;legalConfirmButton.disabled=true;legalConfirmButton.textContent=decision?'Confirmar autorização':'Confirmar decisão';
    if(typeof modal.showModal==='function')modal.showModal();
  }
  root.addEventListener('click',event=>{
    const nav=event.target.closest('[data-step]');
    if(nav){const step=Number(nav.dataset.step);if(step<=Number(state.student.stepProgress||0)+1){currentStep=step;render();window.scrollTo({top:0,behavior:'smooth'});}return;}
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.action==='previous'){currentStep=Math.max(1,currentStep-1);render();window.scrollTo({top:0,behavior:'smooth'});}
    else if(button.dataset.action==='next')saveStep();
    else if(button.dataset.cameraStart)startCamera(button.dataset.cameraStart,button);
    else if(button.dataset.cameraTake)captureCamera(button.dataset.cameraTake,button);
    else if(button.dataset.authorization)openAuthorizationConfirmation(button.dataset.authorization,button.dataset.decision==='true');
  });
  root.addEventListener('input',event=>{if(event.target.name==='birthDate')setAgeFromBirthDate(event.target.form);});
  legalCheck.addEventListener('change',()=>{legalConfirmButton.disabled=!legalCheck.checked;});
  legalConfirmButton.addEventListener('click',()=>{if(pendingAuthorization&&legalCheck.checked)saveAuthorization(pendingAuthorization.key,pendingAuthorization.decision);});
  document.getElementById('legal-close').addEventListener('click',()=>{modal.close();pendingAuthorization=null;});
  modal.addEventListener('click',event=>{if(event.target===modal){modal.close();pendingAuthorization=null;}});
  load();
})();
