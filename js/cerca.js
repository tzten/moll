// Cercador de productes (lupa) de la pàgina de la col·lecció.
// Funciona a part de filtres.js: amaga les targetes amb la classe
// "is-searched-out", així es pot combinar amb els filtres de categoria.
(function () {
  const box = document.getElementById('search');
  if (!box) return;

  const toggle = box.querySelector('.search-toggle');
  const input = document.getElementById('search-input');
  if (!toggle || !input) return;
  const emptyMsg = document.getElementById('search-empty');
  const termEl = document.getElementById('search-term');
  const grid = document.querySelector('.product-grid');
  const cards = document.querySelectorAll('.product-card');

  // minúscules i sense accents: "cafè" troba "cafe" i viceversa
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  function filter() {
    const q = norm(input.value);
    let visible = 0;

    cards.forEach(card => {
      const nameElement = card.querySelector('.product-name');
      const name = norm(nameElement ? nameElement.textContent : '');
      const match = !q || name.includes(q);
      card.classList.toggle('is-searched-out', !match);
      // només comptem els que tampoc amaga el filtre de categoria
      if (match && !card.hidden) visible++;
    });

    if (q && visible === 0) {
      if (termEl) termEl.textContent = input.value.trim();
      if (emptyMsg) emptyMsg.hidden = false;
    } else {
      if (emptyMsg) emptyMsg.hidden = true;
    }
  }

  function setOpen(open) {
    box.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) input.focus();
  }

  toggle.addEventListener('click', () => {
    if (box.classList.contains('is-open') && !input.value) {
      setOpen(false);
    } else {
      setOpen(true);
    }
  });

  input.addEventListener('input', filter);

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      input.value = '';
      filter();
      setOpen(false);
      toggle.focus();
    }
  });

  // si es deixa buit i es fa clic fora, es tanca
  input.addEventListener('blur', () => {
    if (!input.value) setOpen(false);
  });

  // quan canvia la categoria (filtres.js amaga/mostra targetes), tornem a comptar
  if (grid) {
    new MutationObserver(filter).observe(grid, {
      attributes: true,
      attributeFilter: ['hidden'],
      subtree: true
    });
  }
})();