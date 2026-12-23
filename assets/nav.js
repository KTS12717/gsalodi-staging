/* Golden State Automotive — slide-out navigation (all pages).
   Hamburger stays in the upper-left on every screen size. */
(function(){
  var drawer = document.getElementById('g-drawer');
  var burger = document.getElementById('g-burger');
  if(!drawer || !burger) return;
  var panel = drawer.querySelector('.g-drawer-panel');
  var lastFocus = null;
  function focusables(){ return [].slice.call(panel.querySelectorAll('a[href],button:not([disabled])')).filter(function(el){ return el.offsetParent !== null; }); }
  function open(){
    lastFocus = document.activeElement;
    drawer.hidden = false;
    // next frame → CSS transition runs
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ drawer.classList.add('g-open'); }); });
    burger.setAttribute('aria-expanded','true');
    document.documentElement.classList.add('g-lock');
    setTimeout(function(){ var c = drawer.querySelector('.g-drawer-close'); if(c) c.focus(); }, 60);
  }
  function close(returnFocus){
    if(drawer.hidden) return;
    drawer.classList.remove('g-open');
    burger.setAttribute('aria-expanded','false');
    document.documentElement.classList.remove('g-lock');
    var done = function(){ drawer.hidden = true; };
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else setTimeout(done, 300);
    if(returnFocus !== false && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.gsaCloseMenu = close;
  burger.addEventListener('click', function(){ drawer.hidden ? open() : close(); });
  drawer.querySelectorAll('[data-g-close]').forEach(function(b){ b.addEventListener('click', function(){ close(); }); });
  document.addEventListener('keydown', function(e){
    if(drawer.hidden) return;
    if(e.key === 'Escape'){ e.preventDefault(); close(); return; }
    if(e.key === 'Tab'){                      // keep focus inside the open menu
      var f = focusables(); if(!f.length) return;
      var first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  // Expandable categories
  drawer.querySelectorAll('.g-dn-toggle').forEach(function(t){
    t.addEventListener('click', function(){
      var sub = document.getElementById(t.getAttribute('aria-controls'));
      var openNow = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', openNow ? 'true' : 'false');
      if(sub) sub.hidden = !openNow;
    });
  });
  // Any link inside the menu closes it (same-page anchors included)
  drawer.querySelectorAll('a[href]').forEach(function(a){ a.addEventListener('click', function(){ close(false); }); });
  // Footer year
  document.querySelectorAll('[data-g-year]').forEach(function(el){ el.textContent = new Date().getFullYear(); });
})();
