// Mise à jour du DOM sans tout reconstruire : on compare le nouveau HTML à la page en place
// et on ne touche qu'à ce qui a changé. Conséquences : le focus, la sélection de texte, le
// défilement, les vidéos, les images déjà décodées et les animations en cours sont conservés.
// Clés de correspondance : id, data-vslot, data-key, puis data-speak (vignettes d'un joueur).
window.morph = (() => {
  // Classes posées en direct par d'autres modules (vu-mètre, vidéo) : gardées d'un rendu à l'autre.
  const LIVE = ['speaking', 'has-video'];
  const keyOf = (n) => {
    if (n.nodeType !== 1) return null;
    return n.id || (n.dataset.vslot && 'v:' + n.dataset.vslot) || (n.dataset.key && 'k:' + n.dataset.key) || (n.dataset.speak && 's:' + n.dataset.speak) || null;
  };
  const same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && keyOf(a) === keyOf(b)));

  function attrs(from, to) {
    const keep = LIVE.filter((c) => from.classList.contains(c));
    for (const { name } of [...from.attributes]) {
      if (!to.hasAttribute(name) && !(name === 'open' && from.tagName === 'DETAILS')) from.removeAttribute(name);
    }
    for (const { name, value } of [...to.attributes]) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
    for (const c of keep) from.classList.add(c);
    // Champs : la valeur tapée n'est jamais écrasée pendant qu'on écrit dedans.
    if (from.tagName === 'INPUT' || from.tagName === 'TEXTAREA') {
      if (document.activeElement !== from) {
        const v = to.tagName === 'TEXTAREA' ? to.textContent : (to.getAttribute('value') ?? '');
        if (from.value !== v) from.value = v;
      }
      if (from.type === 'checkbox' || from.type === 'radio') from.checked = to.hasAttribute('checked');
    }
  }

  function node(from, to) {
    if (from.nodeType !== 1) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    attrs(from, to);
    // Emplacement vidéo : son contenu appartient à media.js.
    if (from.hasAttribute('data-vslot')) return;
    if (from.tagName === 'TEXTAREA') return;
    children(from, to);
    if (from.tagName === 'SELECT') {
      const sel = to.querySelector('option[selected]');
      if (document.activeElement !== from) from.value = sel ? sel.value : (from.options[0] ? from.options[0].value : '');
    }
  }

  function children(from, to) {
    let cur = from.firstChild;
    for (let nw = to.firstChild; nw; ) {
      const next = nw.nextSibling;
      let match = null;
      if (cur && same(cur, nw)) match = cur;
      else {
        const k = keyOf(nw);
        if (k) {
          // Élément clé plus loin (réordonné) : déplacé plutôt que recréé.
          for (let s = cur; s; s = s.nextSibling) if (same(s, nw)) { match = s; break; }
        } else if (cur && cur.nodeType === nw.nodeType && (cur.nodeType !== 1 || (cur.tagName === nw.tagName && !keyOf(cur)))) match = cur;
      }
      if (match) {
        if (match !== cur) from.insertBefore(match, cur);
        else cur = cur.nextSibling;
        node(match, nw);
      } else from.insertBefore(nw, cur); // nouveau nœud : repris tel quel du gabarit
      nw = next;
    }
    while (cur) { const n = cur.nextSibling; from.removeChild(cur); cur = n; }
  }

  const tpl = document.createElement('template');
  return function morph(root, html) {
    const ae = document.activeElement;
    tpl.innerHTML = html;
    children(root, tpl.content);
    tpl.innerHTML = '';
    // Un élément déplacé perd le focus : on le lui rend s'il est toujours là.
    if (ae && ae !== document.activeElement && ae.isConnected && root.contains(ae)) ae.focus({ preventScroll: true });
  };
})();
