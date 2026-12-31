/* Homepage effects. No libraries, no network requests, no storage. If this file fails, the page still shows everything. */
(function(){
  // Vehicle photos are large: fetch them only when the visitor scrolls near them.
  if('IntersectionObserver' in window) window.gsaDeferImages = function(box){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ var i = en.target.querySelector('img[data-src]'); if(i){ i.src = i.getAttribute('data-src'); i.removeAttribute('data-src'); } io.unobserve(en.target); } });
    }, { rootMargin:'300px 0px' });
    box.querySelectorAll('img[src]').forEach(function(i){ i.setAttribute('data-src', i.getAttribute('src')); i.removeAttribute('src'); io.observe(i.parentNode); });
  };

  // Card highlight follows the mouse. Delegated, so vehicle cards added later work too.
  document.addEventListener('pointermove', function(e){
    if(e.pointerType !== 'mouse' || !e.target.closest) return;
    var card = e.target.closest('.g-division,.g-card,.g-scard,.g-vcard'); if(!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive:true });

  // Gentle fade-in for blocks that are still below the screen.
  if(!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.remove('g-wait'); io.unobserve(en.target); } });
  }, { rootMargin:'0px 0px -40px 0px' });
  document.querySelectorAll('.g-reveal').forEach(function(el){
    if(el.getBoundingClientRect().top > innerHeight){ el.classList.add('g-wait'); io.observe(el); }
  });
})();
