/* ==================================================
   POP-UP DE TALLA (pàgina de col·lecció)
   Necessita js/cart.js carregat abans (usa addToCart i formatPrice)

   Tots els productes ofereixen les talles per defecte.
   Si un producte en té de diferents, afegeix al seu botó:
     data-talles="S|M|L"
   ================================================== */

(function () {
  var DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

  var overlay, dialog, elImage, elName, elPrice;
  var elSizeGroup, elSizeList;
  var elError, elConfirm, elClose;
  var current = null;      // dades del producte obert
  var triggerBtn = null;   // botó de la targeta que ha obert el pop-up

  function parseList(value, fallback) {
    if (value === undefined) return fallback;
    return value.split('|').map(function (v) { return v.trim(); })
                .filter(Boolean);
  }

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'popup-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="popup" role="dialog" aria-modal="true" aria-labelledby="popup-title">' +
        '<button class="popup-close" type="button" aria-label="Tanca">×</button>' +
        '<div class="popup-media"><img class="popup-image" src="" alt=""></div>' +
        '<div class="popup-body">' +
          '<h3 class="popup-title" id="popup-title"></h3>' +
          '<p class="popup-price"></p>' +
          '<fieldset class="popup-group popup-group--size">' +
            '<legend class="popup-label">TALLA</legend>' +
            '<div class="popup-options popup-options--size"></div>' +
          '</fieldset>' +
          '<p class="popup-error" role="alert" hidden></p>' +
          '<button class="popup-confirm" type="button">AFEGIR A LA BOSSA</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    dialog = overlay.querySelector('.popup');
    elImage = overlay.querySelector('.popup-image');
    elName = overlay.querySelector('.popup-title');
    elPrice = overlay.querySelector('.popup-price');
    elSizeGroup = overlay.querySelector('.popup-group--size');
    elSizeList = overlay.querySelector('.popup-options--size');
    elError = overlay.querySelector('.popup-error');
    elConfirm = overlay.querySelector('.popup-confirm');
    elClose = overlay.querySelector('.popup-close');

    elClose.addEventListener('click', close);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();   // clic fora de la finestra
    });
    elConfirm.addEventListener('click', confirm);
    elOptionsReset();
    document.addEventListener('keydown', onKey);
  }

  function elOptionsReset() {
    // En triar una opció s'amaga l'error
    overlay.addEventListener('change', function () { showError(''); });
  }

  function showError(msg) {
    elError.textContent = msg;
    elError.hidden = !msg;
  }

  function makeSizeOption(name) {
    var label = document.createElement('label');
    label.className = 'popup-size';
    var input = document.createElement('input');
    input.type = 'radio';
    input.name = 'popup-size';
    input.value = name;
    var text = document.createElement('span');
    text.textContent = name;
    label.appendChild(input);
    label.appendChild(text);
    return label;
  }

  function open(btn) {
    var d = btn.dataset;
    current = {
      id: d.id,
      name: d.name,
      price: parseFloat(d.price),
      image: d.image,
      sizes: parseList(d.talles, DEFAULT_SIZES)
    };
    triggerBtn = btn;

    elImage.src = current.image;
    elImage.alt = current.name;
    elName.textContent = current.name;
    elPrice.textContent = formatPrice(current.price);
    elConfirm.textContent = 'AFEGIR A LA BOSSA · ' + formatPrice(current.price);

    elSizeList.innerHTML = '';
    current.sizes.forEach(function (t) {
      elSizeList.appendChild(makeSizeOption(t));
    });
    elSizeGroup.hidden = current.sizes.length === 0;

    showError('');
    overlay.hidden = false;
    document.body.classList.add('popup-open');
    // força el reflow perquè l'animació d'entrada funcioni
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    elClose.focus();
  }

  function close() {
    if (overlay.hidden) return;
    overlay.classList.remove('is-visible');
    document.body.classList.remove('popup-open');
    setTimeout(function () { overlay.hidden = true; }, 200);
    if (triggerBtn) triggerBtn.focus();
  }

  function checked(name) {
    var el = overlay.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function confirm() {
    var talla = checked('popup-size');

    if (current.sizes.length && !talla) { showError('Tria una talla'); return; }

    addToCart({
      id: current.id,
      name: current.name,
      price: current.price,
      image: current.image,
      color: '',
      talla: talla
    });

    // petita confirmació al botó de la targeta
    var btn = triggerBtn;
    var original = btn.textContent;
    btn.textContent = 'AFEGIT ✓';
    setTimeout(function () { btn.textContent = original; }, 1500);

    close();
  }

  function onKey(e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      // manté el focus dins del pop-up
      var items = dialog.querySelectorAll(
        'button, input:not([disabled])'
      );
      var visible = Array.prototype.filter.call(items, function (el) {
        return el.offsetParent !== null;
      });
      if (!visible.length) return;
      var first = visible[0];
      var last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    build();
    // Delegació perquè també funcioni amb targetes creades dinàmicament a Favorits.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.obrir-popup');
      if (btn) open(btn);
    });
  });
})();