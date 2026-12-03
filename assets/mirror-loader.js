(() => {
  'use strict';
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
  loadMirror();
})();
