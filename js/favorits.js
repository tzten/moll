/* Favorits de Moll: desats al navegador perquè estiguin disponibles a les dues pàgines. */
(function () {
  var STORAGE_KEY = 'moll-favorits';
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';

  function readFavorites() {
    try {
      var value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function writeFavorites(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function keyFor(item) {
    return String(item.id) + '|' + String(item.image);
  }

  function cardData(card) {
    var button = card.querySelector('.obrir-popup');
    var image = card.querySelector('.product-image img');
    var imageLink = card.querySelector('.product-image');
    return {
      id: button.dataset.id,
      name: button.dataset.name || card.querySelector('.product-name').textContent.trim(),
      price: button.dataset.price,
      image: button.dataset.image || image.getAttribute('src'),
      alt: image.alt,
      href: imageLink.getAttribute('href'),
      category: card.dataset.categoria || ''
    };
  }

  function isSaved(item) {
    var key = keyFor(item);
    return readFavorites().some(function (saved) { return keyFor(saved) === key; });
  }

  function updateButton(button, saved) {
    button.classList.toggle('is-favorite', saved);
    button.setAttribute('aria-pressed', saved ? 'true' : 'false');
    button.setAttribute('aria-label', saved ? 'Treu dels favorits' : 'Afegeix als favorits');
    button.title = saved ? 'Treu dels favorits' : 'Afegeix als favorits';
  }

  function makeFavoriteButton(item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'favorite-toggle';
    button.innerHTML = HEART;
    updateButton(button, isSaved(item));
    button.addEventListener('click', function () {
      var favorites = readFavorites();
      var key = keyFor(item);
      var index = favorites.findIndex(function (saved) { return keyFor(saved) === key; });
      if (index === -1) favorites.push(item);
      else favorites.splice(index, 1);
      writeFavorites(favorites);
      updateButton(button, index === -1);
      var pageGrid = document.getElementById('favorites-grid');
      if (pageGrid) renderFavorites(pageGrid);
      document.querySelectorAll('.product-card').forEach(function (card) {
        var other = card.querySelector('.favorite-toggle');
        if (other && card !== button.closest('.product-card')) {
          var otherItem = cardData(card);
          updateButton(other, isSaved(otherItem));
        }
      });
    });
    return button;
  }

  function renderCollection() {
    document.querySelectorAll('.product-card').forEach(function (card) {
      if (!card.querySelector('.favorite-toggle')) {
        card.appendChild(makeFavoriteButton(cardData(card)));
      }
    });
  }

  function makeCard(item) {
    var card = document.createElement('article');
    card.className = 'product-card';
    var imageLink = document.createElement('a');
    imageLink.className = 'product-image';
    imageLink.href = item.href || '#';
    var image = document.createElement('img');
    image.src = item.image;
    image.alt = item.alt || item.name;
    imageLink.appendChild(image);
    card.appendChild(imageLink);

    var name = document.createElement('h3');
    name.className = 'product-name';
    name.textContent = item.name;
    card.appendChild(name);

    var price = document.createElement('p');
    price.className = 'product-price';
    price.textContent = Number(item.price).toFixed(2).replace('.', ',') + ' EUR';
    card.appendChild(price);

    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'product-button obrir-popup';
    add.dataset.id = item.id;
    add.dataset.name = item.name;
    add.dataset.price = item.price;
    add.dataset.image = item.image;
    add.textContent = 'Afegeix a la bossa';
    card.appendChild(add);
    card.appendChild(makeFavoriteButton(item));
    return card;
  }

  function renderFavorites(grid) {
    var favorites = readFavorites();
    grid.replaceChildren();
    favorites.forEach(function (item) { grid.appendChild(makeCard(item)); });
    var empty = document.getElementById('favorites-empty');
    if (empty) empty.hidden = favorites.length > 0;
    if (window.MollPopup && typeof window.MollPopup.bind === 'function') {
      window.MollPopup.bind(grid);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var favoritesGrid = document.getElementById('favorites-grid');
    if (favoritesGrid) renderFavorites(favoritesGrid);
    else renderCollection();
  });
})();
