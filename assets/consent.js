/* Cookie choice (all pages).
   Google Analytics stays off until the visitor accepts. Decline also stops our own visit and tap counts.
   A Global Privacy Control signal from the browser counts as Decline. */
(function(){
  var KEY = 'gsa_consent', YEAR = 365*24*60*60*1000, waiting = [], box = null, opener = null;
  function saved(){
    try{ var v = JSON.parse(localStorage.getItem(KEY)||'null'); if(v && (v.choice==='yes'||v.choice==='no') && Date.now()-v.at < YEAR) return v.choice; }catch(e){}
    return '';
  }
  var now = saved();
  var signal = navigator.globalPrivacyControl === true;
  function choice(){ return now || (signal ? 'no' : ''); }
  function forget(){
    try{ sessionStorage.removeItem('gsa_src'); }catch(e){}
    var host = location.hostname, parent = host.replace(/^www\./,'');
    document.cookie.split(';').forEach(function(c){
      var n = c.split('=')[0].trim();
      if(!/^_ga|^_gid|^_gat/.test(n)) return;
      ['', '; domain='+host, '; domain=.'+parent].forEach(function(d){ document.cookie = n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+d; });
    });
  }
  function choose(c){
    var before = choice(); now = c;
    try{ localStorage.setItem(KEY, JSON.stringify({ choice:c, at:Date.now() })); }catch(e){}
    hide();
    if(c==='yes') waiting.splice(0).forEach(function(f){ f(); });
    else { waiting = []; forget(); if(before==='yes' && window.gtag){ location.reload(); } }   // Analytics was already running: reload without it
  }
  function hide(){ if(!box) return; box.remove(); box = null; if(opener && opener.focus) opener.focus(); opener = null; }
  function show(from){
    if(box){ box.querySelector('button').focus(); return; }
    opener = from || null;
    var css = document.querySelector('link[href*="assets/site.css"]');
    var root = css ? css.getAttribute('href').split('assets/')[0] : '/';
    box = document.createElement('section');
    box.className = 'g-cookie'; box.setAttribute('aria-label','Cookie choices');
    box.innerHTML = '<p>We would like to use Google Analytics cookies to see how visitors use this site. The site works either way. <a href="'+root+'privacy.html">Privacy Policy</a></p>'
      + '<div><button type="button" class="g-btn g-btn-navy g-btn-sm" data-c="no">Decline</button><button type="button" class="g-btn g-btn-navy g-btn-sm" data-c="yes">Accept</button></div>';
    box.addEventListener('click', function(e){ var b = e.target.closest('[data-c]'); if(b) choose(b.getAttribute('data-c')); });
    box.addEventListener('keydown', function(e){ if(e.key==='Escape' && choice()) hide(); });
    var skip = document.querySelector('.g-skip');                       // early in the page, so keyboard users reach it first
    if(skip) skip.after(box); else document.body.prepend(box);
    if(from) box.querySelector('button').focus();
  }
  window.gsaConsent = {
    declined: function(){ return choice()==='no'; },
    whenAccepted: function(f){ if(choice()==='yes') f(); else waiting.push(f); }   // runs now, or later if the visitor accepts
  };
  if(choice()==='no') forget();
  function start(){
    if(!choice()) show();
    document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-g-cookies]'); if(b) show(b); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
