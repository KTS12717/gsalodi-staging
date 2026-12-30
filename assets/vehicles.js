// =============================================================
// Used vehicles: search list (/used-vehicles/) and vehicle page (/used-vehicles/details/?id=…).
// Loaded by gsa.js only where it is needed. Vehicles come live from the Admin portal.
// =============================================================
const FEES = 'Plus government fees and taxes, any finance charges, any dealer document processing charge, any electronic filing charge and any emission testing charge.';
const $ = (s, r=document) => r.querySelector(s);
const has = x => x!=null && x!=='';
const num = n => Number(n).toLocaleString('en-US');
const titleOf = v => [v.year, v.make, v.model, v.trim].filter(Boolean).join(' ');
const priceOf = v => Number(v.price) > 0 ? '$' + num(v.price) : 'Call for price';
const milesOf = v => has(v.miles) ? num(v.miles) + ' miles' : 'Call for mileage';
const safeUrl = u => /^https:\/\//i.test(String(u||'')) ? String(u) : '';

// Listings whose facts did not match their CARFAX report on 2026-12-29. Price, mileage and details stay off the public pages
// until the listing itself is corrected in Admin; then the hold ends by itself. Keep in step with index.html.
function heldListing(v){
  if(v.id==='v_1793992631052') return !(Number(v.miles)>100000 && /rental/i.test(v.description||''));   // 2013 Town and Country
  if(v.id==='v_1798506817524') return !/revived\s+salvage/i.test(v.description||'');                               // 2011 MDX
  return false;
}
const strip = v => heldListing(v) ? { ...v, held:true, price:'', miles:null, description:'', features:[] } : v;

export async function initVehicles({ load, esc, logEvent }){
  const grid = $('[data-g-vehicles]'), page = $('[data-g-vehicle]');
  let all;
  try{ all = (await load()).filter(v => v && !v.hidden).map(strip); }
  catch(e){
    console.warn('vehicles', e);                       // the list page keeps its "call us" message
    if(page) page.innerHTML = notice('We could not load this vehicle', 'Please refresh the page, or call (209) 251-7597 and we will tell you about it.');
    return;
  }
  if(grid) list(grid, all.filter(v => v.status!=='sold'), esc);
  if(page) detail(page, all, esc, logEvent);
}

function notice(h, p){
  return `<div class="g-reviews-fallback"><h2 class="g-h3">${h}</h2><p style="color:var(--g-muted);margin:0 0 18px">${p}</p><a class="g-btn g-btn-navy" href="../">See all vehicles for sale</a></div>`;
}

// ---------- List with search ----------
function card(v, esc){
  const t = titleOf(v), badges = [];
  if((v.videos||[]).length) badges.push('Video');
  if(safeUrl(v.carfaxUrl)||safeUrl(v.carfaxPdf)) badges.push('Carfax');
  if((v.repairs||[]).length) badges.push('Service records');
  const meta = [milesOf(v), v.engine, v.transmission].filter(Boolean);
  const img = safeUrl((v.photos||[])[0]);
  return `<a class="g-vcard" href="${v.held?'tel:+12092517597':'details/?id='+encodeURIComponent(v.id)}">
    <div class="g-vcard-img">${img?`<img src="${esc(img)}" alt="${esc(t)}" width="800" height="600" loading="lazy" decoding="async">`:''}${badges.length?`<div class="g-vbadges">${badges.map(b=>`<span class="g-vbadge">${b}</span>`).join('')}</div>`:''}</div>
    <div class="g-vcard-body"><span class="g-vcard-kicker">${esc(v.year)} · ${esc(v.make)}</span>
    <h3 class="g-vcard-title" style="margin:0">${esc([v.model, v.trim].filter(Boolean).join(' '))}</h3>
    <span class="g-vcard-price">${priceOf(v)}</span>
    <span class="g-vcard-meta">${meta.map(m=>`<span>${esc(m)}</span>`).join('')}</span>
    ${v.vin?`<span class="g-vcard-vin">VIN ${esc(v.vin)}</span>`:''}
    <span class="g-link g-vcard-more">${v.held?'Call for details':'View details'}</span></div></a>`;
}

function list(grid, cars, esc){
  const count = $('[data-g-vehicle-count]'), form = $('[data-g-vsearch]');
  const pick = $('[data-g-vehicle-select]');
  if(pick) pick.insertAdjacentHTML('beforeend', cars.map(v => `<option>${esc(titleOf(v))}</option>`).join('') );
  if(!cars.length){ if(count) count.textContent = 'No vehicles are listed right now. Tell us what you are looking for below.'; return; }
  const F = form.elements;
  F.make.insertAdjacentHTML('beforeend', [...new Set(cars.map(v=>v.make).filter(Boolean))].sort().map(m=>`<option>${esc(m)}</option>`).join(''));
  const names = ['q','make','price','miles','sort'];
  const u = new URLSearchParams(location.search);
  names.forEach(n => { if(u.get(n)) F[n].value = u.get(n); if(F[n].tagName==='SELECT' && F[n].selectedIndex<0) F[n].selectedIndex = 0; });
  form.hidden = false;
  const by = {
    new: (a,b)=>String(b.addedDate||'').localeCompare(String(a.addedDate||'')),
    pl: (a,b)=>(Number(a.price)||1e9)-(Number(b.price)||1e9), ph: (a,b)=>(Number(b.price)||0)-(Number(a.price)||0),
    ml: (a,b)=>(has(a.miles)?Number(a.miles):1e9)-(has(b.miles)?Number(b.miles):1e9), yn: (a,b)=>(+b.year||0)-(+a.year||0),
  };
  const draw = () => {
    const words = F.q.value.toLowerCase().split(/\s+/).filter(Boolean), mk = F.make.value, mp = +F.price.value, mm = +F.miles.value;
    const out = cars.filter(v => {
      const t = [titleOf(v), v.color, v.engine, v.drivetrain, v.vin, v.description, ...(v.features||[])].join(' ').toLowerCase();
      return words.every(w=>t.includes(w)) && (!mk||v.make===mk) && (!mp||(Number(v.price)>0 && Number(v.price)<=mp)) && (!mm||(has(v.miles) && Number(v.miles)<=mm));
    }).sort(by[F.sort.value]||by.new);
    const filtered = words.length||mk||mp||mm;
    if(count) count.textContent = filtered ? `${out.length} of ${cars.length} vehicles match` : `${cars.length} ${cars.length===1?'vehicle':'vehicles'} available`;
    $('[data-g-vclear]').hidden = !filtered;
    grid.innerHTML = out.length ? out.map(v=>card(v, esc)).join('')
      : `<div class="g-reviews-fallback" style="grid-column:1/-1"><h3 class="g-h3">Nothing on the lot matches that search</h3><p style="color:var(--g-muted);margin:0 0 18px">Clear a filter, or tell us what you want and we will let you know what we have.</p><a class="g-btn g-btn-navy" href="#ask">Tell us what you want</a></div>`;
    const p = new URLSearchParams(location.search);
    names.forEach(n => { const x = F[n].value.trim(); if(x && !(n==='sort'&&x==='new')) p.set(n,x); else p.delete(n); });
    try{ history.replaceState(history.state, '', location.pathname + (p.toString()?'?'+p:'') + location.hash); }catch(_){}
  };
  form.addEventListener('input', draw);
  form.addEventListener('submit', e => { e.preventDefault(); draw(); });
  $('[data-g-vclear]').addEventListener('click', () => { ['q','make','price','miles'].forEach(n=>F[n].value=''); draw(); F.q.focus(); });
  draw();
}

// ---------- One vehicle ----------
function video(raw, esc, poster){
  const u = safeUrl(raw); if(!u) return '';
  let m, src = '';
  if(/firebasestorage\.googleapis\.com/i.test(u) || /\.(mp4|mov|webm|m4v|ogv)(\?|$)/i.test(u)) return `<video controls playsinline preload="metadata"><source src="${esc(u)}"></video>`;
  if((m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/))) src = 'https://www.youtube.com/embed/'+m[1];
  else if((m = u.match(/instagram\.com\/(?:reel|reels|p|tv)\/([\w-]+)/))) src = `https://www.instagram.com/p/${m[1]}/embed/`;
  else if((m = u.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/))) src = 'https://www.tiktok.com/embed/v2/'+m[1];
  else if(/facebook\.com\/(?:watch|.+\/videos\/|share\/v\/)|fb\.watch\//i.test(u)) src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&width=560`;
  else if((m = u.match(/vimeo\.com\/(\d+)/))) src = 'https://player.vimeo.com/video/'+m[1];
  if(/youtube\.com\/embed/.test(src)) return `<button type="button" class="g-vd-play" data-play="${esc(src)}" aria-label="Play the video">${poster?`<img src="${esc(poster)}" alt="">`:''}<span>▶ Play video</span></button>`;   // the player loads only when tapped
  if(!src) return `<a class="g-btn g-btn-ghost g-light" href="${esc(u)}" target="_blank" rel="noopener">Watch the video</a>`;
  return `<iframe data-src="${esc(src)}" title="Vehicle video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
}

function head(v, t, sold){
  const url = 'https://www.gsalodi.com/used-vehicles/details/?id=' + encodeURIComponent(v.id);
  document.title = `${t} for sale in Lodi, CA | Golden State Automotive`;
  const desc = `${t}${sold?' (sold)':`, ${priceOf(v)}, ${milesOf(v)}`}. See photos and details at Golden State Automotive Group, 4 Houston Ln, Lodi, CA. (209) 251-7597.`;
  $('meta[name=description]').content = desc;
  const c = document.createElement('link'); c.rel = 'canonical'; c.href = url; document.head.appendChild(c);
  if(sold){ noindex(); return; }
  const ld = { '@context':'https://schema.org', '@type':'Car', name:t, url, vehicleModelDate:String(v.year||''), brand:{'@type':'Brand',name:v.make}, model:v.model, itemCondition:'https://schema.org/UsedCondition' };
  const add = (k,x) => { if(has(x)) ld[k] = x; };
  add('vehicleIdentificationNumber', v.vin); add('vehicleConfiguration', v.trim); add('color', v.color); add('vehicleInteriorColor', v.interior); add('vehicleTransmission', v.transmission);
  if(v.engine) ld.vehicleEngine = {'@type':'EngineSpecification', name:v.engine};
  if(has(v.miles)) ld.mileageFromOdometer = {'@type':'QuantitativeValue', value:Number(v.miles), unitCode:'SMI'};
  const ph = (v.photos||[]).filter(safeUrl); if(ph.length) ld.image = ph;
  if(Number(v.price)>0) ld.offers = {'@type':'Offer', url, price:Number(v.price), priceCurrency:'USD', availability:'https://schema.org/InStock', itemCondition:'https://schema.org/UsedCondition', seller:{'@id':'https://www.gsalodi.com/#business'}};
  const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s);
}
function noindex(){ const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); }

function detail(page, all, esc, logEvent){
  const id = new URLSearchParams(location.search).get('id');
  const v = all.find(x => x.id===id), ask = $('#ask');
  if(!v){
    noindex(); if(ask) ask.hidden = true;
    page.innerHTML = notice('This vehicle is no longer listed', 'It may have been sold. See what is on the lot now, or call (209) 251-7597.');
    return;
  }
  const t = titleOf(v), sold = v.status==='sold';
  if(v.held && !sold){
    noindex(); if(ask) ask.hidden = true;
    page.innerHTML = notice('We are updating this listing', `Call (209) 251-7597 to ask about the ${esc(t)}.`);
    return;
  }
  head(v, t, sold);
  $('[data-g-vcrumb]').textContent = t;
  const media = [...(v.videos||[]).map(u=>video(u, esc, safeUrl((v.photos||[])[0]))).filter(Boolean),
    ...(v.photos||[]).filter(safeUrl).map((u,i)=>`<img data-src="${esc(u)}" alt="${esc(t)}, photo ${i+1}" decoding="async">`)];
  const specs = [['Mileage', has(v.miles)?num(v.miles):'Call for mileage'],['Engine',v.engine],['Transmission',v.transmission],['Drivetrain',v.drivetrain],['Fuel economy',v.mpg],['Exterior color',v.color],['Interior',v.interior],['VIN',v.vin]].filter(s=>has(s[1]));
  const fax = safeUrl(v.carfaxUrl)||safeUrl(v.carfaxPdf);
  const recs = [...(v.repairs||[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const drive = '../../schedule/?service=' + encodeURIComponent('Test Drive (Pre-Owned Vehicle)') + '&vehicle=' + encodeURIComponent(t + (v.vin?' — VIN '+v.vin:''));
  page.innerHTML = `
  <div class="g-vd-top"><div>
    ${media.length?`<div class="g-vd-gal"><div class="g-vd-track" tabindex="0" role="group" aria-label="Photos and video of the ${esc(t)}">${media.map(m=>`<div class="g-vd-slide">${m}</div>`).join('')}</div>
      ${media.length>1?`<button type="button" class="g-vd-nav g-vd-prev" aria-label="Previous photo">‹</button><button type="button" class="g-vd-nav g-vd-next" aria-label="Next photo">›</button><span class="g-vd-count" aria-hidden="true">1 / ${media.length}</span>`:''}</div>`
      :'<div class="g-note">Photos are on the way. Call (209) 251-7597 and we will tell you about this vehicle.</div>'}
  </div>
  <div class="g-vd-buy">
    <h1 class="g-h2">${esc(t)}</h1>
    ${sold?'<p class="g-vd-price">Sold</p><p class="g-lead" style="font-size:16px">This vehicle has been sold. Tell us what you are looking for, or see what is on the lot now.</p><a class="g-btn g-btn-navy g-btn-block" href="../">See vehicles for sale</a>'
    :`<p class="g-vd-price">${priceOf(v)}</p><p class="g-vd-miles">${milesOf(v)}</p>
    <div class="g-vd-cta"><a class="g-btn g-btn-gold g-btn-block" href="tel:+12092517597">Call (209) 251-7597</a>
    <a class="g-btn g-btn-navy g-btn-block" href="#ask">Ask about this vehicle</a>
    <a class="g-btn g-btn-ghost g-btn-block" href="${esc(drive)}">Request a test drive</a></div>
    ${fax?`<a class="g-link" href="${esc(fax)}" target="_blank" rel="noopener">View the Carfax report</a>`:''}
    <p class="g-disclaimer">${FEES} Subject to prior sale.</p>`}
  </div></div>
  <div class="g-vd-info">
    <section><h2 class="g-h3">Vehicle details</h2><table class="g-table"><tbody>${specs.map(s=>`<tr><th scope="row">${s[0]}</th><td>${esc(s[1])}</td></tr>`).join('')}</tbody></table></section>
    <section><h2 class="g-h3">About this vehicle</h2><p style="white-space:pre-line">${esc(v.description||'Call us for more details about this vehicle.')}</p>
    ${(v.features||[]).length?`<ul class="g-vd-feats">${v.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
    ${recs.length?`<h2 class="g-h3" style="margin-top:28px">Work done at our shop</h2><ul class="g-vd-recs">${recs.map(r=>`<li><strong>${esc(new Date(r.date+'T12:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}))}</strong> ${esc(r.description)}${r.technician?` · ${esc(r.technician)}`:''}${r.cost?` · $${Number(r.cost).toFixed(2)}`:''}</li>`).join('')}</ul>`:''}</section>
  </div>`;
  gallery(page);
  const f = $('form', ask); if(f){ f.elements.vehicle.value = t + (v.vin?` (VIN ${v.vin})`:''); if(sold) f.elements.topic.value = 'I am looking for a different vehicle'; }
  if(!sold) logEvent('vehicle_view', { vehicle: t.slice(0,100) });
}

// Swipeable photos. Only the photo on screen and the next one are downloaded.
function gallery(page){
  const track = $('.g-vd-track', page); if(!track) return;
  const slides = [...track.children], cnt = $('.g-vd-count', page);
  const at = () => Math.round(track.scrollLeft / (track.clientWidth||1));
  const load = i => [i, i+1].forEach(k => { const m = slides[k] && $('[data-src]', slides[k]); if(m){ m.src = m.dataset.src; m.removeAttribute('data-src'); } });
  const go = d => { const i = (at()+d+slides.length)%slides.length; load(i); track.scrollTo({left:i*track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); };
  let last = 0;
  track.addEventListener('scroll', () => { const i = at(); if(i===last) return; const v = $('video', slides[last]); if(v) v.pause(); last = i; load(i); if(cnt) cnt.textContent = `${i+1} / ${slides.length}`; }, {passive:true});
  track.addEventListener('keydown', e => { if(e.key==='ArrowRight'){ e.preventDefault(); go(1); } if(e.key==='ArrowLeft'){ e.preventDefault(); go(-1); } });
  $('.g-vd-prev', page)?.addEventListener('click', ()=>go(-1)); $('.g-vd-next', page)?.addEventListener('click', ()=>go(1));
  track.addEventListener('click', e => { const b = e.target.closest('[data-play]'); if(!b) return; const f = document.createElement('iframe'); f.src = b.dataset.play+'?autoplay=1&playsinline=1'; f.title = 'Vehicle video'; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; b.replaceWith(f); });
  load(0);
}
