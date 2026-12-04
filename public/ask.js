// Fenêtres de confirmation du site (remplacent confirm / prompt / alert du navigateur).
// <dialog> natif ouvert avec showModal() : le reste de la page devient inerte, le focus reste
// dans la fenêtre, Échap annule, et le focus revient au bouton d'origine à la fermeture.
window.Ask = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function open({ title, text = '', ok = 'OK', cancel = 'Annuler', danger = false, input = null }) {
    return new Promise((resolve) => {
      const back = document.activeElement;
      const d = document.createElement('dialog');
      d.className = 'ask';
      d.setAttribute('aria-labelledby', 'ask-t');
      if (text) d.setAttribute('aria-describedby', 'ask-d');
      d.innerHTML = `<form method="dialog">
        <h2 id="ask-t">${esc(title)}</h2>
        ${text ? `<p id="ask-d">${esc(text)}</p>` : ''}
        ${input !== null ? `<input class="ask-in" type="text" value="${esc(input.value || '')}" ${input.readonly ? 'readonly' : ''} aria-labelledby="ask-t">` : ''}
        <div class="ask-b">
          ${cancel ? `<button type="button" class="ghost" value="cancel">${esc(cancel)}</button>` : ''}
          <button type="submit" class="${danger ? 'wolf' : 'primary'}" value="ok">${esc(ok)}</button>
        </div></form>`;
      document.body.appendChild(d);
      const inp = d.querySelector('.ask-in');
      const typed = !!inp && !input.readonly;
      d.querySelector('button[value=cancel]')?.addEventListener('click', () => d.close('cancel'));
      // Clic sur le fond : annule.
      d.addEventListener('click', (e) => { if (e.target === d) d.close('cancel'); });
      d.addEventListener('close', () => {
        d.remove();
        if (back && back.isConnected && back.focus) back.focus();
        const ok = d.returnValue === 'ok';
        resolve(typed ? (ok ? inp.value : null) : ok);
      });
      d.showModal();
      if (inp) { inp.focus(); inp.select(); }
      else (danger ? d.querySelector('button[value=cancel]') : d.querySelector('button[value=ok]'))?.focus();
    });
  }
  return {
    // Ask.confirm('Exclure Léa ?', { ok: 'Exclure', danger: true }).then((yes) => …)
    confirm: (title, o = {}) => open(Object.assign({ title, ok: 'Confirmer' }, o)),
    // Résout la valeur saisie, ou null si annulé.
    prompt: (title, value = '', o = {}) => open(Object.assign({ title, ok: 'Valider', input: { value } }, o)),
    // Champ en lecture seule, déjà sélectionné (lien à copier à la main).
    show: (title, value, o = {}) => open(Object.assign({ title, ok: 'Fermer', cancel: '', input: { value, readonly: true } }, o)),
    alert: (title, o = {}) => open(Object.assign({ title, ok: 'OK', cancel: '' }, o))
  };
})();
