/* ==================================================
   FILTRES I ORDRE (pàgina de col·lecció)

   - Filtra per categoria segons data-categoria de cada targeta
     (tot, bikinis, banyadors, accessoris)
   - Ordena segons el selector "Ordena per"
   - Llegeix i actualitza ?categoria=... a l'adreça
   ================================================== */

(function () {
  var CATEGORIES = ['tot', 'bikinis', 'banyadors', 'accessoris'];

  document.addEventListener('DOMContentLoaded', function () {
    var grid = document.getElementById('tot');
    if (!grid) return;

    var links = document.querySelectorAll('[data-categoria-link]');
    var select = document.getElementById('sort-select');
    var empty = document.getElementById('empty-message');

    // Dades de cada targeta (l'ordre original = "Destacats")
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.product-card'));
    var data = cards.map(function (card, i) {
      var btn = card.querySelector('[data-price]');
      var nameEl = card.querySelector('.product-name');
      return {
        el: card,
        ordre: i,
        categoria: card.dataset.categoria || '',
        preu: btn ? (parseFloat(String(btn.dataset.price || '0').replace(',', '.')) || 0) : 0,
        nom: nameEl ? nameEl.textContent.trim() : ''
      };
    });

    var categoriaActual = 'tot';

    // Comptadors de cada categoria
    CATEGORIES.forEach(function (cat) {
      var total = cat === 'tot'
        ? data.length
        : data.filter(function (d) { return d.categoria === cat; }).length;
      document.querySelectorAll('[data-count="' + cat + '"]').forEach(function (el) {
        el.textContent = total;
      });
    });

    function ordenar(llista) {
      var tipus = select ? select.value : 'destacats';
      return llista.slice().sort(function (a, b) {
        if (tipus === 'preu-asc') return a.preu - b.preu || a.ordre - b.ordre;
        if (tipus === 'preu-desc') return b.preu - a.preu || a.ordre - b.ordre;
        if (tipus === 'nom') return a.nom.localeCompare(b.nom, 'ca') || a.ordre - b.ordre;
        return a.ordre - b.ordre;
      });
    }

    function pintar() {
      var ordenats = ordenar(data);
      var visibles = 0;

      // Reordena el DOM i amaga les que no toquen
      ordenats.forEach(function (d) {
        var mostrar = categoriaActual === 'tot' || d.categoria === categoriaActual;
        d.el.hidden = !mostrar;
        if (mostrar) visibles++;
        grid.appendChild(d.el);
      });

      if (empty) empty.hidden = visibles !== 0;

      links.forEach(function (a) {
        var activa = a.dataset.categoriaLink === categoriaActual;
        a.classList.toggle('is-active', activa);
        if (activa) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    function triarCategoria(cat, actualitzaUrl) {
      categoriaActual = CATEGORIES.indexOf(cat) === -1 ? 'tot' : cat;
      if (actualitzaUrl) {
        try {
          history.replaceState(null, '', '?categoria=' + categoriaActual);
        } catch (e) { /* si el navegador no ho permet, no passa res */ }
      }
      pintar();
    }

    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        triarCategoria(a.dataset.categoriaLink, true);
      });
    });

    if (select) select.addEventListener('change', pintar);

    // Categoria inicial segons l'adreça (?categoria=bikinis)
    var inicial = new URLSearchParams(window.location.search).get('categoria');
    triarCategoria(inicial || 'tot', false);
  });
})();