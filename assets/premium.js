/* Homepage effects. No libraries, no network requests, no storage. If this file fails, the page still shows everything. */
(function(){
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
