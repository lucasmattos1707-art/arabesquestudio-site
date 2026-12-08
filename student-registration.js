(() => {
  const API = 'https://fluentlevelup.com/api/arabesque/public/student-registration';
  const previewMode = location.pathname.replace(/\/+$/, '') === '/ficha';
  const token = previewMode ? '' : location.pathname.match(/^\/(\d{32})\/?$/)?.[1] || '';
  const root = document.getElementById('registration-root');
  const modal = document.getElementById('legal-confirm-modal');
  const legalCheck = document.getElementById('legal-check-input');
  const legalConfirmButton = document.getElementById('legal-confirm-button');
  const steps = [
    ['Responsável / Principal','Informe os dados do responsável legal principal.'],
    ['Responsável / Secundário','Adicione outro responsável e fotografe o documento do responsável 1.'],
    ['Foto do / responsável','Use a câmera para registrar uma foto frontal do responsável 1.'],
    ['Dados / da aluna','Confira e complete os dados de identificação da aluna.'],
    ['Dados / financeiros','Preencha os dados de quem acompanha as questões financeiras.'],
    ['Informações / de saúde','Compartilhe informações importantes para o cuidado durante as aulas.'],
    ['Documentos / da aluna','Informe os dados e, se preferir, envie uma foto ou um PDF.'],
    ['Dados e / autorizações','Revise uma autorização por vez.']
  ];
  const progressStepIcons = [
    '/assets/registration-steps/responsavel.svg',
    '/assets/registration-steps/segundo-responsavel.svg',
    '/assets/registration-steps/camera.svg',
    '/assets/registration-steps/bailarina-rosa.svg',
    '/assets/registration-steps/financeiro.svg',
    '/assets/registration-steps/saude.svg',
    '/assets/registration-steps/documentos.svg',
    '/assets/registration-steps/datas-autorizacoes.svg'
  ];
  function stepIconMarkup(index){if(index===4)return '<svg class="progress-step-inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M21 5H3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1ZM4 17v-3a3 3 0 0 1 3 3Zm0-7V7h3a3 3 0 0 1-3 3Zm8 4.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM20 17h-3a3 3 0 0 1 3-3Zm0-7a3 3 0 0 1-3-3h3Z"/></svg>';return `<img src="${progressStepIcons[index]}" alt="">`;}
  const authorizations = [
    {key:'image',title:'Uso de imagem',allowLabel:'Autorizo fotos',declineLabel:'Não autorizo fotos',text:'Autorizo o Studio a registrar e utilizar imagens da aluna em atividades institucionais e de divulgação do Arabesque. A decisão é facultativa e pode ser recusada.'},
    {key:'events',title:'Participação em apresentações e eventos',allowLabel:'Autorizo eventos',declineLabel:'Não autorizo eventos',text:'Autorizo a participação da aluna em apresentações, ensaios abertos e atividades especiais organizadas pelo Studio, com comunicação prévia à família.'},
    {key:'pickup',title:'Saída com pessoas indicadas',allowLabel:'Autorizo saídas',declineLabel:'Não autorizo saídas',text:'Autorizo a saída da aluna com as pessoas descritas no campo “Pessoas autorizadas a buscar”. A equipe poderá solicitar documento de identificação.'}
  ];
  const successMark = '<svg class="field-success" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#23985e"/><path d="m7 12 3.2 3.2L17.5 8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="field-error" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#df424e"/><path d="m8 8 8 8m0-8-8 8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
  let state = null;
  let currentStep = 1;
  let progressModalOpen = false;
  let lastCompletedStep = 0;
  let progressAdvancing = false;
  let secondResponsibleRequired = false;
  let secondResponsibleSkipped = false;
  let secondResponsibleChoiceMade = false;
  let authorizationCursor = 0;
  let authorizationIntroAcknowledged = false;
  let authorizationIntroTimer = null;
  let previewStarted = false;
  let pendingAuthorization = null;
  let busy = false;
  let stepShortcutStartedAt = 0;
  let financialChoiceMade = false;
  let healthStepDetails = {};
  const cameraPhotos = {};
  const cameraStreams = {};
  let uploadedDocuments = [];
  let imageValidationDialog = null;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function normalizeDate(value){const raw=String(value||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;const match=raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!match)return '';const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]),date=new Date(year,month-1,day);return date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day?`${match[3]}-${match[2]}-${match[1]}`:'';}
  function dateForDisplay(value){const raw=String(value||'');const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})/);return match?`${match[3]}/${match[2]}/${match[1]}`:raw;}
  const formValues = form => {const values=Object.fromEntries(new FormData(form).entries());form.querySelectorAll('input[type="checkbox"][name]').forEach(input=>{values[input.name]=input.checked?'true':'false';});form.querySelectorAll('[data-date-input][name]').forEach(input=>{values[input.name]=normalizeDate(input.value)||input.value;});return values;};
  const draftKey = `arabesqueStudentRegistrationDraft:${token}`;
  const startedKey = `arabesqueStudentRegistrationStarted:${token}`;
  const introCopy = 'Preencha os dados com atenção. Isso garante a segurança total da sua bailarina. Esteja com seus documentos em mãos. Você também pode enviar arquivos digitais.';
  const uploadedDocumentsMarkup = () => uploadedDocuments.map(document=>`<div class="document-upload-item"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v6h5M8 13h8m-8 4h8"/></svg><span>${esc(document.name)}</span></div>`).join('');
  function readDraft(){if(previewMode)return {steps:{}};try{return JSON.parse(localStorage.getItem(draftKey)||'{"steps":{}}')}catch{return {steps:{}}}}
  function saveDraftStep(step,data){if(previewMode)return;try{const draft=readDraft();draft.steps=draft.steps||{};draft.steps[`step${step}`]={...(draft.steps[`step${step}`]||{}),...data};draft.updatedAt=new Date().toISOString();localStorage.setItem(draftKey,JSON.stringify(draft));}catch{showToast('Não foi possível salvar o rascunho neste aparelho. Continue para gravar no Studio.');}}
  function started(){if(previewMode)return previewStarted;try{return localStorage.getItem(startedKey)==='1'}catch{return false}}
  function introCopyMarkup(){const chars=Array.from(introCopy),duration=8/chars.length;return `<p class="contract-intro-copy"><span class="sr-only">${esc(introCopy)}</span><span class="contract-intro-copy-animated" aria-hidden="true">${chars.map((char,index)=>`<span class="contract-intro-char" style="--char-delay:${(index*duration).toFixed(4)}s;--char-duration:${duration.toFixed(4)}s">${esc(char)}</span>`).join('')}</span></p>`;}
  function introMarkup(){return `<section class="contract-intro" role="dialog" aria-modal="true" aria-labelledby="contract-intro-title"><div class="contract-intro-card"><h1 id="contract-intro-title">Contrato Digital</h1><img class="contract-intro-icon" src="/assets/icons/contract.svg" alt="">${introCopyMarkup()}<button class="primary-button contract-start-button" type="button" data-action="start-contract" disabled>Começar preenchimento</button></div></section>`;}
  function startIntroAnimation(){const button=root.querySelector('.contract-start-button'),lastChar=root.querySelector('.contract-intro-char:last-child');let unlocked=false;const unlock=()=>{if(unlocked)return;unlocked=true;button.disabled=false;button.classList.add('is-ready');};if(matchMedia('(prefers-reduced-motion: reduce)').matches||!lastChar){unlock();return;}lastChar.addEventListener('animationend',unlock,{once:true});window.setTimeout(unlock,8200);}
  function stepProgressMarkup(){const serverProgress=Number(state.student.stepProgress||0),done=allAuthorizationsDone()?Math.min(serverProgress,8):Math.min(serverProgress,7);const label=allAuthorizationsDone()?'Finalizar ficha':serverProgress>=8?'Continuar para autorizações':'Próximo passo';return `<section class="step-progress-screen" role="dialog" aria-modal="true" aria-labelledby="step-progress-title"><div class="step-progress-card"><h1 id="step-progress-title">Etapa concluída</h1><div class="step-progress-list">${steps.map(([,],index)=>{const number=index+1,complete=number<=done,isNext=!complete&&number===done+1;return `<div class="step-progress-item ${complete?'is-complete':''} ${number===lastCompletedStep?'is-just-completed':''} ${isNext?'is-next':''}" style="--step-index:${index}"><span class="step-progress-icon">${stepIconMarkup(index)}${complete?'<span class="step-progress-approved" aria-label="Aprovado"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg></span>':''}</span><span class="step-progress-name">${stepLabelMarkup(index)}</span></div>`;}).join('')}</div><button class="primary-button step-progress-next" type="button" data-action="continue-after-progress">${label}</button></div></section>`;}
  const stepData = n => state?.student?.registrationData?.[`step${n}`] || {};
  const mergedValues = () => ({
    studentName:state.student.studentName || '', birthDate:String(state.student.birthDate || '').slice(0,10), age:state.student.age ?? '',
    cpf:state.student.cpf || '', rg:state.student.rg || '', address:state.student.address || '', city:state.student.city || '', school:state.student.school || '',
    schoolShift:state.student.schoolShift || '', modality:state.student.modality || '', responsibleName:state.student.responsibleName || '', phone:state.student.phone || '',
    responsible1Name:state.student.responsibleName || '', responsible1Phone:state.student.phone || '',
    ...stepData(1), ...stepData(2), ...stepData(3), ...stepData(4), ...stepData(5), ...stepData(6), ...stepData(7), ...stepData(8)
  });
  function field(name,label,{type='text',wide=false,placeholder='',options=null,help=''}={}){
    const values=mergedValues(), rawValue=values[name] ?? '', value=type==='date'?dateForDisplay(rawValue):rawValue, saved=Number(state?.student?.stepProgress||0)>=currentStep && String(value).trim()!=='';
    let input='';
    if(type==='textarea') input=`<textarea id="field-${name}" name="${name}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
    else if(type==='select'){const selectedValue=name==='schoolShift'?({Matutino:'Manhã',Vespertino:'Tarde',Noturno:'Noite'}[value]||value):value;input=`<select id="field-${name}" name="${name}"><option value="">Selecione</option>${(options||[]).map(option=>`<option value="${esc(option)}" ${selectedValue===option?'selected':''}>${esc(option)}</option>`).join('')}</select>`;}
    else if(type==='date')input=`<input id="field-${name}" name="${name}" type="text" inputmode="numeric" autocomplete="off" data-date-input="true" value="${esc(value)}" placeholder="${esc(placeholder||'DD/MM/AAAA')}">`;
    else input=`<input id="field-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}">`;
    return `<label class="public-field ${wide?'wide':''} ${saved?'is-saved':''}" for="field-${name}"><span>${label}</span><span class="public-control">${input}${successMark}</span>${help?`<small class="field-help">${help}</small>`:''}</label>`;
  }
  function fieldValidationMessage(input,{requireSecondResponsible=false}={}){const name=input?.name||'',value=String(input?.value||'').trim(),label=input?.closest('.public-field')?.firstElementChild?.textContent?.trim()||name,required=['responsible1Name','responsible1Cpf','studentName','responsible1BirthDate','responsible1Phone','financialResponsibleName','modality'].includes(name)||(requireSecondResponsible&&['responsible2Name','responsible2Cpf'].includes(name)),words=value.split(/\s+/).filter(Boolean);if(required&&!value)return name==='responsible1BirthDate'?'Informe a data de nascimento do responsável 1.':name==='responsible1Phone'?'Informe um WhatsApp com pelo menos 10 números.':name==='responsible1Cpf'?'Informe o CPF do responsável 1.':name==='responsible2Cpf'?'Informe o CPF do responsável 2.':`Preencha “${label}” para continuar.`;if(input?.dataset.dateInput&&value&&!normalizeDate(value))return 'Digite uma data válida no formato DD/MM/AAAA.';if(['responsible1Name','studentName','responsible2Name','financialResponsibleName','signatureFullName'].includes(name)&&value&&words.length<2)return 'Informe nome e sobrenome.';if(name==='responsible1BirthDate'&&value){const [year,month,day]=normalizeDate(value).split('-').map(Number),today=new Date();let age=today.getFullYear()-year;if(today.getMonth()+1<month||(today.getMonth()+1===month&&today.getDate()<day))age--;if(age<18)return 'O responsável legal precisa ter pelo menos 18 anos.';}if(/cpf/i.test(name)&&value&&value.replace(/\D/g,'').length!==11)return 'O CPF deve ter 11 números.';if(/Phone|phone|Whatsapp|whatsapp/i.test(name)){const digits=value.replace(/\D/g,'').length;if(value&&digits<10)return 'O WhatsApp deve ter pelo menos 10 números.';}if(input?.type==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))return 'Informe um e-mail válido.';return '';}
  function updateFieldStatus(input,options={}){const field=input?.closest('.public-field');if(!field)return '';const message=fieldValidationMessage(input,options),hasValue=String(input.value||'').trim()!=='';field.classList.toggle('is-invalid',Boolean(message));field.classList.toggle('is-saved',!message&&hasValue);return message;}
  function validateFormFields(form,options={}){let firstMessage='';form.querySelectorAll('input[name]:not([type="checkbox"]):not([type="file"]):not([type="radio"]),select[name],textarea[name]').forEach(input=>{const message=updateFieldStatus(input,options);if(message&&!firstMessage){firstMessage=message;input.dataset.validationFocus='true';}});const first=form.querySelector('[data-validation-focus="true"]');if(first){first.focus();delete first.dataset.validationFocus;}return firstMessage;}
  function navMarkup(){return `<nav class="step-nav" aria-label="Etapas do cadastro">${steps.map(([,],index)=>{const number=index+1,enabled=previewMode||number<=Number(state.student.stepProgress||0)+1,complete=number<=Number(state.student.stepProgress||0);return `<button class="step-tab ${number===currentStep?'active':''} ${complete?'completed':''}" type="button" data-step="${number}" ${enabled?'':'disabled'}><span class="step-nav-icon">${stepIconMarkup(index)}</span><span class="step-nav-name">${stepLabelMarkup(index)}</span></button>`}).join('')}</nav>`;}
  function stepLabel(index){return steps[index][0];}
  function stepLabelMarkup(index){return esc(stepLabel(index)).replace(' / ','<br>');}
  function stepTransitionLabelMarkup(index){const parts=stepLabel(index).split(' / '),count=Array.from(parts.join(' ')).length;let cursor=0;return parts.map(part=>`<span class="step-transition-line">${Array.from(part).map(char=>{const delay=(.75*cursor++/Math.max(1,count)).toFixed(3);return `<span class="step-transition-char" style="--char-delay:${delay}s">${char===' '?'&nbsp;':esc(char)}</span>`;}).join('')}</span>`).join('');}
  function authorizationTitleMarkup(title){if(title.length<=18)return esc(title);const words=title.split(/\s+/);let splitAt=1,bestScore=Infinity;for(let index=1;index<words.length;index++){const first=words.slice(0,index).join(' '),second=words.slice(index).join(' '),score=Math.abs(first.length-second.length);if(score<bestScore){bestScore=score;splitAt=index;}}return `${esc(words.slice(0,splitAt).join(' '))}<br>${esc(words.slice(splitAt).join(' '))}`;}
  function stepDescription(index){return steps[index][1];}
  function restoreSecondResponsibleChoice(){const data=state.student.registrationData||{},choice=data.step2?.secondResponsibleChoice||data.step1?.secondResponsibleChoice;if(choice==='yes'||choice==='no'){secondResponsibleChoiceMade=true;secondResponsibleRequired=choice==='yes';secondResponsibleSkipped=choice==='no';return;}if(Number(state.student.stepProgress||0)>=2){secondResponsibleChoiceMade=true;secondResponsibleRequired=Boolean(String(data.step2?.responsible2Name||'').trim());secondResponsibleSkipped=!secondResponsibleRequired;}}
  function restoreAuthorizationCursor(){const saved=state.student.authorizations||{},next=authorizations.findIndex(item=>typeof saved[item.key]?.decision!=='boolean');authorizationCursor=next<0?authorizations.length-1:next;}
  function cameraCaptureMarkup(key,title,facing,stored){const documentIcon='<svg class="camera-large-icon" viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M25 8h34l22 22v52a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Zm31 6v19h19L56 14ZM32 42a5 5 0 0 0-5 5v24a5 5 0 0 0 5 5h37a5 5 0 0 0 5-5V47a5 5 0 0 0-5-5H32Zm18.5 5a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/></svg>';
    const cameraIcon='<svg class="camera-large-icon" viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M31 17h34l7 12h9a9 9 0 0 1 9 9v37a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9V38a9 9 0 0 1 9-9h9l7-12Zm7 9-7 12H15v37h66V38H65l-7-12H38Zm10 13a18 18 0 1 1 0 36 18 18 0 0 1 0-36Zm0 8a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"/></svg>';
    const cameraActionIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    const cloudIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 8a5 5 0 0 1 0 10h-1m-5-9v10m0-10-3 3m3-3 3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const responsiblePhoto=key==='responsible';
    const uploadAction=responsiblePhoto?'':`<button class="document-upload-button camera-upload-button" type="button" data-camera-upload="${key}">${cloudIcon}Enviar arquivo</button>`;
    const fileInput=responsiblePhoto?'':`<input class="sr-only" type="file" accept="image/*" data-camera-file="${key}">`;
    const helperText=stored?'Já existe uma foto salva. Se precisar, faça outra pela câmera.':key==='document-attachment'?'Use a câmera para fotografar o documento.':responsiblePhoto?'Tire uma foto pela câmera frontal.':'Escolha uma imagem do aparelho ou tire uma foto agora.';
    return `<section class="camera-capture" data-camera="${key}" data-facing="${facing}">${key==='document'?documentIcon:cameraIcon}<h3>${title}</h3><p>${helperText}</p><video class="${responsiblePhoto?'camera-selfie-preview':''}" playsinline muted hidden></video><canvas hidden></canvas><img class="camera-preview" alt="Prévia da captura" ${cameraPhotos[key]?'':'hidden'} src="${cameraPhotos[key]||''}">${fileInput}<div class="camera-actions${responsiblePhoto?' camera-actions-single':''}${key==='document'?' camera-actions-stack':''}">${uploadAction}<button class="pink-camera-button" type="button" data-camera-start="${key}">${cameraActionIcon}Tirar foto</button><button class="camera-capture-button" type="button" data-camera-take="${key}" hidden>${cameraActionIcon}Capturar</button></div><span class="camera-status" aria-live="polite"></span></section>`;}
  function stopCamera(key){cameraStreams[key]?.getTracks().forEach(track=>track.stop());delete cameraStreams[key];}
  function stopAllCameras(){Object.keys(cameraStreams).forEach(stopCamera);}
  function getImageValidationDialog(){if(imageValidationDialog)return imageValidationDialog;imageValidationDialog=document.createElement('dialog');imageValidationDialog.className='image-validation-dialog';imageValidationDialog.setAttribute('aria-live','polite');imageValidationDialog.innerHTML='<div class="image-validation-content"><div class="image-validation-progress"><svg class="image-validation-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="image-validation-track" cx="50" cy="50" r="44"/><circle class="image-validation-progress-stroke" cx="50" cy="50" r="44"/></svg><svg class="image-validation-loupe" viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="20" r="12"/><path d="m29 29 11 11"/></svg><span class="image-validation-outcome" aria-hidden="true"></span></div><h2 class="image-validation-title">Validando foto</h2><p class="image-validation-message">Aguarde um instante.</p></div>';document.body.append(imageValidationDialog);return imageValidationDialog;}
  function verifyStudentImage(key,image){if(previewMode)return Promise.resolve({approved:true,feedback:'A imagem está pronta para continuar.'});return request(`/${token}/verify-photo`,{method:'POST',body:JSON.stringify({type:key,photoWebp:image})});}
  function showImageValidation(validationPromise){return new Promise(resolve=>{const dialog=getImageValidationDialog(),content=dialog.querySelector('.image-validation-content'),title=dialog.querySelector('.image-validation-title'),message=dialog.querySelector('.image-validation-message'),outcome=dialog.querySelector('.image-validation-outcome');content.classList.remove('is-validating','is-approved','is-rejected');void content.offsetWidth;content.classList.add('is-validating');outcome.innerHTML='';title.textContent='Validando foto';message.textContent='Aguarde um instante.';dialog.showModal();const minimumDuration=new Promise(done=>window.setTimeout(done,5000));Promise.all([Promise.resolve(validationPromise).catch(error=>({approved:false,feedback:error.message||'Não foi possível validar agora. Tente novamente.'})),minimumDuration]).then(([result])=>{const approved=result?.approved===true;content.classList.remove('is-validating');content.classList.add(approved?'is-approved':'is-rejected');outcome.innerHTML=approved?'<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="m23 51 18 18 37-40"/></svg>':'<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path d="m34 34 32 32m0-32L34 66"/></svg>';title.textContent=approved?'Foto aprovada':'Foto não aprovada';message.textContent=String(result?.feedback||(approved?'A imagem está pronta para continuar.':'Não foi possível validar esta imagem. Tente outra foto.'));window.setTimeout(()=>{dialog.close();resolve(approved);},1100);});});}
  function markPreviewPhoto(key){if(!previewMode)return;if(key==='document')state.student.hasDocumentPhoto=true;if(key==='responsible')state.student.hasResponsiblePhoto=true;}
  async function startCamera(key,button){
    const section=button.closest('[data-camera]'),video=section.querySelector('video'),capture=section.querySelector('[data-camera-take]'),status=section.querySelector('.camera-status');
    if(previewMode&&matchMedia('(pointer:fine)').matches){const approved=await showImageValidation(true);if(approved){markPreviewPhoto(key);status.textContent='Foto aprovada e pronta para continuar.';}return;}
    if(!navigator.mediaDevices?.getUserMedia){status.textContent='A câmera não está disponível neste navegador.';return;}
    try{stopCamera(key);const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:section.dataset.facing},width:{ideal:1600},height:{ideal:1200}}});cameraStreams[key]=stream;video.srcObject=stream;video.hidden=false;await video.play();const upload=section.querySelector('[data-camera-upload]');if(upload)upload.hidden=true;button.hidden=true;capture.hidden=false;status.textContent='Posicione a câmera e toque em “Capturar”.';}
    catch(error){status.textContent=error.name==='NotAllowedError'?'Permita o acesso à câmera para continuar.':'Não foi possível abrir a câmera neste dispositivo.';}
  }
  async function captureCamera(key,button){
    const section=button.closest('[data-camera]'),video=section.querySelector('video'),canvas=section.querySelector('canvas'),preview=section.querySelector('.camera-preview'),status=section.querySelector('.camera-status');
    if(!video.videoWidth){status.textContent='Aguarde a câmera abrir.';return;}
    let sx=0,sy=0,sw=video.videoWidth,sh=video.videoHeight,maxW=key==='responsible'?600:1400,maxH=key==='responsible'?600:1100;
    if(key==='responsible'){const side=Math.min(sw,sh);sx=(sw-side)/2;sy=(sh-side)/2;sw=sh=side;}
    const scale=Math.min(1,maxW/sw,maxH/sh);canvas.width=Math.round(sw*scale);canvas.height=Math.round(sh*scale);const context=canvas.getContext('2d');context.setTransform(1,0,0,1,0,0);if(key==='responsible'){context.translate(canvas.width,0);context.scale(-1,1);}context.drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));if(!blob){status.textContent='Não foi possível preparar a foto.';return;}
    cameraPhotos[key]=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
    if(key==='document-attachment'){
      uploadedDocuments.push({name:`Documento fotografado ${new Date().toLocaleDateString('pt-BR')}.webp`,mimeType:'image/webp',size:blob.size,data:String(cameraPhotos[key]).split(',')[1]});
      const list=root.querySelector('.document-upload-list');if(list)list.innerHTML=uploadedDocumentsMarkup();
    }
    preview.src=cameraPhotos[key];preview.hidden=false;video.hidden=true;button.hidden=true;section.querySelector('[data-camera-start]').hidden=false;const upload=section.querySelector('[data-camera-upload]');if(upload)upload.hidden=false;stopCamera(key);if(['document','responsible'].includes(key)){const approved=await showImageValidation(verifyStudentImage(key,cameraPhotos[key]));if(!approved){delete cameraPhotos[key];preview.hidden=true;status.textContent='A foto não foi aprovada. Tente outra imagem.';return;}markPreviewPhoto(key);status.textContent='Foto aprovada e pronta para continuar.';}else status.textContent='Foto pronta para salvar nesta etapa.';
  }
  async function uploadCameraPhoto(input){const file=input.files?.[0],section=input.closest('[data-camera]');if(!file||!section)return;const status=section.querySelector('.camera-status'),key=input.dataset.cameraFile;if(!file.type.startsWith('image/')){status.textContent='Escolha uma imagem para anexar.';if(['document','responsible'].includes(key))await showImageValidation(Promise.resolve({approved:false,feedback:'Envie uma imagem para continuar.'}));input.value='';return;}try{const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=reader.result;};reader.onerror=reject;reader.readAsDataURL(file);});const canvas=section.querySelector('canvas'),maxW=key==='responsible'?600:1400,maxH=key==='responsible'?600:1100,scale=Math.min(1,maxW/image.naturalWidth,maxH/image.naturalHeight);canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));if(!blob)throw new Error('Não foi possível preparar a imagem.');cameraPhotos[key]=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});const preview=section.querySelector('.camera-preview');preview.src=cameraPhotos[key];preview.hidden=false;if(['document','responsible'].includes(key)){const approved=await showImageValidation(verifyStudentImage(key,cameraPhotos[key]));if(!approved){delete cameraPhotos[key];preview.hidden=true;status.textContent='A foto não foi aprovada. Tente outra imagem.';return;}markPreviewPhoto(key);status.textContent='Foto aprovada e pronta para continuar.';}else status.textContent='Imagem pronta para salvar nesta etapa.';}catch{status.textContent='Não foi possível abrir esse arquivo. Escolha outra imagem.';if(['document','responsible'].includes(key))await showImageValidation(Promise.resolve({approved:false,feedback:'Não foi possível validar a foto. Tente novamente.'}));}finally{input.value='';}}
  function docMarkup(){return `<div class="document-fields">${[
    field('cpf','CPF da aluna (se possuir)',{placeholder:'Somente números ou pontuação'}),
    field('rg','RG da aluna (se possuir)',{placeholder:'Número do documento'})
  ].map(markup=>`<div class="document-field">${markup}</div>`).join('')}</div><div class="document-attachments"><h3>Envie o documento</h3><div class="document-attachment-actions"><label class="document-upload-button" for="registration-pdf-input"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 8a5 5 0 0 1 0 10h-1m-5-5v9m0-9-3 3m3-3 3 3"/></svg>Enviar arquivo PDF</label><input id="registration-pdf-input" class="sr-only" type="file" accept="application/pdf,.pdf" multiple><span class="document-upload-hint">Você pode anexar arquivos digitais em PDF.</span></div>${cameraCaptureMarkup('document-attachment','Ou fotografe o documento','environment',false)}<div class="document-upload-list" aria-live="polite">${uploadedDocumentsMarkup()}</div></div>`;}
  function authMarkup(){
    const saved=state.student.authorizations||{};
    const current=authorizations[authorizationCursor]||authorizations[authorizations.length-1];
    const progress=`<div class="authorization-progress" role="progressbar" aria-label="Progresso das autorizações" aria-valuemin="1" aria-valuemax="${authorizations.length}" aria-valuenow="${authorizationCursor+1}">${authorizations.map((item,index)=>`<span class="authorization-dot${typeof saved[item.key]?.decision==='boolean'?' is-complete':''}${index===authorizationCursor?' is-current':''}" aria-hidden="true"></span>`).join('')}</div>`;
    const decision=saved[current.key]?.decision;
    const choices=typeof decision==='boolean'?'':`<div class="authorization-buttons"><button class="primary-button authorization-allow-button" type="button" data-authorization="${current.key}" data-decision="true"><svg class="authorization-choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span>${current.allowLabel}</span></button>${current.required?'':`<button class="secondary-button authorization-decline-button" type="button" data-authorization="${current.key}" data-decision="false"><svg class="authorization-choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>${current.declineLabel}</span></button>`}</div>`;
    return `<article class="authorization-card">${progress}<h4>${authorizationTitleMarkup(current.title)}</h4><p>${current.text}</p>${choices}</article>`;
  }
  function advanceAuthorization(){const saved=state.student.authorizations||{},current=authorizations[authorizationCursor];if(typeof saved[current.key]?.decision!=='boolean'){showFeedbackModal('Confirme esta autorização antes de avançar.');return;}const next=authorizations.findIndex((item,index)=>index>authorizationCursor&&typeof saved[item.key]?.decision!=='boolean');if(next>=0){authorizationCursor=next;render();window.scrollTo({top:0,behavior:'smooth'});return;}if(allAuthorizationsDone())saveStep();}
  function render(){
    if(!state)return;
    if(!started()){root.innerHTML=introMarkup();startIntroAnimation();return;}
    if(progressModalOpen){root.innerHTML=stepProgressMarkup();return;}
    stopAllCameras();
    const studentFields=`<div class="step-fields">${field('studentName','Nome completo',{wide:true})}${field('birthDate','Data de nascimento',{type:'date'})}${field('age','Idade',{type:'number',placeholder:'Anos'})}${field('address','Endereço completo',{wide:true})}${field('city','Cidade')}${field('school','Escola onde estuda')}${field('schoolShift','Turno escolar',{type:'select',options:['Manhã','Tarde','Noite','Integral']})}${field('modality','Modalidade',{type:'select',options:['Ballet','Jazz','Ballet e Jazz']})}</div>`;
    const responsibleOne=`<div class="step-fields">${field('responsible1Name','Nome completo')}${field('responsible1Relationship','Grau de parentesco')}${field('responsible1Cpf','CPF')}${field('responsible1BirthDate','Data de nascimento',{type:'date'})}${field('responsible1Phone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('responsible1Email','E-mail',{type:'email'})}${field('responsible1Profession','Profissão')}</div>${cameraCaptureMarkup('document','Foto do RG ou Habilitação','environment',state.student.hasDocumentPhoto)}`;
    const responsibleTwo=secondResponsibleSkipped?'':`<div class="step-fields">${field('responsible2Name','Nome completo')}${field('responsible2Relationship','Grau de parentesco')}${field('responsible2Cpf','CPF')}${field('responsible2Phone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('responsible2Email','E-mail',{type:'email'})}${field('responsible2Profession','Profissão')}</div>`;
    const financeFields=`<div class="step-fields"><input type="hidden" name="financialResponsibleType" value="${esc(mergedValues().financialResponsibleType||'')}"><input type="hidden" name="paymentDayPreference" value="Dia 10">${field('financialResponsibleName','Responsável financeiro')}${field('financialRelationship','Grau de parentesco')}${field('financialCpf','CPF do responsável financeiro',{placeholder:'Se possuir'})}${field('financialPhone','Telefone / WhatsApp',{type:'tel',placeholder:'DDD + número'})}${field('billingEmail','E-mail para assuntos financeiros',{type:'email'})}${field('billingAddress','Endereço de cobrança',{wide:true})}</div>`;
    const healthFields=`<div class="step-fields">${field('allergies','Alergias',{type:'textarea',wide:true,placeholder:'Opcional — deixe em branco se não houver'})}${field('medicalRestrictions','Restrições médicas ou de movimento',{type:'textarea',wide:true})}${field('specialCare','Cuidados especiais',{type:'textarea',wide:true})}</div>`;
    const dateFields=`<div class="step-fields">${field('desiredStartDate','Data desejada para início das aulas',{type:'date'})}${field('importantDate','Outra data importante',{type:'date'})}${field('importantDateDescription','O que acontece nesta data',{wide:true})}${field('dateNotes','Observações sobre datas',{type:'textarea',wide:true})}</div><section class="legal-pillars"><h3>Confirmação da matrícula</h3><p>Revise estes pontos antes de finalizar:</p><ul><li><strong>Identidade:</strong> dados e fotos do responsável para conferência.</li><li><strong>Responsabilidade:</strong> confirmação de que você representa legalmente a aluna.</li><li><strong>Assinatura eletrônica:</strong> seu nome digitado registra a manifestação de vontade nesta ficha.</li><li><strong>Dados pessoais:</strong> as informações são usadas para cadastro, segurança e comunicação sobre as aulas. Você pode pedir acesso, correção ou exclusão à administração do Studio.</li><li><strong>Autorizações da aluna:</strong> participação, imagem, eventos e saída são avaliadas separadamente.</li></ul><label class="legal-consent"><input type="checkbox" name="privacyConsent" value="true" ${mergedValues().privacyConsent?'checked':''}><span>Como responsável legal, autorizo o uso dos dados desta ficha para organizar a matrícula, as aulas e os cuidados da aluna.</span></label>${field('signatureFullName','Digite seu nome completo para assinar eletronicamente',{wide:true,placeholder:'Igual ao nome do responsável 1'})}<label class="legal-consent"><input type="checkbox" name="signatureConsent" value="true" ${mergedValues().signatureConsent?'checked':''}><span>Confirmo que li as informações e assino eletronicamente esta ficha em nome da aluna.</span></label></section><h3 class="step-heading" style="margin-top:24px">Autorizações específicas da aluna</h3>${authMarkup()}`;
    const contentByStep={1:responsibleOne,2:responsibleTwo,3:cameraCaptureMarkup('responsible','Foto frontal do responsável 1','user',state.student.hasResponsiblePhoto),4:studentFields,5:financeFields,6:healthFields,7:docMarkup(),8:authMarkup()};
    const main=`<div class="registration-steps-heading"><img src="/admin/arabesque-studio-logo-white.png" alt="Arabesque Studio de Dança"></div>${navMarkup()}<section class="step-content"><h2 class="step-heading"><span class="step-heading-icon">${stepIconMarkup(currentStep-1)}</span><span>${esc(stepLabel(currentStep-1).replace(' / ',' '))}</span></h2><form id="step-form" novalidate>${contentByStep[currentStep]||''}</form><div class="step-actions">${currentStep>1?'<button class="secondary-button" type="button" data-action="previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Etapa anterior</span></button>':'<span></span>'}<button class="primary-button" type="button" data-action="next" ${busy?'disabled':''}><span>${busy?'Salvando…':currentStep===8?'Próximo':'Salvar e continuar'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div></section>`;
    if(Number(state.student.stepProgress||0)>=8&&allAuthorizationsDone()){
      stopAllCameras();
      if(!previewMode){try{localStorage.removeItem(draftKey);}catch{}}
      const finishTitle=previewMode?'Recebemos seus dados':'Tudo certo!';
      const finishMessage='Recebemos seus dados, entraremos em contato se precisarmos de algum detalhe';
      root.innerHTML=`<section class="contract-intro finish-screen" role="status"><div class="contract-intro-card finish-card"><h1>${finishTitle}</h1><svg class="finish-success-icon" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="43" fill="#f4def4"/><path d="M16 50 38 72 82 24" fill="none" stroke="#bd4384" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg><p>${finishMessage}</p></div></section>`;
      return;
    }
    root.innerHTML=main;
    if(currentStep===5){if(mergedValues().financialResponsibleType)financialChoiceMade=true;else if(!financialChoiceMade)openFinancialResponsiblePrompt();}
  }  function allAuthorizationsDone(){
    const saved=state?.student?.authorizations||{};
    return authorizations.every(item=>typeof saved[item.key]?.decision==='boolean');
  }
  function jumpToShortcutStep(step){
    if(!state||!started()||progressModalOpen||progressAdvancing||busy||step<1||step>steps.length)return;
    stopAllCameras();
    currentStep=step;
    render();
    window.scrollTo({top:0,behavior:'smooth'});
  }
  async function request(path,options={}){
    if(previewMode){
      const stepMatch=path.match(/^\/step\/(\d+)$/);
      const authorizationMatch=path.match(/^\/authorization\/(image|events|pickup)$/);
      const body=options.body?JSON.parse(options.body):{};
      if(stepMatch){
        const step=Number(stepMatch[1]),data=body.data||{},photos=body.photos||{};
        const nameWords=value=>String(value||'').trim().split(/\s+/).filter(Boolean).length;
        if(step===1&&nameWords(data.responsible1Name)<2)throw Object.assign(new Error('Informe o nome e sobrenome do responsável principal.'),{step:1});
        if(step===1&&String(data.responsible1Cpf||'').replace(/\D/g,'').length!==11)throw Object.assign(new Error('Informe o CPF do responsável principal com 11 números.'),{step:1});
        if(step===1&&(!normalizeDate(data.responsible1BirthDate)||new Date().getFullYear()-Number(normalizeDate(data.responsible1BirthDate).slice(0,4))<18))throw Object.assign(new Error('Informe uma data de nascimento válida para o responsável principal, com pelo menos 18 anos.'),{step:1});
        if(step===1&&String(data.responsible1Phone||'').replace(/\D/g,'').length<10)throw Object.assign(new Error('Informe um WhatsApp com pelo menos 10 números.'),{step:1});
        if(step===2&&!['yes','no'].includes(data.secondResponsibleChoice))throw Object.assign(new Error('Escolha se deseja adicionar um segundo responsável.'),{step:2});
        if(step===2&&(data.secondResponsibleChoice==='yes'||data.responsible2Name||data.responsible2Cpf)&&(nameWords(data.responsible2Name)<2||String(data.responsible2Cpf||'').replace(/\D/g,'').length!==11))throw Object.assign(new Error('Preencha nome completo e CPF do segundo responsável.'),{step:2});
        if(step===4&&nameWords(data.studentName)<2)throw Object.assign(new Error('Informe o nome e sobrenome da aluna.'),{step:4});
        if(step===4&&!['Ballet','Jazz','Ballet e Jazz'].includes(data.modality))throw Object.assign(new Error('Selecione uma modalidade para a aluna.'),{step:4});
        if(step===5&&nameWords(data.financialResponsibleName)<2)throw Object.assign(new Error('Informe quem ficará responsável pelo financeiro.'),{step:5});
        if(step===1&&!photos.document&&!state.student.hasDocumentPhoto)throw Object.assign(new Error('Faça a foto frontal do documento do responsável para continuar.'),{step:1});
        if(step===3&&!photos.responsible&&!state.student.hasResponsiblePhoto)throw Object.assign(new Error('Faça a foto frontal do responsável para continuar.'),{step:3});
        const registrationData=state.student.registrationData;
        if(step===7){const previous=registrationData.step7?.attachments||[],added=(body.attachments||[]).map(file=>({id:`local-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,name:file.name,mimeType:file.mimeType,size:file.size}));registrationData.step7={...(registrationData.step7||{}),...data,attachments:[...previous,...added]};uploadedDocuments=registrationData.step7.attachments;}
        else registrationData[`step${step}`]=data;
        if(step===1)Object.assign(state.student,{responsibleName:data.responsible1Name,phone:data.responsible1Phone});
        if(step===1&&photos.document)state.student.hasDocumentPhoto=true;
        if(step===3&&photos.responsible)state.student.hasResponsiblePhoto=true;
        if(step===4)Object.assign(state.student,{studentName:data.studentName,birthDate:data.birthDate,age:data.age,cpf:data.cpf,rg:data.rg,address:data.address,city:data.city,school:data.school,schoolShift:data.schoolShift,modality:data.modality});
        state.student.stepProgress=Math.max(Number(state.student.stepProgress||0),step);
        return {success:true,stepProgress:state.student.stepProgress,...(step===7?{attachments:registrationData.step7.attachments}: {})};
      }
      if(authorizationMatch){
        const key=authorizationMatch[1],decision=body.decision;
        if(typeof decision!=='boolean'||body.legalConfirmation!==true)throw new Error('Confirme a responsabilidade legal.');
        const registration=state.student.registrationData||{},step1=registration.step1||{},step2=registration.step2||{},step4=registration.step4||{},step5=registration.step5||{};
        const nameWords=value=>String(value||'').trim().split(/\s+/).filter(Boolean).length;
        let missing=null;
        if(nameWords(step1.responsible1Name)<2||String(step1.responsible1Cpf||'').replace(/\D/g,'').length!==11||!normalizeDate(step1.responsible1BirthDate)||String(step1.responsible1Phone||'').replace(/\D/g,'').length<10||!state.student.hasDocumentPhoto)missing={step:1,error:'Complete os dados obrigatórios e a foto do documento do responsável principal.'};
        else if(!['yes','no'].includes(step2.secondResponsibleChoice))missing={step:2,error:'Escolha se deseja adicionar um segundo responsável.'};
        else if((step2.secondResponsibleChoice==='yes'||step2.responsible2Name||step2.responsible2Cpf)&&(nameWords(step2.responsible2Name)<2||String(step2.responsible2Cpf||'').replace(/\D/g,'').length!==11))missing={step:2,error:'Complete o nome e CPF do segundo responsável.'};
        else if(!state.student.hasResponsiblePhoto)missing={step:3,error:'Faça a foto frontal do responsável.'};
        else if(nameWords(step4.studentName)<2||!['Ballet','Jazz','Ballet e Jazz'].includes(step4.modality))missing={step:4,error:'Complete o nome e a modalidade da aluna.'};
        else if(nameWords(step5.financialResponsibleName)<2)missing={step:5,error:'Informe quem ficará responsável pelo financeiro.'};
        if(missing)throw Object.assign(new Error(missing.error),{step:missing.step});
        state.student.authorizations[key]={decision,legalConfirmation:true,confirmedAt:new Date().toISOString()};
        return {success:true,authorizations:state.student.authorizations};
      }
      throw new Error('A etapa local não foi reconhecida.');
    }
    const response=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})},cache:'no-store'});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){const error=new Error(data.error||'Não foi possível concluir agora.');error.step=Number(data.step)||0;throw error;}
    return data;
  }
  async function load(){
    if(previewMode){
      state={student:{id:'ficha-de-teste-local',studentName:'Aluna de teste',className:'Turma de teste',responsibleName:'',phone:'',registrationData:{},authorizations:{},stepProgress:0,hasDocumentPhoto:false,hasResponsiblePhoto:false}};
      uploadedDocuments=[];currentStep=1;
      restoreAuthorizationCursor();
      const badge=document.querySelector('.private-badge');if(badge)badge.textContent='Teste local · sem envio';
      render();return;
    }
    if(!token){showError('Link incompleto','Abra o endereço individual enviado pelo Arabesque.');return;}
    try{
      const data=await request(`/${token}`);
      state={student:data.student};
      const draft=readDraft();state.student.registrationData=state.student.registrationData||{};
      for(let number=1;number<=8;number++)if(draft.steps?.[`step${number}`])state.student.registrationData[`step${number}`]={...(state.student.registrationData[`step${number}`]||{}),...draft.steps[`step${number}`]};
      restoreSecondResponsibleChoice();
      restoreAuthorizationCursor();
      uploadedDocuments=Array.isArray(state.student.registrationData.step7?.attachments)?state.student.registrationData.step7.attachments.map(item=>({id:item.id,name:item.name,mimeType:item.mimeType,size:item.size})):[];
      currentStep=Math.min(Number(data.student.stepProgress||0)+1,8);
      if(data.student.stepProgress>=8&&!allAuthorizationsDone())currentStep=8;
      const enterSecondResponsibleTransition=currentStep===2&&(!secondResponsibleChoiceMade||secondResponsibleSkipped);
      if(enterSecondResponsibleTransition){lastCompletedStep=1;progressModalOpen=true;}
      render();
      if(currentStep===8&&!allAuthorizationsDone())openAuthorizationIntro();
    }catch(error){showError('Não foi possível abrir a ficha',error.message);}
  }
  function showError(title,message){root.innerHTML=`<div class="error-state"><p class="eyebrow">ARABESQUE STUDIO DE DANÇA</p><h2>${esc(title)}</h2><p>${esc(message)}</p><p class="field-help">Peça ao Studio um novo link individual para continuar.</p></div>`;}
  function showToast(message){let node=document.querySelector('.page-toast');if(!node){node=document.createElement('div');node.className='page-toast';document.body.append(node);}node.textContent=message;node.classList.add('show');setTimeout(()=>node.classList.remove('show'),2600);}
  function showFeedbackModal(message,onAcknowledge=null){let dialog=document.getElementById('registration-feedback-modal');if(!dialog){dialog=document.createElement('dialog');dialog.id='registration-feedback-modal';dialog.className='confirmation-modal';dialog.innerHTML='<button class="modal-close" type="button" aria-label="Fechar">×</button><p class="modal-eyebrow">CADASTRO</p><h2>Não foi possível avançar</h2><p class="feedback-modal-message"></p><button class="primary-button" type="button">Entendi</button>';document.body.append(dialog);dialog._onAcknowledge=null;dialog.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{dialog.close();const callback=dialog._onAcknowledge;dialog._onAcknowledge=null;callback?.();}));dialog.addEventListener('click',event=>{if(event.target===dialog){dialog.close();const callback=dialog._onAcknowledge;dialog._onAcknowledge=null;callback?.();}});}dialog._onAcknowledge=onAcknowledge;dialog.querySelector('.feedback-modal-message').textContent=message;dialog.showModal();}
  function setAgeFromBirthDate(form){const birth=normalizeDate(form.elements.birthDate?.value),age=form.elements.age;if(!birth||!age)return;const date=new Date(`${birth}T12:00:00`),now=new Date();let years=now.getFullYear()-date.getFullYear();if(now.getMonth()<date.getMonth()||(now.getMonth()===date.getMonth()&&now.getDate()<date.getDate()))years--;if(years>=1&&years<=99)age.value=years;}
  function registrationFlowDialog(id,html){let dialog=document.getElementById(id);if(!dialog){dialog=document.createElement('dialog');dialog.id=id;dialog.className='registration-flow-modal';dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});document.body.append(dialog);}dialog.innerHTML=html;dialog.querySelector('[data-flow-close]')?.addEventListener('click',()=>dialog.close());return dialog;}
  function openHealthNotesPrompt(){
    const prior=String(mergedValues().healthNotes||'');
    const dialog=registrationFlowDialog('health-notes-prompt',`<button class="flow-modal-close" type="button" data-flow-close aria-label="Fechar">×</button><span class="flow-modal-step-icon">${stepIconMarkup(5)}</span><h2>Existe alguma informação sobre a saúde ou o desenvolvimento da bailarina que você considera importante que nossas professoras saibam?</h2><div class="flow-modal-options"><button class="primary-button" type="button" data-health-none>Sem questões adicionais</button><button class="secondary-button" type="button" data-health-yes>Sim, quero informar!</button></div><label class="flow-modal-input" hidden><span>Qual informação você gostaria de compartilhar?</span><textarea placeholder="Escreva aqui"></textarea></label><p class="flow-modal-error" hidden>Escreva uma informação ou escolha “Sem questões adicionais”.</p><button class="primary-button flow-modal-continue" type="button" data-health-continue hidden>Continuar</button>`);
    const options=dialog.querySelector('.flow-modal-options'),inputWrap=dialog.querySelector('.flow-modal-input'),input=dialog.querySelector('textarea'),continueButton=dialog.querySelector('[data-health-continue]'),error=dialog.querySelector('.flow-modal-error');
    dialog.querySelector('[data-health-none]').addEventListener('click',()=>{healthStepDetails={healthNotes:'Sem questões adicionais'};dialog.close();openMedicationPrompt();});
    dialog.querySelector('[data-health-yes]').addEventListener('click',()=>{options.hidden=true;inputWrap.hidden=false;continueButton.hidden=false;input.value=prior&&prior!=='Sem questões adicionais'?prior:'';input.focus();});
    continueButton.addEventListener('click',()=>{const value=input.value.trim();if(!value){error.hidden=false;input.focus();return;}healthStepDetails={healthNotes:value};dialog.close();openMedicationPrompt();});
    dialog.showModal();
  }
  function openMedicationPrompt(){
    const prior=String(mergedValues().medications||'');
    const dialog=registrationFlowDialog('health-medication-prompt',`<button class="flow-modal-close" type="button" data-flow-close aria-label="Fechar">×</button><span class="flow-modal-step-icon">${stepIconMarkup(5)}</span><h2>Ela usa algum medicamento?</h2><div class="flow-modal-options"><button class="primary-button" type="button" data-medication-none>Não usa medicamentos</button><button class="secondary-button" type="button" data-medication-yes>Sim, quero informar</button></div><label class="flow-modal-input" hidden><span>Quais medicamentos e como devem ser informados às professoras?</span><textarea placeholder="Escreva aqui"></textarea></label><p class="flow-modal-error" hidden>Informe o medicamento ou escolha “Não usa medicamentos”.</p><button class="primary-button flow-modal-continue" type="button" data-medication-continue hidden>Continuar</button>`);
    const options=dialog.querySelector('.flow-modal-options'),inputWrap=dialog.querySelector('.flow-modal-input'),input=dialog.querySelector('textarea'),continueButton=dialog.querySelector('[data-medication-continue]'),error=dialog.querySelector('.flow-modal-error');
    const finish=value=>{healthStepDetails={...healthStepDetails,medications:value};dialog.close();saveStep();};
    dialog.querySelector('[data-medication-none]').addEventListener('click',()=>finish('Não usa medicamentos'));
    dialog.querySelector('[data-medication-yes]').addEventListener('click',()=>{options.hidden=true;inputWrap.hidden=false;continueButton.hidden=false;input.value=prior&&prior!=='Não usa medicamentos'?prior:'';input.focus();});
    continueButton.addEventListener('click',()=>{const value=input.value.trim();if(!value){error.hidden=false;input.focus();return;}finish(value);});
    dialog.showModal();
  }
  function openFinancialResponsiblePrompt(){
    const people=mergedValues(), responsible1Name=String(people.responsible1Name||'').trim(), responsible2Name=String(people.responsible2Name||'').trim();
    const secondResponsibleChoice=responsible2Name?`<button class="secondary-button" type="button" data-financial-choice="responsible2">${esc(responsible2Name)}</button>`:'';
    const dialog=registrationFlowDialog('financial-responsible-prompt',`<button class="flow-modal-close" type="button" data-flow-close aria-label="Fechar">×</button><span class="flow-modal-step-icon">${stepIconMarkup(4)}</span><h2>Quem fica responsável pelo financeiro?</h2><p>Se escolher um responsável já cadastrado, os dados disponíveis serão preenchidos automaticamente.</p><div class="flow-modal-options"><button class="primary-button" type="button" data-financial-choice="responsible1">${esc(responsible1Name||'Responsável principal')}</button>${secondResponsibleChoice}<button class="secondary-button" type="button" data-financial-choice="other">Outro</button></div>`);
    dialog.querySelectorAll('[data-financial-choice]').forEach(button=>button.addEventListener('click',()=>{
      const choice=button.dataset.financialChoice,form=root.querySelector('#step-form'),all=mergedValues(),source=choice==='responsible1'?{name:all.responsible1Name,relationship:all.responsible1Relationship,cpf:all.responsible1Cpf,phone:all.responsible1Phone,email:all.responsible1Email}:choice==='responsible2'?{name:all.responsible2Name,relationship:all.responsible2Relationship,cpf:all.responsible2Cpf,phone:all.responsible2Phone,email:all.responsible2Email}:{};
      const values={financialResponsibleType:choice,financialResponsibleName:source.name||'',financialRelationship:source.relationship||'',financialCpf:source.cpf||'',financialPhone:source.phone||'',billingEmail:source.email||'',billingAddress:choice==='other'?'':all.address||''};
      Object.entries(values).forEach(([name,value])=>{const input=form?.elements.namedItem(name);if(input)input.value=value;});
      const day=form?.elements.namedItem('paymentDayPreference');if(day)day.value='Dia 10';
      state.student.registrationData=state.student.registrationData||{};state.student.registrationData.step5={...(state.student.registrationData.step5||{}),...values,paymentDayPreference:'Dia 10'};
      financialChoiceMade=true;saveDraftStep(5,formValues(form));dialog.close();
    }));
    dialog.showModal();
  }
  async function saveStep(){
    if(busy)return;
    const form=document.getElementById('step-form');
    if(currentStep===4)setAgeFromBirthDate(form);
    const validationMessage=validateFormFields(form,{requireSecondResponsible:currentStep===2&&secondResponsibleRequired});if(validationMessage){showFeedbackModal(validationMessage);return;}
    if(currentStep===8&&!allAuthorizationsDone()){showFeedbackModal('Revise as três autorizações antes de avançar.');return;}
    stopAllCameras();busy=true;render();
    try{
      const data=formValues(form);if(currentStep===6)Object.assign(data,healthStepDetails);
      if(currentStep===2&&secondResponsibleChoiceMade)data.secondResponsibleChoice=secondResponsibleRequired?'yes':'no';
      saveDraftStep(currentStep,data);
      state.student.registrationData=state.student.registrationData||{};
      state.student.registrationData[`step${currentStep}`]={...(state.student.registrationData[`step${currentStep}`]||{}),...data};
      const photos={};if(currentStep===1&&cameraPhotos.document)photos.document=cameraPhotos.document;if(currentStep===3&&cameraPhotos.responsible)photos.responsible=cameraPhotos.responsible;
      const attachments=currentStep===7?uploadedDocuments.filter(item=>item.data):[];
      const stepPath=previewMode?`/step/${currentStep}`:`/${token}/step/${currentStep}`;
      const result=await request(stepPath,{method:'PUT',body:JSON.stringify({data,photos,...(currentStep===7?{attachments}:{})})});
      stopAllCameras();
      state.student.registrationData=state.student.registrationData||{};
      state.student.registrationData[`step${currentStep}`]=data;
      if(currentStep===7&&Array.isArray(result.attachments)){state.student.registrationData.step7.attachments=result.attachments;uploadedDocuments=result.attachments.map(item=>({id:item.id,name:item.name,mimeType:item.mimeType,size:item.size}));}
      state.student.stepProgress=result.stepProgress;
      if(currentStep===1)Object.assign(state.student,{responsibleName:data.responsible1Name,phone:data.responsible1Phone});
      if(currentStep===1&&photos.document)state.student.hasDocumentPhoto=true;
      if(currentStep===3&&photos.responsible)state.student.hasResponsiblePhoto=true;
      if(currentStep===4){Object.assign(state.student,{studentName:data.studentName,birthDate:data.birthDate,age:data.birthDate?Number(data.age||state.student.age):data.age,address:data.address,city:data.city,school:data.school,schoolShift:data.schoolShift,modality:data.modality});}
      lastCompletedStep=currentStep;progressModalOpen=!(currentStep===8&&allAuthorizationsDone());render();window.scrollTo({top:0,behavior:'smooth'});
    }catch(error){busy=false;render();showFeedbackModal(error.message||'Não foi possível salvar esta etapa. Seus dados continuam preenchidos para você tentar novamente.',error.step?()=>{currentStep=Math.max(1,Math.min(8,error.step));progressModalOpen=false;render();window.scrollTo({top:0,behavior:'smooth'});}:null);}
    finally{busy=false;}
  }
  async function saveAuthorization(key,decision){
    try{
      const authPath=previewMode?`/authorization/${key}`:`/${token}/authorization/${key}`;
      const data=await request(authPath,{method:'PUT',body:JSON.stringify({decision,legalConfirmation:true})});
      state.student.authorizations=data.authorizations;
      modal.close();pendingAuthorization=null;legalCheck.checked=false;legalConfirmButton.disabled=true;
      if(allAuthorizationsDone()&&Number(state.student.stepProgress)>=8){lastCompletedStep=8;progressModalOpen=false;currentStep=8;render();window.scrollTo({top:0,behavior:'smooth'});return;}
      advanceAuthorization();
    }catch(error){if(modal.open)modal.close();pendingAuthorization=null;legalCheck.checked=false;legalConfirmButton.disabled=true;showFeedbackModal(error.message||'Não foi possível registrar a decisão.',error.step?()=>{currentStep=Math.max(1,Math.min(8,error.step));progressModalOpen=false;render();window.scrollTo({top:0,behavior:'smooth'});}:null);}
  }
  function openAuthorizationConfirmation(key,decision){
    pendingAuthorization={key,decision};
    const item=authorizations.find(value=>value.key===key);
    document.getElementById('legal-title').textContent=decision?'Confirmar autorização':'Registrar que não autoriza';
    document.getElementById('legal-description').textContent=decision?`Você está autorizando: ${item.title}.`:`Você está recusando: ${item.title}.`;
    legalCheck.checked=false;legalConfirmButton.disabled=true;legalConfirmButton.textContent=decision?'Confirmar autorização':'Confirmar decisão';
    if(typeof modal.showModal==='function')modal.showModal();
  }
  function openAuthorizationDeclinePrompt(key){
    let dialog=document.getElementById('authorization-decline-modal');
    if(!dialog){dialog=document.createElement('dialog');dialog.id='authorization-decline-modal';dialog.className='confirmation-modal authorization-decline-modal';dialog.innerHTML='<button class="modal-close" type="button" aria-label="Fechar">×</button><h2>Deseja considerar?</h2><p class="authorization-decline-copy">Aceitar essa opção pode comprometer parte da experiência da sua bailarina. Trabalhamos com total ética e proteção de dados :)</p><label class="legal-check"><input class="authorization-decline-check" type="checkbox"><span>Entendo que sou responsável legal e confirmo que as informações são verdadeiras.</span></label><div class="authorization-decline-actions"><button class="primary-button" type="button" data-decline-choice="authorize" disabled>Tudo bem, autorizar :)</button><button class="secondary-button authorization-keep-button" type="button" data-decline-choice="keep" disabled>Manter minha decisão</button></div>';document.body.append(dialog);dialog.addEventListener('cancel',event=>event.preventDefault());dialog.querySelector('.modal-close').addEventListener('click',()=>dialog.close());const check=dialog.querySelector('.authorization-decline-check'),authorizeButton=dialog.querySelector('[data-decline-choice="authorize"]'),keepButton=dialog.querySelector('[data-decline-choice="keep"]');check.addEventListener('change',()=>{authorizeButton.disabled=keepButton.disabled=!check.checked;});authorizeButton.addEventListener('click',()=>{if(authorizeButton.disabled)return;const selectedKey=dialog.dataset.authorization;dialog.close();saveAuthorization(selectedKey,true);});keepButton.addEventListener('click',()=>{if(keepButton.disabled)return;const selectedKey=dialog.dataset.authorization;dialog.close();saveAuthorization(selectedKey,false);});dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});}
    dialog.dataset.authorization=key;dialog.showModal();
  }
  function openAuthorizationIntro(){
    if(authorizationIntroAcknowledged)return;
    let dialog=document.getElementById('authorization-intro-modal');
    if(!dialog){dialog=document.createElement('dialog');dialog.id='authorization-intro-modal';dialog.className='confirmation-modal authorization-intro-modal';dialog.innerHTML='<div class="authorization-intro-heading"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1.7 20h20.6L12 2Zm0 5.2c.55 0 1 .45 1 1v5.2a1 1 0 0 1-2 0V8.2c0-.55.45-1 1-1Zm0 10.3a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg><h2>Importante</h2></div><p class="authorization-intro-copy">Você verá três autorizações, uma de cada vez. Leia cada parte com atenção e escolha a opção que representa sua decisão.</p><button class="primary-button authorization-intro-continue" type="button" disabled>Continuar em 5s</button>';document.body.append(dialog);dialog.addEventListener('cancel',event=>event.preventDefault());dialog.querySelector('.authorization-intro-continue').addEventListener('click',()=>{const button=dialog.querySelector('.authorization-intro-continue');if(button.disabled)return;authorizationIntroAcknowledged=true;if(authorizationIntroTimer)window.clearInterval(authorizationIntroTimer);authorizationIntroTimer=null;dialog.close();if(progressModalOpen)advanceProgressToStep(8);else render();});}
    if(dialog.open)return;
    const button=dialog.querySelector('.authorization-intro-continue');let remaining=5;button.disabled=true;button.textContent=`Continuar em ${remaining}s`;dialog.showModal();if(authorizationIntroTimer)window.clearInterval(authorizationIntroTimer);authorizationIntroTimer=window.setInterval(()=>{remaining--;button.textContent=remaining>0?`Continuar em ${remaining}s`:'Continuar';button.disabled=remaining>0;if(remaining<=0){window.clearInterval(authorizationIntroTimer);authorizationIntroTimer=null;}},1000);
  }
  function advanceProgressToStep(nextStep){if(progressAdvancing)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(progressModalOpen&&!reduced){progressAdvancing=true;root.querySelector('.step-progress-screen')?.classList.add('is-dissolving');window.setTimeout(()=>{const spokenLabel=stepLabel(nextStep-1).replace(' / ',' ');root.innerHTML=`<section class="step-transition-screen" role="status"><div class="step-transition-content"><span class="step-transition-icon">${stepIconMarkup(nextStep-1)}</span><h1 aria-label="${esc(spokenLabel)}">${stepTransitionLabelMarkup(nextStep-1)}</h1></div></section>`;window.setTimeout(()=>{progressModalOpen=false;currentStep=nextStep;progressAdvancing=false;render();window.scrollTo({top:0,behavior:'smooth'});},3000);},1000);return;}progressModalOpen=false;currentStep=nextStep;render();window.scrollTo({top:0,behavior:'smooth'});}
  async function skipSecondResponsibleStep(){if(progressAdvancing)return;progressAdvancing=true;const path=previewMode?'/step/2':`/${token}/step/2`;try{const result=await request(path,{method:'PUT',body:JSON.stringify({data:{secondResponsibleChoice:'no',skipSecondResponsible:true},photos:{},skip:true})});state.student.registrationData=state.student.registrationData||{};state.student.registrationData.step2={secondResponsibleChoice:'no',skipSecondResponsible:true};state.student.stepProgress=result.stepProgress;lastCompletedStep=2;progressModalOpen=true;render();}catch(error){showFeedbackModal(error.message||'Não foi possível registrar o avanço.');}finally{progressAdvancing=false;}}
  function openSecondResponsiblePrompt(){let dialog=document.getElementById('second-responsible-prompt');if(!dialog){dialog=document.createElement('dialog');dialog.id='second-responsible-prompt';dialog.className='confirmation-modal';dialog.innerHTML='<p class="modal-eyebrow">RESPONSÁVEL 2 · OPCIONAL</p><h2>Quer adicionar um segundo responsável?</h2><p>Você pode preencher os dados agora ou seguir sem adicionar outra pessoa.</p><div class="prompt-actions"><button class="primary-button" type="button" data-second-responsible="yes">Sim, adicionar</button><button class="primary-button prompt-no-button" type="button" data-second-responsible="no">Não continuar</button></div>';document.body.append(dialog);dialog.querySelector('[data-second-responsible="no"]').addEventListener('click',()=>{dialog.close();secondResponsibleRequired=false;secondResponsibleSkipped=true;secondResponsibleChoiceMade=true;state.student.registrationData=state.student.registrationData||{};state.student.registrationData.step1={...(state.student.registrationData.step1||{}),secondResponsibleChoice:'no'};saveDraftStep(1,state.student.registrationData.step1);skipSecondResponsibleStep();});dialog.querySelector('[data-second-responsible="yes"]').addEventListener('click',()=>{dialog.close();secondResponsibleRequired=true;secondResponsibleSkipped=false;secondResponsibleChoiceMade=true;state.student.registrationData=state.student.registrationData||{};state.student.registrationData.step1={...(state.student.registrationData.step1||{}),secondResponsibleChoice:'yes'};saveDraftStep(1,state.student.registrationData.step1);advanceProgressToStep(2);});dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});}dialog.showModal();}
  root.addEventListener('click',event=>{
    const nav=event.target.closest('[data-step]');
    if(nav){const step=Number(nav.dataset.step);if(previewMode||step<=Number(state.student.stepProgress||0)+1){currentStep=step;render();window.scrollTo({top:0,behavior:'smooth'});}return;}
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.action==='previous'){currentStep=Math.max(1,currentStep-1);render();window.scrollTo({top:0,behavior:'smooth'});}
    else if(button.dataset.action==='next'){if(currentStep===8)advanceAuthorization();else if(currentStep===5&&!financialChoiceMade)openFinancialResponsiblePrompt();else if(currentStep===6)openHealthNotesPrompt();else saveStep();}
      else if(button.dataset.action==='start-contract'){if(previewMode)previewStarted=true;else{try{localStorage.setItem(startedKey,'1');}catch{}}render();}
    else if(button.dataset.action==='continue-after-progress'){if(progressAdvancing)return;const nextStep=lastCompletedStep<8?lastCompletedStep+1:8;if(nextStep===2&&!secondResponsibleChoiceMade){openSecondResponsiblePrompt();return;}if(nextStep===2&&secondResponsibleSkipped){skipSecondResponsibleStep();return;}if(nextStep===8&&!allAuthorizationsDone()&&!authorizationIntroAcknowledged){openAuthorizationIntro();return;}advanceProgressToStep(nextStep);}
    else if(button.dataset.cameraUpload){button.closest('[data-camera]')?.querySelector('[data-camera-file]')?.click();}
    else if(button.dataset.cameraStart)startCamera(button.dataset.cameraStart,button);
    else if(button.dataset.cameraTake)captureCamera(button.dataset.cameraTake,button);
    else if(button.dataset.authorization){if(button.dataset.decision==='true')openAuthorizationConfirmation(button.dataset.authorization,true);else openAuthorizationDeclinePrompt(button.dataset.authorization);}
  });
  document.addEventListener('keydown',event=>{
    if(!matchMedia('(hover: hover) and (pointer: fine)').matches||event.isComposing||event.altKey||event.metaKey)return;
    const target=event.target;
    if(target instanceof Element&&target.closest('input,textarea,select,[contenteditable="true"],dialog[open]')){stepShortcutStartedAt=0;return;}
    if(event.key.toLowerCase()==='c'&&!event.ctrlKey&&!event.shiftKey){stepShortcutStartedAt=Date.now();return;}
    const digit=Number(event.key);
    if(stepShortcutStartedAt&&Date.now()-stepShortcutStartedAt<=2000&&Number.isInteger(digit)&&digit>=1&&digit<=steps.length){event.preventDefault();stepShortcutStartedAt=0;jumpToShortcutStep(digit);return;}
    stepShortcutStartedAt=0;
  });
  root.addEventListener('input',event=>{if(event.target.matches('[data-date-input]')){const digits=event.target.value.replace(/\D/g,'').slice(0,8);event.target.value=digits.length>4?`${digits.slice(0,2)}/${digits.slice(2,4)}/${digits.slice(4)}`:digits.length>2?`${digits.slice(0,2)}/${digits.slice(2)}`:digits;}if(event.target.name==='birthDate')setAgeFromBirthDate(event.target.form);if(event.target.form?.id==='step-form'&&state){event.target.closest('.public-field')?.classList.remove('is-saved','is-invalid');saveDraftStep(currentStep,formValues(event.target.form));}});
  root.addEventListener('focusout',event=>{if(event.target.form?.id==='step-form'&&event.target.name)updateFieldStatus(event.target,{requireSecondResponsible:currentStep===2&&secondResponsibleRequired});});
  root.addEventListener('change',async event=>{
    if(event.target.form?.id==='step-form'&&state&&event.target.id!=='registration-pdf-input')saveDraftStep(currentStep,formValues(event.target.form));
    if(event.target.matches('[data-camera-file]')){await uploadCameraPhoto(event.target);return;}
    if(event.target.id!=='registration-pdf-input')return;
    const files=Array.from(event.target.files||[]);
    for(const file of files){
      if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){showToast('Selecione um arquivo PDF.');continue;}
      if(file.size>8*1024*1024){showToast('Cada PDF pode ter no máximo 8 MB.');continue;}
      try{const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});uploadedDocuments.push({name:file.name,mimeType:'application/pdf',size:file.size,data:String(dataUrl).split(',')[1]});}
      catch{showToast(`Não foi possível ler ${file.name}.`);}
    }
    event.target.value='';const list=root.querySelector('.document-upload-list');if(list)list.innerHTML=uploadedDocumentsMarkup();
  });
  legalCheck.addEventListener('change',()=>{legalConfirmButton.disabled=!legalCheck.checked;});
  legalConfirmButton.addEventListener('click',()=>{if(pendingAuthorization&&legalCheck.checked)saveAuthorization(pendingAuthorization.key,pendingAuthorization.decision);});
  document.getElementById('legal-close').addEventListener('click',()=>{modal.close();pendingAuthorization=null;});
  modal.addEventListener('click',event=>{if(event.target===modal){modal.close();pendingAuthorization=null;}});
  load();
})();
