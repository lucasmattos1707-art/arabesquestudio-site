(() => {
  const API_URL = 'https://fluentlevelup.com/api/chat/openai';
  const MODEL = 'gpt-6-luna';
  const SYSTEM_PROMPT = [
    'Voce e um assistente de demonstracao integrado ao site do Arabesque Studio.',
    'Responda com naturalidade, clareza e simpatia em portugues do Brasil.',
    'Esta versao ainda nao tem base de conhecimento sobre ballet nem sobre o estudio.',
    'Nao invente informacoes sobre aulas, horarios, precos, equipe, endereco ou servicos do Arabesque.',
    'Se perguntarem por dados especificos do estudio ou de suas aulas, diga que essas informacoes ainda nao foram adicionadas.',
    'Pode conversar e responder perguntas gerais normalmente.'
  ].join(' ');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const feed = document.getElementById('chat-feed');
  const sendButton = document.getElementById('chat-send');
  const panel = document.getElementById('chat-panel');
  const launcher = document.getElementById('chat-launcher');
  const minimizeButton = document.getElementById('chat-minimize');
  const conversation = [];
  let isSending = false;

  function setChatOpen(open) {
    panel.hidden = !open;
    panel.setAttribute('aria-hidden', String(!open));
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded', String(open));
    if (!open) launcher.focus();
  }

  function appendMessage(role, text, pending = false) {
    const message = document.createElement('div');
    message.className = `chat-message chat-message--${role}${pending ? ' chat-message--pending' : ''}`;
    message.textContent = text;
    feed.appendChild(message);
    feed.scrollTop = feed.scrollHeight;
    return message;
  }

  function resizeInput() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  }

  async function sendMessage() {
    const text = input.value.trim();
    if (!text || isSending) return;

    isSending = true;
    sendButton.disabled = true;
    input.disabled = true;
    conversation.push({ role: 'user', content: text });
    appendMessage('user', text);
    input.value = '';
    resizeInput();
    const pending = appendMessage('assistant', 'Luna está pensando…', true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          messages: conversation.slice(-12),
          systemPrompt: SYSTEM_PROMPT
        })
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.details || payload?.error || 'Não consegui responder agora. Tente novamente em instantes.');
      }

      const reply = String(payload?.text || '').trim();
      if (!reply) throw new Error('A resposta veio vazia. Tente mandar outra mensagem.');
      conversation.push({ role: 'assistant', content: reply });
      pending.remove();
      appendMessage('assistant', reply);
    } catch (error) {
      pending.remove();
      appendMessage('assistant', error.message || 'Não consegui responder agora. Tente novamente em instantes.');
    } finally {
      isSending = false;
      sendButton.disabled = false;
      input.disabled = false;
      input.focus();
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage();
  });

  launcher.addEventListener('click', () => setChatOpen(true));
  minimizeButton.addEventListener('click', () => setChatOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) setChatOpen(false);
  });

  input.addEventListener('input', resizeInput);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
})();
