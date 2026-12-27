/* MOLL — animació d'entrada de la secció de campanya */
(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    if (!elements.length) return;
  
    document.body.classList.add('reveal-ready');
  
    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      elements.forEach(element => element.classList.add('is-visible'));
      return;
    }
  
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.18,
      rootMargin: '0px 0px -40px 0px'
    });
  
    elements.forEach(element => observer.observe(element));
  })();