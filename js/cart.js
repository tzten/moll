console.log('cart.js carregat');
const CART_KEY = 'moll_bossa';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch (e) { return []; }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
    return true;
  } catch (e) {
    console.error('No s’ha pogut desar la bossa:', e);
    return false;
  }
}

function formatPrice(n) {
  const price = Number(n);
  if (!Number.isFinite(price)) return '—';
  return Number.isInteger(price) ? price + ' €' : price.toFixed(2).replace('.', ',') + ' €';
}

// qty = unitats a afegir (per defecte 1)
function addToCart(product, qty) {
  const units = Math.max(1, Math.floor(Number(qty) || 1));
  const price = Number(product.price);
  if (!product || !product.id || !Number.isFinite(price)) {
    console.error('No s’ha pogut afegir el producte: falten dades vàlides.');
    return false;
  }
  product = { ...product, price };
  const cart = getCart();
  const existing = cart.find(i =>
    i.id === product.id && i.color === product.color && i.talla === product.talla
  );
  if (existing) {
    existing.qty += units;
  } else {
    cart.push({ ...product, qty: units });
  }
  return saveCart(cart);
}

// Actualitza "BOSSA · 0" al menú de totes les pàgines
function updateCartCount() {
  const total = getCart().reduce((s, i) => s + (Number(i.qty) || 0), 0);
  document.querySelectorAll('.nav a[href="bossa.html"]').forEach(a => {
    a.textContent = 'BOSSA · ' + total;
  });
}

// Llegeix color/talla: radio marcat, <select id="..."> o valor per defecte del botó
function readOption(name, fallback) {
  const radio = document.querySelector('input[name="' + name + '"]:checked');
  if (radio) return radio.value;
  const select = document.getElementById(name);
  if (select) return select.value;
  return fallback;
}

function hasControl(name) {
  return !!document.querySelector('input[name="' + name + '"], #' + name);
}

function initAddButtons() {
  document.querySelectorAll('.afegir-bossa').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = readOption('color', btn.dataset.color || '');
      const talla = readOption('talla', btn.dataset.talla || '');

      if (hasControl('talla') && !talla) { alert('Tria una talla'); return; }
      if (hasControl('color') && !color) { alert('Tria un color'); return; }

      // Quantitat: si la pàgina té el camp #quantity, la fem servir
      const qtyInput = document.getElementById('quantity');
      const qty = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;

      addToCart({
        id: btn.dataset.id,
        name: btn.dataset.name,
        // accepta "45.99" i també "45,99"
        price: parseFloat(String(btn.dataset.price).replace(',', '.')),
        image: btn.dataset.image,
        color: color,
        talla: talla
      }, qty);

      const original = btn.textContent;
      btn.textContent = 'AFEGIT ✓';
      setTimeout(() => { btn.textContent = original; }, 1500);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  initAddButtons();
});