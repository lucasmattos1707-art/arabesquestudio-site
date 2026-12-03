(() => {
  'use strict';
  const API = 'https://fluentlevelup.com/api/arabesque';
  const TOKEN_KEY = 'arabesqueTop2027AdminToken';
  const EMPTY_CONTENT = () => ({ texts: {}, colors: {}, backgroundColors: {}, backgrounds: {}, images: {} });
  let content = EMPTY_CONTENT();
  let revision = 0;
  let adminToken = '';
  let selected = null;
  let editingEnabled = false;

  function authHeaders(extra = {}) {
    return { ...extra, ...(adminToken ? { Authorization: 'Bearer ' + adminToken } : {}) };
  }
  function selectorFor(element) {
    if (element.id) return '#' + CSS.escape(element.id);
    const parts = [];
    let current = element;
    while (current && current !== document.body) {
      const parent = current.parentElement;
      if (!parent) break;
      const siblings = [...parent.children].filter(sibling => sibling.tagName === current.tagName);
      parts.unshift(current.tagName.toLowerCase() + ':nth-of-type(' + (siblings.indexOf(current) + 1) + ')');
      current = parent;
    }
    return current === document.body ? 'body>' + parts.join('>') : '';
  }
  function textNodes(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }
  function setTextValue(key, value) {
    const splitAt = key.lastIndexOf('::text:');
    if (splitAt < 0) return;
    const selector = key.slice(0, splitAt);
    const index = Number(key.slice(splitAt + 7));
    const element = document.querySelector(selector);
    const node = element && textNodes(element)[index];
    if (node) node.nodeValue = value;
  }
  function imageTargets(element) {
    if (!element.matches('.sponsor-logo')) return [element];
    const groups = [...document.querySelectorAll('.sponsor-group')];
    const localIndex = groups.length ? [...element.closest('.sponsor-group').querySelectorAll('.sponsor-logo')].indexOf(element) : -1;
    return localIndex >= 0 ? groups.map(group => group.querySelectorAll('.sponsor-logo')[localIndex]).filter(Boolean) : [element];
  }
  function canonicalImage(element) {
    if (!element.matches('.sponsor-logo')) return element;
    const groups = [...document.querySelectorAll('.sponsor-group')];
    const group = element.closest('.sponsor-group');
    const localIndex = group ? [...group.querySelectorAll('.sponsor-logo')].indexOf(element) : -1;
    return localIndex >= 0 && groups[0]?.querySelectorAll('.sponsor-logo')[localIndex]
      ? groups[0].querySelectorAll('.sponsor-logo')[localIndex]
      : element;
  }
  function setImage(element, url) {
    if (element instanceof HTMLImageElement) imageTargets(element).forEach(target => { target.src = url; });
    else if (element.classList.contains('home-intro')) element.style.setProperty('--mirror-home-background', 'url("' + url.replace(/["\\]/g, '') + '")');
    else element.style.backgroundImage = 'url("' + url.replace(/["\\]/g, '') + '")';
  }
  function applyContent() {
    Object.entries(content.texts || {}).forEach(([key, value]) => setTextValue(key, String(value)));
    Object.entries(content.colors || {}).forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (element) element.style.color = value;
    });
    Object.entries(content.backgroundColors || {}).forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (element) element.style.backgroundColor = value;
    });
    Object.entries(content.backgrounds || {}).forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (!element) return;
      if (element.classList.contains('home-intro')) element.style.setProperty('--mirror-home-background', 'url("' + value.replace(/["\\]/g, '') + '")');
      else element.style.backgroundImage = 'url("' + value.replace(/["\\]/g, '') + '")';
    });
    Object.entries(content.images || {}).forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (element) setImage(element, value);
    });
  }
  async function loadContent() {
    try {
      const response = await fetch(API + '/site-content', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      content = { ...EMPTY_CONTENT(), ...(data.content || {}) };
      revision = Number(data.revision) || 0;
      applyContent();
    } catch (_error) { }
  }
  function findEditable(target, x, y) {
    const image = target.closest('img');
    if (image) {
      const editableImage = canonicalImage(image);
      return { kind: 'image', element: editableImage, selector: selectorFor(editableImage) };
    }

    const textElement = target.closest('h1,h2,h3,h4,p,summary,span,strong,small,em,button,a,label,li');
    const caret = document.caretRangeFromPoint?.(x, y)?.startContainer || document.caretPositionFromPoint?.(x, y)?.offsetNode;
    if (textElement && textElement.textContent.trim()) {
      let node = caret?.nodeType === Node.TEXT_NODE && textElement.contains(caret) && caret.nodeValue.trim() ? caret : textNodes(textElement).find(item => item.nodeValue.trim());
      const index = textNodes(textElement).indexOf(node);
      if (index >= 0) return { kind: 'text', element: textElement, selector: selectorFor(textElement), textKey: selectorFor(textElement) + '::text:' + index, node };
    }

    const visual = target.closest('.home-intro,.benefit-card,.offer-band,.ribbon,.section-head,.experience-carousel,.faq-list details,.sponsors-card,.final-card,.location-section,.location-card,section,header,footer');
    if (visual) return { kind: 'background', element: visual, selector: selectorFor(visual) };
    return null;
  }
  function ensureEditor() {
    if (document.getElementById('mirror-edit-modal')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'mirror-edit-modal';
    dialog.innerHTML = '<div class="mirror-edit-heading"><div><h2>Editar página</h2><p id="mirror-edit-target">A alteração será aplicada na página principal.</p></div><button class="mirror-edit-close" type="button" aria-label="Fechar">×</button></div><div class="mirror-edit-options"><button class="mirror-edit-option" type="button" data-mirror-action="text">Mudar texto</button><button class="mirror-edit-option" type="button" data-mirror-action="color">Mudar cor</button><button class="mirror-edit-option" type="button" data-mirror-action="image" hidden>Mudar imagem</button></div><label class="mirror-edit-field" id="mirror-text-field" hidden><span>Novo texto</span><textarea id="mirror-text-value" maxlength="2000"></textarea></label><label class="mirror-edit-field" id="mirror-color-field" hidden><span>Escolha a cor</span><input id="mirror-color-value" type="color" value="#bd4387"></label><label class="mirror-edit-field" id="mirror-image-field" hidden><span>Selecione uma imagem</span><input id="mirror-image-value" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif"></label><p id="mirror-edit-status" class="mirror-edit-status" role="status"></p>';
    document.body.append(dialog);
    const save = document.createElement('button');
    save.id = 'mirror-global-save';
    save.className = 'mirror-global-save';
    save.type = 'button';
    save.title = 'Aprovar e salvar as alterações globais';
    save.setAttribute('aria-label', 'Aprovar e salvar as alterações globais');
    save.hidden = true;
    save.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    document.body.append(save);

    dialog.querySelector('.mirror-edit-close').addEventListener('click', () => dialog.close());
    dialog.querySelectorAll('[data-mirror-action]').forEach(button => button.addEventListener('click', () => activateEdit(button.dataset.mirrorAction)));
    dialog.querySelector('#mirror-text-value').addEventListener('input', event => {
      if (!selected?.textKey) return;
      content.texts[selected.textKey] = event.target.value;
      applyContent();
      save.hidden = false;
    });
    dialog.querySelector('#mirror-color-value').addEventListener('input', event => {
      if (!selected) return;
      if (selected.kind === 'background') content.backgroundColors[selected.selector] = event.target.value;
      else content.colors[selected.selector] = event.target.value;
      applyContent();
      save.hidden = false;
    });
    dialog.querySelector('#mirror-image-value').addEventListener('change', uploadSelectedImage);
    save.addEventListener('click', saveGlobalChanges);
  }
  function openEditor(targetInfo) {
    selected = targetInfo;
    const dialog = document.getElementById('mirror-edit-modal');
    const isImage = selected.kind === 'image' || selected.kind === 'background';
    const hasText = Boolean(selected.textKey);
    dialog.querySelector('#mirror-edit-target').textContent = 'Alterações aprovadas ficam também na página principal.';
    dialog.querySelector('[data-mirror-action="text"]').hidden = !hasText;
    dialog.querySelector('[data-mirror-action="image"]').hidden = !isImage;
    dialog.querySelector('[data-mirror-action="color"]').hidden = selected.kind === 'image';
    dialog.querySelector('#mirror-text-field').hidden = true;
    dialog.querySelector('#mirror-color-field').hidden = true;
    dialog.querySelector('#mirror-image-field').hidden = true;
    dialog.querySelector('#mirror-edit-status').textContent = '';
    dialog.querySelectorAll('[data-mirror-action]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    const initialText = selected.node?.nodeValue || '';
    dialog.querySelector('#mirror-text-value').value = initialText;
    const currentColor = getComputedStyle(selected.element).color;
    dialog.querySelector('#mirror-color-value').value = rgbToHex(currentColor) || '#bd4387';
    if (!dialog.open) dialog.showModal();
  }
  function activateEdit(action) {
    const dialog = document.getElementById('mirror-edit-modal');
    dialog.querySelectorAll('[data-mirror-action]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mirrorAction === action)));
    dialog.querySelector('#mirror-text-field').hidden = action !== 'text';
    dialog.querySelector('#mirror-color-field').hidden = action !== 'color';
    dialog.querySelector('#mirror-image-field').hidden = action !== 'image';
    if (action === 'text') dialog.querySelector('#mirror-text-value').focus();
    if (action === 'color') dialog.querySelector('#mirror-color-value').click();
    if (action === 'image') dialog.querySelector('#mirror-image-value').click();
  }
  function rgbToHex(value) {
    const values = value.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    return values?.length === 3 ? '#' + values.map(part => Math.round(part).toString(16).padStart(2, '0')).join('') : '';
  }
  async function uploadSelectedImage(event) {
    const file = event.target.files?.[0];
    if (!file || !selected) return;
    const status = document.getElementById('mirror-edit-status');
    if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      status.textContent = 'Use PNG, JPG, WebP, AVIF ou GIF de até 5 MB.';
      event.target.value = '';
      return;
    }
    status.textContent = 'Preparando imagem…';
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(Error('Não consegui ler essa imagem.'));
        reader.readAsDataURL(file);
      });
      const response = await fetch(API + '/admin/site-content/assets', {
        method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ dataUrl })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui enviar a imagem.');
      if (selected.kind === 'image') content.images[selected.selector] = data.url;
      else content.images[selected.selector] = data.url;
      applyContent();
      document.getElementById('mirror-global-save').hidden = false;
      status.textContent = 'Imagem pronta. Toque no aprovado verde para publicar a alteração.';
    } catch (error) {
      status.textContent = error.message || 'Não consegui enviar a imagem.';
    } finally {
      event.target.value = '';
    }
  }
  async function saveGlobalChanges() {
    const button = document.getElementById('mirror-global-save');
    const status = document.getElementById('mirror-edit-status');
    button.disabled = true;
    try {
      const response = await fetch(API + '/admin/site-content', {
        method: 'PUT', headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ revision, content })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(data?.error || 'Não consegui salvar as alterações globais.');
      revision = Number(data.revision) || revision + 1;
      content = { ...EMPTY_CONTENT(), ...(data.content || content) };
      applyContent();
      button.hidden = true;
      status.textContent = 'Alterações salvas na página principal.';
    } catch (error) {
      status.textContent = error.message || 'Não consegui salvar as alterações.';
    } finally {
      button.disabled = false;
    }
  }
  function installAdminEditor() {
    ensureEditor();
    document.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('#mirror-edit-toggle')) {
        editingEnabled = !editingEnabled;
        document.body.classList.toggle('mirror-edit-admin', editingEnabled);
        const toggle = document.getElementById('mirror-edit-toggle');
        toggle?.setAttribute('aria-checked', String(editingEnabled));
        toggle?.classList.toggle('is-active', editingEnabled);
        if (toggle) toggle.title = editingEnabled ? 'Desativar modo de edição' : 'Ativar modo de edição';
        return;
      }
      if (!editingEnabled || !(event.target instanceof Element)
        || event.target.closest('#mirror-edit-modal,#mirror-global-save')) return;
      const info = findEditable(event.target, event.clientX, event.clientY);
      if (!info) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.getSelection?.()?.removeAllRanges();
      openEditor(info);
    }, true);
    document.addEventListener('contextmenu', event => {
      if (!(event.target instanceof Element) || !event.target.closest('#mirror-edit-modal')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    document.addEventListener('dragstart', event => {
      if (event.target instanceof Element && event.target.closest('img')) event.preventDefault();
    }, true);
    document.addEventListener('selectstart', event => {
      if (editingEnabled && !(event.target instanceof Element && event.target.closest('#mirror-edit-modal'))) event.preventDefault();
    }, true);
    const header = document.querySelector('.header-inner');
    if (header && !document.getElementById('mirror-edit-toggle')) {
      const toggle = document.createElement('button');
      toggle.id = 'mirror-edit-toggle';
      toggle.className = 'mirror-edit-toggle';
      toggle.type = 'button';
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', 'false');
      toggle.setAttribute('aria-label', 'Ativar modo de edição');
      toggle.title = 'Ativar modo de edição';
      toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6.5 3 3M4 20l4.1-.9L19 8.2a2.1 2.1 0 0 0-3-3L5.1 16.1 4 20Z"/></svg><span>Edição</span><i aria-hidden="true"></i>';
      header.append(toggle);
    }
    document.body.classList.add('mirror-admin-session');
  }
  async function initialize() {
    await loadContent();
    if (!['/mirror', '/mirror/'].includes(window.location.pathname)) return;
    try { adminToken = sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_error) { adminToken = ''; }
    if (!adminToken) return;
    try {
      const response = await fetch(API + '/admin/session', { headers: authHeaders(), cache: 'no-store' });
      if (!response.ok) return;
      installAdminEditor();
    } catch (_error) { }
  }
  initialize();
})();
