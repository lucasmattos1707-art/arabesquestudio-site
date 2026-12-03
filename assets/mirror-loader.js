(() => {
  'use strict';
  const ADMIN_API = 'https://fluentlevelup.com/api/arabesque/admin';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';

  function storedToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_error) { return ''; }
  }
  function saveToken(token) {
    try { sessionStorage.setItem(TOKEN_KEY, token); } catch (_error) { }
  }
  function clearToken() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (_error) { }
  }
  function showLogin(message = '') {
    document.title = 'Acesso administrativo · Arabesque';
    document.body.className = 'mirror-login-body';
    document.body.innerHTML = `
      <style>
        *{box-sizing:border-box}.mirror-login-body{min-height:100vh;margin:0;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 20% 8%,#fff 0,#fff8fc 40%,#f5e7f0 100%);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#492b40}
        .mirror-login-card{width:min(100%,430px);padding:clamp(28px,6vw,44px);border:1px solid #ead4e1;border-radius:28px;background:#fffdfef2;box-shadow:0 26px 80px #693b5c20;text-align:left}
        .mirror-login-brand{margin:0;color:#b83f83;font:italic 36px/.95 Georgia,serif;letter-spacing:-1.6px}.mirror-login-caption{margin:10px 0 29px;color:#967487;font-size:10px;font-weight:750;letter-spacing:2px;text-transform:uppercase}
        .mirror-login-card h1{margin:0;font:400 clamp(30px,8vw,38px)/1.1 Georgia,serif;letter-spacing:-.8px}.mirror-login-copy{margin:9px 0 24px;color:#84697a;font-size:14px;line-height:1.5}
        .mirror-login-form{display:grid;gap:9px}.mirror-login-form label{margin-top:6px;color:#68445a;font-size:12px;font-weight:700}.mirror-login-form input{width:100%;min-height:48px;padding:12px 14px;border:1px solid #e2c8d8;border-radius:12px;background:#fff8fc;color:#492b40;font:600 16px/1.3 system-ui,sans-serif;outline:none}.mirror-login-form input:focus{border-color:#bf4b8e;box-shadow:0 0 0 3px #bf4b8e22}
        .mirror-login-submit{min-height:50px;margin-top:14px;border:0;border-radius:13px;background:linear-gradient(110deg,#c4498c,#a34aa3);color:#fff;font:750 15px/1 system-ui,sans-serif;cursor:pointer}.mirror-login-submit:disabled{opacity:.68}.mirror-login-error{min-height:20px;margin:10px 0 0;color:#a32650;font-size:13px;line-height:1.4}.mirror-login-error:empty{display:none}
      </style>
      <main class="mirror-login-card">
        <p class="mirror-login-brand">arabesque.</p><p class="mirror-login-caption">Studio de Dança · Espelho de testes</p>
        <h1>Acesso do administrador</h1><p class="mirror-login-copy">Entre com sua conta administrativa para abrir o espelho da página.</p>
        <form class="mirror-login-form" id="mirror-login-form">
          <label for="mirror-login-user">Login</label><input id="mirror-login-user" name="username" autocomplete="username" required>
          <label for="mirror-login-password">Senha</label><input id="mirror-login-password" name="password" type="password" autocomplete="current-password" required>
          <button class="mirror-login-submit" type="submit">Entrar no espelho</button>
        </form><p class="mirror-login-error" id="mirror-login-error" role="alert">${message}</p>
      </main>`;
    const form = document.getElementById('mirror-login-form');
    const error = document.getElementById('mirror-login-error');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      button.disabled = true;
      button.textContent = 'Verificando acesso…';
      error.textContent = '';
      try {
        const response = await fetch(ADMIN_API + '/login', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: form.elements.username.value, password: form.elements.password.value })
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.token) throw Error(data?.error || 'Não foi possível entrar. Confira o login e a senha.');
        saveToken(data.token);
        await loadMirror();
      } catch (caught) {
        error.textContent = caught.message || 'Não foi possível confirmar esse acesso agora.';
        button.disabled = false;
        button.textContent = 'Entrar no espelho';
      }
    });
  }

  async function loadMirror() {
    try {
      const response = await fetch('/?mirror-source=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) throw new Error('Página principal indisponível.');
      const markup = await response.text();
      const source = new DOMParser().parseFromString(markup, 'text/html');
      const base = document.createElement('base');
      base.href = '/';
      const headNodes = [...source.head.childNodes].filter(node => !(node.nodeType === Node.ELEMENT_NODE && node.matches('script')));
      document.head.replaceChildren(base, ...headNodes.map(node => document.importNode(node, true)));
      document.title = source.title || 'Arabesque · Espelho';
      document.documentElement.lang = source.documentElement.lang || 'pt-BR';
      document.body.className = source.body.className;
      document.body.innerHTML = source.body.innerHTML;
      window.arabesqueMirrorPage = true;

      const scripts = [...source.querySelectorAll('script[src]')];
      for (const original of scripts) {
        const script = document.createElement('script');
        script.src = original.src;
        script.async = false;
        await new Promise(resolve => {
          script.onload = resolve;
          script.onerror = resolve;
          document.body.append(script);
        });
      }
    } catch (error) {
      document.body.innerHTML = '<main class="mirror-loading" role="alert">Não foi possível carregar o espelho agora. Atualize a página para tentar novamente.</main>';
      console.error('Arabesque mirror failed to load:', error);
    }
  }

  async function initialize() {
    const token = storedToken();
    if (!token) { showLogin(); return; }
    try {
      const response = await fetch(ADMIN_API + '/session', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (response.ok) { await loadMirror(); return; }
      clearToken();
      showLogin('Sua sessão expirou. Entre novamente para continuar.');
    } catch (_error) {
      showLogin('Não foi possível validar sua sessão agora. Tente entrar novamente.');
    }
  }
  initialize();
})();
