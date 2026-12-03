'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=n=>`<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const benefits=[['01-mensalidade-protegida.svg','Mensalidade protegida','Continue em 2027 com a mensalidade no mesmo valor de 2026.'],['02-planejamento-familia.svg','Planejamento para a família','Há possibilidade de parcelamento no cartão; a equipe confirma as condições.'],['03-mais-tranquilidade.svg','Mais tranquilidade','Possibilidade de trancamento por até um mês, conforme as condições do plano.'],['04-continuidade-artistica.svg','Continuidade artística','Mais um ano de aprendizado, evolução e experiências através da dança.'],['05-historia-que-continua.svg','Uma história que continua','Ballet, Jazz ou as duas modalidades para seguir dançando com o Arabesque.']];
const experiences=['Aulas de Ballet e Jazz','Desenvolvimento artístico através da dança','Acompanhamento da equipe do Studio','Atividades e experiências especiais','Um novo ano para aprender, crescer e sonhar'];
const faqs=[['Quem pode participar?','O Plano TOP 2027 é uma campanha de rematrícula para alunas atuais do Studio Arabesque.'],['Qual é a condição do plano?','A proposta mantém em 2027 o valor da mensalidade de 2026, de fevereiro a dezembro.'],['Quais modalidades estão incluídas?','Ballet, Jazz ou ambas.'],['É possível parcelar?','Há possibilidade de parcelamento no cartão. O número de parcelas e as condições são apresentados pela equipe.'],['Posso pausar ou cancelar?','A proposta prevê possibilidade de trancamento por até um mês. Regras detalhadas de trancamento, cancelamento e devolução devem ser confirmadas com a equipe antes da contratação.'],['O cadastro confirma a rematrícula?','Não. Ele apenas solicita contato da equipe. Não confirma vaga, contratação ou pagamento.']];
$('#benefitGrid').innerHTML=benefits.map(([icon,t,p])=>`<article class="benefit-card scroll-reveal"><div class="benefit-copy"><h3>${t}</h3><img class="benefit-icon" src="/assets/benefit-icons/${icon}" alt="" aria-hidden="true"><p>${p}</p></div></article>`).join('');
$('#experienceList').innerHTML=experiences.map(t=>`<div class="experience-item">${ico('check')}<span>${t}</span></div>`).join('');
$('#faqList').innerHTML=faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
const experienceCarousel=$('#experienceCarousel');
if(experienceCarousel&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
 const slides=[...experienceCarousel.querySelectorAll('.experience-slide')];
 let activeSlide=0;
 const updateExperienceSlides=()=>slides.forEach((slide,index)=>{slide.classList.toggle('is-active',index===activeSlide);slide.classList.toggle('is-prev',index===(activeSlide-1+slides.length)%slides.length);slide.classList.toggle('is-next',index===(activeSlide+1)%slides.length)});
 updateExperienceSlides();
 if(slides.length>1)window.setInterval(()=>{activeSlide=(activeSlide+1)%slides.length;updateExperienceSlides()},2200);
}if('IntersectionObserver'in window){
 const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-revealed');revealObserver.unobserve(entry.target);}}),{threshold:.12,rootMargin:'0px 0px -5% 0px'});
 const revealTargets=new Set($$('.scroll-reveal'));
 $$('.reveal-stagger').forEach(parent=>[...parent.children].forEach((element,index)=>{element.classList.add('scroll-reveal');element.style.setProperty('--reveal-delay',`${index*110}ms`);revealTargets.add(element);}));
 $$('.benefit-card').forEach((element,index)=>element.style.setProperty('--reveal-delay',`${Math.min(index,4)*85}ms`));
 revealTargets.forEach(element=>revealObserver.observe(element));
}else{$$('.scroll-reveal,.reveal-stagger>*').forEach(element=>element.classList.add('is-revealed'));}
const modes=['Ballet','Jazz','Ballet e Jazz'], wizard=$('#wizard'), duplicateModal=$('#duplicate-registration-modal'), steps=[
{icon:'heart',title:'Vamos continuar essa linda história?',text:'A proposta do Plano TOP 2027 mantém a mensalidade no valor de 2026 para alunas atuais. Vamos solicitar um contato da equipe?'},
{icon:'star',title:'Como você quer começar?',text:'Escolha uma opção para continuar o mesmo cadastro do Plano TOP 2027.',key:'entryType'},
{icon:'user',title:'Quem está com a gente nessa jornada?',text:'Informe o nome da mãe, pai ou responsável legal.',key:'responsible',label:'Nome do responsável',placeholder:'Seu nome completo',type:'text'},
{icon:'star',title:'Qual é o nome da bailarina?',text:'Assim a equipe pode preparar um atendimento cuidadoso.',key:'student',label:'Nome da aluna',placeholder:'Nome completo',type:'text'},
{icon:'calendar',title:'Quantos anos ela tem?',text:'Esta informação ajuda a equipe no atendimento.',key:'age',label:'Idade da aluna',placeholder:'Ex.: 8',type:'number'},
{icon:'music',title:'Qual modalidade ela pratica?',text:'Escolha Ballet, Jazz ou as duas modalidades.',key:'modality'},
{icon:'chat',title:'Qual telefone podemos usar para o retorno?',text:'A equipe do Arabesque falará com você pelo número informado.',key:'whatsapp',label:'WhatsApp do responsável',placeholder:'(DDD) 99999-9999',type:'tel'},
{icon:'shield',title:'Revise e autorize o envio',text:'O pedido é apenas para retorno da equipe sobre a campanha TOP 2027.'}];
const whatsappContactUrl='https://wa.me/557598339887?text='+encodeURIComponent('Olá! Fiz o cadastro no site do Plano TOP 2027 e gostaria de confirmar a rematrícula da minha bailarina.');
let step=0,draft={},sending=false,complete=false,completeMessage='',submittedLead=false;
function openWizard(){step=0;draft={};complete=false;completeMessage='';submittedLead=false;window.arabesqueTrackFormStep?.(1);wizard.showModal();document.body.style.overflow='hidden';render();}
function closeWizardAndForward(){if(submittedLead){const whatsappWindow=window.open(whatsappContactUrl,'_blank');if(whatsappWindow)whatsappWindow.opener=null;else window.location.href=whatsappContactUrl;}wizard.close();}
$$('[data-start]').forEach(b=>b.addEventListener('click',openWizard));$('#closeWizard').addEventListener('click',closeWizardAndForward);wizard.addEventListener('cancel',event=>{if(submittedLead){event.preventDefault();closeWizardAndForward();}});wizard.addEventListener('close',()=>document.body.style.overflow='');
function render(error=''){
 const d=steps[step];window.arabesqueTrackFormStep?.(complete?8:step+1);$('#stepLabel').textContent=complete?'Pedido enviado':`Etapa ${step+1} de ${steps.length}`;$('#progressFill').style.width=`${complete?100:(step+1)/steps.length*100}%`;$('#prevStep').style.visibility=step===0||complete?'hidden':'visible';
 const next=$('#nextStep');next.hidden=complete||step===1;next.disabled=sending;next.innerHTML=sending?'Enviando…':step===steps.length-1?`Enviar pedido ${ico('check')}`:step===0?`Vamos começar ${ico('arrow')}`:`Continuar ${ico('arrow')}`;next.removeAttribute('aria-label');
 if(complete){$('#wizardBody').innerHTML=`<div class="step-art">${ico('check')}</div><h2>${esc(completeMessage||`Pedido recebido, ${draft.student}!`)}</h2><p>${submittedLead?'Obrigada por entrar em contato com o Arabesque. A equipe retornará pelo telefone informado para conversar sobre o Plano TOP 2027.':'Sua escolha foi registrada.'}</p>${submittedLead?'<a class="btn complete-whatsapp" href="'+whatsappContactUrl+'" target="_blank" rel="noopener noreferrer"><img class="whatsapp-icon" src="/assets/whatsapp-contact.svg" alt="" aria-hidden="true"><span>Iniciar contato</span></a>':''}`;return;}
 let extra='';
 if(d.key==='entryType')extra=`<div class="entry-choice-grid"><button class="btn entry-choice" type="button" data-entry-type="rematricula">Quero fazer rematrícula ${ico('arrow')}</button><button class="btn entry-choice entry-choice--first" type="button" data-entry-type="primeira_vez">É a minha primeira vez ${ico('arrow')}</button></div>`;
 else if(d.key==='modality')extra=`<div class="choice-grid" role="group" aria-label="Modalidade">${modes.map(m=>`<label class="choice"><input name="modality" type="radio" value="${m}" ${draft.modality===m?'checked':''}><strong>${m}</strong></label>`).join('')}</div>`;
 else if(d.key)extra=`<div class="field"><label for="stepInput">${d.label}</label><input id="stepInput" type="${d.type}" value="${esc(draft[d.key]??'')}" placeholder="${d.placeholder}" ${d.key==='age'?'min="1" max="99" step="1"':d.key==='whatsapp'?'inputmode="tel" maxlength="15" autocomplete="tel"':'maxlength="100" autocomplete="name"'}></div>`;
 if(step===steps.length-1)extra=`<div class="review">${[['Responsável',draft.responsible],['Aluna',draft.student],['Idade',draft.age],['Modalidade',draft.modality],['Telefone',draft.whatsapp],['Campanha','Plano TOP 2027']].map(([k,v])=>`<div><small>${k}</small><strong>${esc(v)}</strong></div>`).join('')}</div><label class="consent"><input type="checkbox" id="consent" ${draft.guardianConsent?'checked':''}><span>Sou responsável legal e autorizo o envio desses dados ao Studio Arabesque para retorno sobre o Plano TOP 2027. Sei que este pedido não confirma matrícula ou pagamento.</span></label><input class="honeypot" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="privacy-copy">Os dados do responsável e da aluna serão usados para este atendimento. Não compartilhamos dados pelo chat da Ana.</p><button class="text-btn" data-privacy>Sobre privacidade</button>`;
 $('#wizardBody').innerHTML=`<div class="step-art">${ico(d.icon)}</div><h2>${d.title}</h2><p>${d.text}</p>${extra}${error?`<div class="error" role="alert">${esc(error)}</div>`:''}`;
 const input=$('#stepInput');if(input){input.addEventListener('input',()=>{if(d.key==='whatsapp'){const n=input.value.replace(/\D/g,'').slice(0,11);input.value=n.length<=2?n:n.length<=7?`(${n.slice(0,2)}) ${n.slice(2)}`:`(${n.slice(0,2)}) ${n.slice(2,-4)}-${n.slice(-4)}`;}draft[d.key]=input.value;});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();advance();}});}
 $$('[data-entry-type]').forEach(el=>el.addEventListener('click',()=>{draft.entryType=el.dataset.entryType;advance();}));$$('input[name=modality]').forEach(el=>el.addEventListener('change',()=>draft.modality=el.value));if($('#consent'))$('#consent').addEventListener('change',e=>draft.guardianConsent=e.target.checked);
}
function errorForStep(){const d=steps[step],v=String(draft[d.key]??'').trim();if(d.key==='entryType'&&!['rematricula','primeira_vez'].includes(v))return 'Escolha uma das opções para continuar.';if(['responsible','student'].includes(d.key)&&v.length<2)return 'Digite um nome válido.';if(d.key==='age'&&(!/^\d+$/.test(v)||Number(v)<1||Number(v)>99))return 'Informe uma idade válida.';if(d.key==='modality'&&!modes.includes(v))return 'Escolha uma modalidade.';if(d.key==='whatsapp'&&!/^\d{10,11}$/.test(v.replace(/\D/g,'')))return 'Informe DDD e telefone com 10 ou 11 dígitos.';if(step===steps.length-1&&!draft.guardianConsent)return 'Confirme que é responsável legal e autorize o envio para continuar.';return '';}
function finishWithMessage(message,wasLeadSubmitted=false){complete=true;completeMessage=message;submittedLead=wasLeadSubmitted;window.arabesqueTrackCompleted?.();sending=false;render();}
async function submitLead(duplicateAction=''){
 sending=true;render();
 try{
  const payload={...draft,age:Number(draft.age),visitId:window.arabesqueTrackRefreshVisitId?.()||window.arabesqueVisitId||'',pagePath:window.location.pathname.startsWith('/mirror')?'/mirror':'/',website:$('.honeypot')?.value||'',...(duplicateAction?{duplicateAction}:{})};
  const r=await fetch('https://fluentlevelup.com/api/arabesque/top-2027/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await r.json().catch(()=>null);
  if(r.status===409&&data?.duplicate){showDuplicateRegistration(data);sending=false;render();return;}
  if(!r.ok)throw Error(data?.error||'Não foi possível enviar agora. Tente novamente.');
  finishWithMessage('Pedido recebido, '+draft.student+'!',true);
 }catch(e){sending=false;render(e.message||'Não foi possível enviar agora. Tente novamente.');return;}
}
function showDuplicateRegistration(data){const names=Array.isArray(data.students)?data.students:[];const count=Number(data.count)||names.length||1;$('#duplicate-registration-title').textContent=count===1?'Você já tem um cadastro ativo':`Você já tem ${count} cadastros ativos`;$('#duplicate-registration-students').textContent=names.join(', ');if(!duplicateModal.open)duplicateModal.showModal();}
async function preflightAndSubmit(){
 const visitId=window.arabesqueTrackRefreshVisitId?.()||window.arabesqueVisitId||'';
 const response=await fetch('https://fluentlevelup.com/api/arabesque/top-2027/leads/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitId})});
 const data=await response.json().catch(()=>null);if(!response.ok)throw Error(data?.error||'Não foi possível conferir o cadastro existente.');
 if(data?.duplicate){showDuplicateRegistration(data);sending=false;render();return;}
 await submitLead();
}
async function advance(){if(complete){closeWizardAndForward();return;}if(sending)return;const err=errorForStep();if(err){render(err);return;}if(step<steps.length-1){step++;render();return;}sending=true;render();try{await preflightAndSubmit();}catch(e){sending=false;render(e.message||'Não foi possível conferir o cadastro existente.');}}
$('#nextStep').addEventListener('click',event=>{event.preventDefault();void advance();});
$('#prevStep').addEventListener('click',event=>{event.preventDefault();if(step>0&&!complete){step--;render();}});
$('#duplicate-keep').addEventListener('click',()=>{duplicateModal.close();finishWithMessage('Cadastro atual mantido.');});
$('#duplicate-replace').addEventListener('click',()=>{duplicateModal.close();submitLead('replace');});
$('#duplicate-another').addEventListener('click',()=>{duplicateModal.close();submitLead('another');});
$('#duplicate-delete').addEventListener('click',async()=>{const button=$('#duplicate-delete');button.disabled=true;try{const response=await fetch('https://fluentlevelup.com/api/arabesque/top-2027/leads/delete-previous',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitId:window.arabesqueTrackRefreshVisitId?.()||window.arabesqueVisitId||''})});const data=await response.json().catch(()=>null);if(!response.ok)throw Error(data?.error||'Não foi possível apagar o cadastro anterior.');duplicateModal.close();finishWithMessage('Cadastro anterior apagado.');}catch(error){$('#duplicate-registration-students').textContent=error.message;}finally{button.disabled=false;}});
const info=$('#infoDialog');function showPrivacy(){$('#infoBody').innerHTML='<h2>Privacidade</h2><p>O nome e telefone do responsável, o nome e a idade da aluna e a modalidade serão usados pelo Studio Arabesque para responder sobre o Plano TOP 2027. O formulário só é enviado com autorização do responsável e fica guardado na área de banco de dados reservada a esta campanha.</p><p>Para entender o uso da página, registramos tempo de interação e avanço no formulário. Um código criptográfico derivado do IP ajuda a agrupar visitas; o IP puro não é guardado. Um mesmo Wi-Fi pode representar mais de uma pessoa.</p><p>O chat não mantém histórico. Respostas de voz dadas na área administrativa são enviadas à OpenAI para transcrição; o áudio não é salvo. As respostas gravadas na área administrativa entram direto na base que a Ana consulta no chat.</p><p>Para pedir acesso, correção ou exclusão dos dados, fale com o Studio pelo Instagram oficial <a href="https://www.instagram.com/arabesquestudio.d/" target="_blank" rel="noopener noreferrer">@arabesquestudio.d</a>. Evite enviar dados pessoais à Ana.</p>';info.showModal();}
$('#closeInfo').addEventListener('click',()=>info.close());$('#infoOk').addEventListener('click',()=>info.close());document.addEventListener('click',e=>{if(e.target.closest('[data-privacy]'))showPrivacy();if(e.target.closest('[data-help]'))$('#chat-launcher').click();});
const studioVideo=$('.studio-video'),studioVideoFrame=$('.studio-video-frame'),studioVideoPlay=$('.studio-video-play'),studioVideoToggle=$('.studio-video-toggle'),studioVideoProgress=$('.studio-video-progress'),studioVideoTime=$('.studio-video-time');
if(studioVideo&&studioVideoFrame&&studioVideoPlay&&studioVideoToggle&&studioVideoProgress&&studioVideoTime){
 const formatVideoTime=value=>{const seconds=Math.max(0,Math.floor(value||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;};
 const syncStudioVideo=()=>{
  const playing=!studioVideo.paused&&!studioVideo.ended;
  studioVideoFrame.classList.toggle('is-playing',playing);
  studioVideoToggle.setAttribute('aria-label',playing?'Pausar vídeo':'Reproduzir vídeo');
  studioVideoToggle.innerHTML=playing?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor"></path></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.1 6.1a1.2 1.2 0 0 1 0 2l-9.1 6.1c-.7.5-1.6 0-1.6-.9V5.8Z" fill="currentColor"></path></svg>';
  const percent=Number.isFinite(studioVideo.duration)&&studioVideo.duration>0?studioVideo.currentTime/studioVideo.duration*100:0;
  studioVideoProgress.value=String(percent);
  studioVideoProgress.style.setProperty('--progress',`${percent}%`);
  studioVideoTime.textContent=formatVideoTime(studioVideo.currentTime);
 };
 const toggleStudioVideo=()=>{if(studioVideo.paused||studioVideo.ended)void studioVideo.play().catch(()=>{});else studioVideo.pause();};
 studioVideoPlay.addEventListener('click',toggleStudioVideo);
 studioVideoToggle.addEventListener('click',toggleStudioVideo);
 studioVideo.addEventListener('loadedmetadata',syncStudioVideo);
 studioVideo.addEventListener('timeupdate',syncStudioVideo);
 studioVideo.addEventListener('play',syncStudioVideo);
 studioVideo.addEventListener('pause',syncStudioVideo);
 studioVideo.addEventListener('ended',syncStudioVideo);
 studioVideoProgress.addEventListener('input',()=>{if(Number.isFinite(studioVideo.duration)&&studioVideo.duration>0)studioVideo.currentTime=(Number(studioVideoProgress.value)/100)*studioVideo.duration;});
 syncStudioVideo();
}
