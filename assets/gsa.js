// =============================================================
// Golden State Automotive — shared script for the public pages
// (service pages, Schedule, Estimate, Fleet, Specials, About).
// Uses the SAME Firebase project as the main site (gsalodi).
// =============================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, doc, setDoc, getDoc, getDocs, collection } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js';

const app = initializeApp({
  apiKey: "AIzaSyBwHageirNt1v8XQJ-2j-Mk7g2bYpOgs4k",
  authDomain: "gsalodi.firebaseapp.com",
  projectId: "gsalodi",
  storageBucket: "gsalodi.firebasestorage.app",
  messagingSenderId: "584903378618",
  appId: "1:584903378618:web:332b14df0100cefcfd2483"
});
const db = getFirestore(app);
const storage = getStorage(app);

const SHOP_EMAIL = 'goldenstate1auto@gmail.com';
const SHOP_PHONE = '(209) 251-7597';
export const SMS_CONSENT_TEXT = 'By checking this box, I consent to receive SMS messages from Golden State Automotive Group LLC related to Customer care and Marketing at the phone number provided above. The SMS frequency may vary. Message and data rates may apply. For assistance, reply HELP. Reply STOP to opt out of receiving text messages. Please review our Privacy Policy and Terms & Conditions.';

// Cookie choice (assets/consent.js). Without it, Analytics stays off.
const consent = window.gsaConsent || { declined:()=>false, whenAccepted:()=>{} };

const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- Header / menu / motion ----------
function initUI(){
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add('g-in'); io.unobserve(e.target);} }), {threshold:.08}) : null;
  $$('.g-reveal').forEach(el => io ? io.observe(el) : el.classList.add('g-in'));
}

// ---------- Visit source, call taps, AI-assistant referrals (anonymous counts, no personal data) ----------
const AI_HOSTS = {'chatgpt.com':'ChatGPT','chat.openai.com':'ChatGPT','perplexity.ai':'Perplexity','www.perplexity.ai':'Perplexity','claude.ai':'Claude','gemini.google.com':'Gemini','copilot.microsoft.com':'Copilot','www.bing.com':'Bing','bing.com':'Bing'};
export function classifyRef(host, utm){
  if(utm) return /chatgpt|openai/i.test(utm)?'AI assistant':(/google/i.test(utm)?'Google':(/facebook|instagram|tiktok|snap/i.test(utm)?'Social':'Campaign'));
  if(!host) return 'Direct';
  if(['chatgpt.com','chat.openai.com','perplexity.ai','www.perplexity.ai','claude.ai','gemini.google.com','copilot.microsoft.com'].includes(host)) return 'AI assistant';
  if(/(^|\.)google\./.test(host)) return 'Google';
  if(/(^|\.)bing\.com$/.test(host)) return 'Bing';
  if(/facebook|instagram|tiktok|snapchat|t\.co$|x\.com/.test(host)) return 'Social';
  if(/yelp\.com/.test(host)) return 'Yelp';
  return 'Other';
}
function firstTouch(){
  try{
    let v = JSON.parse(sessionStorage.getItem('gsa_src')||'null');
    if(v) return v;
    let host = ''; try{ host = document.referrer ? new URL(document.referrer).hostname : ''; }catch(_){}
    if(host === location.hostname) host = '';
    const utm = new URLSearchParams(location.search).get('utm_source') || '';
    v = { host, utm, source: classifyRef(host, utm), landing: location.pathname, at: new Date().toISOString(), isNew: true };
    if(!consent.declined()) sessionStorage.setItem('gsa_src', JSON.stringify({...v, isNew:false}));
    return v;
  } catch(_){ return { source:'Unknown' }; }
}
const SRC = firstTouch();
// Google Analytics property registered to this site's Firebase project. Admin can override or remove it.
const GA4_DEFAULT = 'G-8RZF66NE66';
const gaQueue = [];
function gaEvent(name, params){ if(window.gtag) window.gtag('event', name, params||{}); else if(gaQueue.length<20) gaQueue.push([name, params||{}]); }
async function logEvent(type, extra){
  if(consent.declined()) return;
  if(type!=='visit') gaEvent(type, extra);
  try{
    const id = 'ev_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    await setDoc(doc(db,'events',id), { id, type, at:new Date().toISOString(), page: location.pathname.slice(0,120), source: SRC.source||'Unknown', host: (SRC.host||'').slice(0,80), ...(extra||{}) });
  } catch(_){}
}
function initTracking(){
  if(SRC.isNew){ logEvent('visit'); if(SRC.source==='AI assistant') logEvent('ai_referral', { assistant: AI_HOSTS[SRC.host] || SRC.utm || SRC.host }); }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="tel:"]'); if(a) logEvent('call_click'); const d = e.target.closest('a[href*="google.com/maps/dir"]'); if(d) logEvent('directions_click'); }, true);
}
async function initGA(){
  const sc = await getSite(); const id = String(sc.ga4Id===undefined ? GA4_DEFAULT : sc.ga4Id||'').trim();   // removing the ID in Admin turns Analytics off
  if(!/^G-[A-Z0-9]{4,}$/.test(id)) return;
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id='+id; document.head.appendChild(s);
  window.dataLayer = window.dataLayer || []; window.gtag = function(){ dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', id);
  gaQueue.splice(0).forEach(e => window.gtag('event', e[0], e[1]));
}

// ---------- Site content (owner photos) ----------
let siteContent = null;
async function getSite(){
  if(siteContent) return siteContent;
  try { const d = await getDoc(doc(db,'site','content')); siteContent = d.exists() ? d.data() : {}; }
  catch(e){ console.warn('site content', e); siteContent = {}; }
  return siteContent;
}
async function applyPhotos(){
  const targets = $$('[data-svc-photo]');
  if(!targets.length) return;
  const sc = await getSite();
  const map = sc.servicePhotos || {};
  targets.forEach(el => {
    const key = el.getAttribute('data-svc-photo');
    const url = map[key];
    if(!url) return;               // keep the designed navy panel — never a broken image
    const img = new Image();
    img.alt = el.getAttribute('data-alt') || '';
    img.decoding = 'async';
    img.onload = () => { el.innerHTML=''; el.appendChild(img); el.classList.add('g-has-photo'); };
    img.src = url;
  });
}

// ---------- Specials ----------
function todayISO(){ const d=new Date(); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); }
export function liveSpecials(list){
  const t = todayISO();
  return list.filter(s => s.active && (!s.expires || s.expires >= t)).sort((a,b)=>(a.sort??99)-(b.sort??99) || String(a.expires||'9').localeCompare(String(b.expires||'9')));
}
export function specialCard(s, base){
  const exp = s.expires ? new Date(s.expires+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) : '';
  return `<article class="g-special">
    <div class="g-special-img">${s.photo?`<img src="${esc(s.photo)}" alt="${esc(s.title)}" loading="lazy">`:`<img src="${base||''}assets/img/services/gsa-${gsaSpecialPhoto(s)}-lodi.webp" alt="" loading="lazy" width="768" height="432">`}</div>
    <div class="g-special-body">
      ${exp?`<span class="g-special-exp">Offer ends ${esc(exp)}</span>`:''}
      <h3 class="g-h3" style="margin-top:6px">${esc(s.title)}</h3>
      ${s.price?`<div class="g-special-price">${esc(s.price)}</div>`:''}
      ${s.description?`<p style="color:var(--g-muted);margin:0">${esc(s.description)}</p>`:''}
      ${s.terms?`<p class="g-special-terms">${esc(s.terms)}</p>`:'<div style="height:16px"></div>'}
      <a class="g-btn g-btn-navy g-btn-sm" style="margin-top:auto;align-self:flex-start" href="${base}schedule/?service=${encodeURIComponent(s.service||'Other')}&special=${encodeURIComponent(s.title)}">Schedule this service</a>
    </div></article>`;
}
async function renderSpecials(){
  const boxes = $$('[data-g-specials]');
  if(!boxes.length) return;
  let list = [];
  try { const snap = await getDocs(collection(db,'specials')); list = liveSpecials(snap.docs.map(d=>d.data())); }
  catch(e){ console.warn('specials', e); }
  boxes.forEach(box => {
    const base = box.getAttribute('data-base') || '';
    const mode = box.getAttribute('data-g-specials');
    const items = mode==='featured' ? list.filter(s=>s.featured) : list;
    const wrap = box.closest('[data-g-specials-wrap]');
    if(!items.length){
      if(mode==='featured' && wrap) wrap.hidden = true;
      else box.innerHTML = `<div class="g-reviews-fallback" style="grid-column:1/-1"><h3 class="g-h3">No promotions are running right now</h3><p style="color:var(--g-muted);margin:0 0 18px">Check back soon, or call us at ${SHOP_PHONE} to ask about current pricing.</p><a class="g-btn g-btn-navy" href="${base}schedule/">Schedule Service</a></div>`;
      return;
    }
    if(wrap) wrap.hidden = false;
    box.innerHTML = items.map(s=>specialCard(s, base)).join('');
  });
}

// ---------- Forms ----------
const FORMS = {
  appointment: { col:'appointments', prefix:'A', label:'Appointment request' },
  estimate:    { col:'estimates',    prefix:'E', label:'Estimate request' },
  fleet:       { col:'fleetInquiries', prefix:'F', label:'Fleet service inquiry' },
  contact:     { col:'contactRequests', prefix:'C', label:'Website message' },
};
const digits = s => String(s||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
const fmtPhone = d => d.length===10 ? `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}` : d;
function refCode(prefix){ return prefix + '-' + Date.now().toString(36).toUpperCase().slice(-6); }

// Shop hours → appointment times
const SLOTS = { 1:[9,16], 2:[9,16], 3:[9,16], 4:[9,16], 5:[9,11], 6:[9,13] }; // last start hour
function fillTimes(dateInput, timeSel){
  const v = dateInput.value;
  const keep = timeSel.value;
  timeSel.innerHTML = '<option value="">Select a time</option>';
  if(!v) return;
  const day = new Date(v+'T12:00').getDay();
  const r = SLOTS[day];
  if(!r){ timeSel.innerHTML = '<option value="">Closed on Sunday — pick another day</option>'; return; }
  for(let h=r[0]; h<=r[1]; h++){
    for(const m of [0,30]){
      if(h===r[1] && m===30) continue;
      const label = new Date(2000,0,1,h,m).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
      timeSel.insertAdjacentHTML('beforeend', `<option${label===keep?' selected':''}>${label}</option>`);
    }
  }
}

async function scramble(t){ try{ return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join(''); }catch(_){ return String(Math.random()); } }
// Earlier versions kept the phone number and message in these keys. Remove them.
try{ Object.keys(localStorage).filter(k=>k.startsWith('gsa_dup_') && !/^gsa_dup_[0-9a-f]{64}$/.test(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){}

function setErr(field, msg){
  const wrap = field.closest('.g-field') || field.closest('fieldset');
  if(!wrap) return;
  wrap.classList.toggle('g-invalid', !!msg);
  let e = wrap.querySelector('.g-field-err');
  if(msg){ if(!e){ e=document.createElement('div'); e.className='g-field-err'; wrap.appendChild(e);} e.textContent = msg; e.id = (field.id||field.name)+'-err'; field.setAttribute('aria-invalid','true'); field.setAttribute('aria-describedby', e.id); }
  else { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }
}

function validate(form, kind){
  let first = null;
  const bad = (el,msg) => { setErr(el,msg); if(!first) first = el; };
  $$('input,select,textarea', form).forEach(el => setErr(el,''));
  $$('[required]', form).forEach(el => {
    if(el.type==='checkbox' ? !el.checked : !String(el.value).trim()) bad(el, 'This field is required.');
  });
  const ph = form.elements.phone;
  if(ph && ph.value.trim() && digits(ph.value).length!==10) bad(ph, 'Enter a 10-digit phone number.');
  const em = form.elements.email;
  if(em && em.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim())) bad(em, 'Enter a valid email address.');
  const yr = form.elements.vehicleYear;
  if(yr && yr.value.trim()){ const y = +yr.value; if(!(y>=1950 && y<=new Date().getFullYear()+1)) bad(yr,'Enter a valid year.'); }
  if(kind==='appointment'){
    const d = form.elements.preferredDate;
    if(d && d.value){
      if(d.value < todayISO()) bad(d,'Choose today or a future date.');
      else if(new Date(d.value+'T12:00').getDay()===0) bad(d,'We are closed on Sunday. Please choose another day.');
    }
  }
  const pc = form.querySelector('input[name="preferredContact"]:checked');
  const sms = form.elements.smsConsent;
  if(pc && pc.value==='text' && sms && !sms.checked){
    const fs = form.querySelector('[data-contact-pref]');
    bad(fs?.querySelector('input') || pc, 'To be contacted by text, please check the SMS consent box below — or choose phone or email.');
  }
  if(pc && pc.value==='email' && em && !em.value.trim()) bad(em, 'Enter your email so we can reply by email.');
  const fi = form.querySelector('input[type=file][name=photos]');
  if(fi && fi.files.length){
    const fs = [...fi.files];
    if(fs.length>8) bad(fi,'Please choose up to 8 photos.');
    else if(fs.some(f=>!/^image\//.test(f.type))) bad(fi,'Only photo files can be uploaded. Remove the other files and try again.');
    else if(fs.some(f=>f.size>25*1024*1024)) bad(fi,'Each photo must be under 25 MB.');
  }
  return first;
}

function collect(form){
  const data = {}, extra = [];      // [data-merge] fields are written into the message, so staff see them with every inquiry
  $$('input,select,textarea', form).forEach(el => {
    if(!el.name || el.name==='website' || el.type==='file') return;
    if(el.dataset.merge){ const x = String(el.value).trim().slice(0,300); if(x) extra.push(el.dataset.merge+': '+x); return; }
    if(el.type==='checkbox'){ if(el.name==='services'){ (data.services ||= []); if(el.checked) data.services.push(el.value); } else data[el.name] = el.checked; return; }
    if(el.type==='radio'){ if(el.checked) data[el.name] = el.value; return; }
    data[el.name] = String(el.value).trim().slice(0, 4000);
  });
  if(extra.length) data.message = [...extra, data.message].filter(Boolean).join('\n').slice(0, 4000);
  return data;
}

function showAlert(form, ok, html){
  const a = form.querySelector('[data-g-alert]');
  a.className = 'g-alert g-show ' + (ok ? 'g-alert-ok' : 'g-alert-err');
  a.innerHTML = html;
  a.setAttribute('role', ok ? 'status' : 'alert');
  a.scrollIntoView({behavior:'smooth', block:'center'});
}

async function compress(file){
  if(!/^image\//.test(file.type) || /gif/.test(file.type)) return file;
  try{
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1800/Math.max(bmp.width,bmp.height));
    const c = document.createElement('canvas'); c.width=Math.round(bmp.width*s); c.height=Math.round(bmp.height*s);
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const blob = await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/,'')+'.jpg', {type:'image/jpeg'}) : file;
  } catch(e){ return file; }
}

function initFileInput(form){
  const inp = form.querySelector('input[type=file][name=photos]');
  if(!inp) return;
  const prev = form.querySelector('[data-g-previews]');
  inp.addEventListener('change', () => {
    const files = [...inp.files];
    const err = files.length>8 ? 'Please choose up to 8 photos.' : (files.find(f=>!/^image\//.test(f.type)) ? 'Only photo files can be uploaded.' : (files.find(f=>f.size>25*1024*1024) ? 'Each photo must be under 25 MB.' : ''));
    setErr(inp, err);
    if(prev){ prev.innerHTML=''; if(!err) files.forEach(f=>{ const i=new Image(); i.alt=''; i.src=URL.createObjectURL(f); prev.appendChild(i); }); }
  });
}

function initForm(form){
  const kind = form.getAttribute('data-g-form');
  const cfg = FORMS[kind]; if(!cfg) return;
  const started = Date.now();
  const params = new URLSearchParams(location.search);
  // Pre-fill from links (e.g. a service page or a vehicle's "Schedule a Test Drive")
  const svc = params.get('service');
  if(svc && form.elements.service){
    const sel = form.elements.service;
    if(![...sel.options].some(o=>o.value===svc)) sel.insertAdjacentHTML('beforeend', `<option>${esc(svc)}</option>`);
    sel.value = svc;
  }
  const veh = params.get('vehicle');
  if(veh && form.elements.vehicleOfInterest){ form.elements.vehicleOfInterest.value = veh.slice(0,200); form.querySelector('[data-voi]')?.removeAttribute('hidden'); }
  const special = params.get('special');
  if(special && form.elements.concerns && !form.elements.concerns.value) form.elements.concerns.value = 'Special: ' + special.slice(0,150) + '\n';
  const d = form.elements.preferredDate, t = form.elements.preferredTime;
  if(d && t){ d.min = todayISO(); d.addEventListener('change', ()=>fillTimes(d,t)); }
  initFileInput(form);
  $$('input,select,textarea', form).forEach(el => el.addEventListener('input', () => { if(el.closest('.g-invalid')) setErr(el,''); }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    if(btn.disabled) return;                                    // double-click guard
    if(form.elements.website && form.elements.website.value){   // honeypot: bots only
      form.reset(); showAlert(form, true, 'Thank you. Your request was received.'); return;
    }
    const bad = validate(form, kind);
    if(bad){ bad.focus(); showAlert(form, false, 'Please correct the highlighted fields.'); return; }
    if(Date.now()-started < 2500){ showAlert(form,false,'Please take a moment to review your information, then submit again.'); return; }

    const data = collect(form);
    data.phone = digits(data.phone);
    const dupKey = 'gsa_dup_'+await scramble([kind, data.phone, data.preferredDate, data.service||data.company, String(data.message||data.concerns||'').slice(0,300)].join('|'));   // one-way code: no customer details are kept in the browser
    try{
      const prev = JSON.parse(localStorage.getItem(dupKey)||'null');
      if(prev && Date.now()-prev.t < 30*60*1000){
        showAlert(form, true, `We already received this request (reference <strong>${esc(prev.ref)}</strong>). There's no need to submit it again — we'll contact you soon. Questions? Call <a href="tel:2092517597">${SHOP_PHONE}</a>.`);
        return;
      }
    } catch(_){}

    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending…';
    const id = cfg.prefix.toLowerCase() + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    const ref = refCode(cfg.prefix);
    try{
      // Upload estimate photos first so the record links to them
      const inp = form.querySelector('input[type=file][name=photos]');
      if(inp && inp.files.length){
        btn.textContent = 'Uploading photos…';
        data.photos = [];
        for(const [i,f0] of [...inp.files].slice(0,8).entries()){
          const f = await compress(f0);
          const r = storageRef(storage, `estimates/${id}/${i+1}_${Date.now()}.jpg`);
          await uploadBytes(r, f, {contentType: f.type || 'image/jpeg'});
          data.photos.push(await getDownloadURL(r));
        }
        btn.textContent = 'Sending…';
      }
      const rec = {
        ...data, id, ref, type: kind,
        status: kind==='appointment' ? 'requested' : 'new',
        source: SRC.source || 'Unknown', sourceHost: (SRC.host||'').slice(0,80), landingPage: (SRC.landing||'').slice(0,120),
        smsConsent: !!data.smsConsent,
        viaFinancing: gsaViaFinancing(),
        smsConsentText: data.smsConsent ? SMS_CONSENT_TEXT : '',
        submittedAt: new Date().toISOString(),
        pageUrl: location.href.slice(0,300),
        userAgent: navigator.userAgent.slice(0,300),
      };
      await setDoc(doc(db, cfg.col, id), rec);
      gaEvent(form.dataset.event || kind + '_request', { service: String(rec.service||'').slice(0,100), page: location.pathname });   // no personal details
      // Staff notification (delivered only if the Firebase "Trigger Email" extension is installed).
      try{
        await setDoc(doc(db,'mail',id), { to:[SHOP_EMAIL], message:{
          subject: `${form.dataset.label || cfg.label} ${ref} — ${rec.name}`,
          text: `${form.dataset.label || cfg.label} ${ref}\n\nName: ${rec.name}\nPhone: ${fmtPhone(rec.phone)}\nEmail: ${rec.email||'—'}\n`
            + (rec.service?`Service: ${rec.service}\n`:'') + (rec.preferredDate?`Preferred: ${rec.preferredDate} ${rec.preferredTime||''}\n`:'')
            + (rec.vehicleYear?`Vehicle: ${rec.vehicleYear} ${rec.vehicleMake||''} ${rec.vehicleModel||''}\n`:'')
            + (rec.company?`Company: ${rec.company}\n`:'') + (form.dataset.label&&rec.message?`${rec.message}\n`:'') + `SMS opt-in: ${rec.smsConsent?'YES':'NO'}\n\nOpen the website Admin to view and respond.` } });
      } catch(_){ /* notification is optional; the request itself is saved */ }
      try{ localStorage.setItem(dupKey, JSON.stringify({t:Date.now(), ref})); } catch(_){}
      const keep = form.elements.vehicle?.readOnly ? form.elements.vehicle.value : '';
      form.reset();
      if(keep) form.elements.vehicle.value = keep;
      $$('[data-g-previews]', form).forEach(p=>p.innerHTML='');
      if(t) t.innerHTML = '<option value="">Select a date first</option>';
      const msg = {
        appointment: `<strong>Request received — reference ${esc(ref)}.</strong><br>This is an appointment <em>request</em>, not a confirmed appointment yet. We'll contact you to confirm a time. Need it sooner? Call <a href="tel:2092517597">${SHOP_PHONE}</a>.`,
        estimate: `<strong>Estimate request received — reference ${esc(ref)}.</strong><br>We'll review your information and contact you. Some repairs need an in-person inspection before we can give a firm price.`,
        fleet: `<strong>Thank you — reference ${esc(ref)}.</strong><br>We received your fleet inquiry and will contact you to discuss your vehicles.`,
        contact: `<strong>Thank you! Your message was sent.</strong><br>We'll get back to you soon. Reference ${esc(ref)}.`,
      }[kind];
      showAlert(form, true, msg);
    } catch(err){
      console.error(err);
      showAlert(form, false, `Sorry — your request could not be sent. Nothing was saved. Please try again, or call us at <a href="tel:2092517597">${SHOP_PHONE}</a>.`);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });
}

// ---------- Google reviews (Reviews page) ----------
const stars = r => '★'.repeat(Math.round(r||0)) + '☆'.repeat(5-Math.round(r||0));
async function renderReviews(){
  const box = $('[data-g-reviews]'); if(!box) return;
  const sc = await getSite();
  const own = $('[data-r-own]', box);
  try{ const t = await getDoc(doc(db,'site','testimonials')); const items = t.exists() ? (t.data().items||[]) : [];
    if(items.length){ own.innerHTML = items.map(x=>`<article class="g-review"><span class="g-stars">${stars(x.stars||5)}</span><p>${esc(x.text)}</p><div class="g-review-by"><span class="g-avatar">${esc(String(x.name||'?').split(' ').map(w=>w[0]||'').join('').slice(0,2).toUpperCase())}</span><div><strong>${esc(x.name)}</strong><span>${esc(x.location||'')}</span></div></div></article>`).join(''); $('[data-r-fallback]',box).hidden = true; }
  } catch(_){}
  const key = sc.googleApiKey, pid = sc.googlePlaceId;
  if(pid) $('[data-r-leave]',box).href = 'https://search.google.com/local/writereview?placeid='+encodeURIComponent(pid);
  if(!key || !pid) return;
  window.__gsaPlaces = () => {
    try{
      const svc = new google.maps.places.PlacesService(document.createElement('div'));
      svc.getDetails({placeId:pid, fields:['rating','user_ratings_total','reviews','url']}, (p, st) => {
        if(st !== google.maps.places.PlacesServiceStatus.OK || !p) return;
        if(p.url) $('[data-r-read]',box).href = p.url;
        if(p.rating){ $('[data-r-rating]',box).hidden=false; $('[data-r-num]',box).textContent=p.rating.toFixed(1); $('[data-r-stars]',box).textContent=stars(p.rating); $('[data-r-count]',box).textContent='Based on '+(p.user_ratings_total||0)+' Google reviews'; }
        const rv = (p.reviews||[]).filter(x=>x.text);
        $('[data-r-grid]',box).innerHTML = rv.slice(0,6).map(x=>`<article class="g-review"><div style="display:flex;justify-content:space-between"><span class="g-stars">${stars(x.rating)}</span><span class="g-review-src">Google</span></div><p>${esc(x.text.length>300?x.text.slice(0,300)+'…':x.text)}</p><div class="g-review-by">${x.profile_photo_url?`<img src="${esc(x.profile_photo_url)}" alt="" referrerpolicy="no-referrer">`:''}<div><strong>${x.author_url?`<a href="${esc(x.author_url)}" target="_blank" rel="noopener">${esc(x.author_name)}</a>`:esc(x.author_name)}</strong><span>${esc(x.relative_time_description||'')}</span></div></div></article>`).join('');
        if(rv.length){ $('[data-r-fallback]',box).hidden = true; $('[data-r-attrib]',box).hidden = false; }
      });
    } catch(_){}
  };
  const s = document.createElement('script'); s.async = true;
  s.src = 'https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(key)+'&libraries=places&callback=__gsaPlaces';
  document.head.appendChild(s);
}

// ---- Snap Finance (settings: Admin → Financing; stored in site/content.financing) ----
var GSA_FIN_PRODUCTS = {
  lease: 'Lease-to-own financing offered by Snap RTO LLC. This is a lease agreement, not a loan or credit; the cost of the lease can be more than the cash price.',
  loan: 'Snap Loan® installment loans issued by Snap Finance\u2019s bank partner and serviced by Snap Finance.',
  ric: 'Retail installment contracts serviced by Snap Finance.',
  multiple: 'More than one Snap Finance option. Snap Finance shows you the options you qualify for when you apply.'
};
function gsaFinUrlOk(u, hostRe){
  try{ var x = new URL(String(u||'')); return x.protocol==='https:' && (hostRe||/(^|\.)snapfinance\.com$/i).test(x.hostname); }catch(e){ return false; }
}
function gsaFinTxt(v, max){ v = String(v==null?'':v).trim(); return v ? v.slice(0, max||300) : ''; }
function gsaApplyFinancing(sc){
  var f = (sc && sc.financing) || {};
  var on = f.enabled !== false;
  var q = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  q('[data-fin]').forEach(function(el){ el.hidden = !on; });
  q('[data-fin-nav]').forEach(function(el){ var li = el.closest('li'); if(li) li.hidden = !on; });
  q('[data-fin-off]').forEach(function(el){ el.hidden = on; });
  if(!on) q('a[data-fin-apply]').forEach(function(el){ el.hidden = true; });
  if(on && f.banner === false) q('[data-fin-banner]').forEach(function(el){ el.hidden = true; });
  var svcs = Array.isArray(f.services) && f.services.length ? f.services : null;
  if(svcs) q('[data-fin-svc]').forEach(function(el){ if(svcs.indexOf(el.getAttribute('data-fin-svc')) < 0) el.hidden = true; });
  if(GSA_FIN_PRODUCTS[f.product]) q('[data-fin-product]').forEach(function(el){ el.textContent = GSA_FIN_PRODUCTS[f.product]; });
  var t;
  if((t = gsaFinTxt(f.disclosure, 2000))) q('[data-fin-disclosure-extra]').forEach(function(el){ el.textContent = t; el.hidden = false; });
  if((t = gsaFinTxt(f.bannerText, 120))) q('[data-fin-banner-text]').forEach(function(el){ el.textContent = t; });
  if((t = gsaFinTxt(f.headline, 120))) q('[data-fin-headline]').forEach(function(el){ el.textContent = t; });
  if((t = gsaFinTxt(f.promoText, 400))) q('[data-fin-promo]').forEach(function(el){ el.textContent = t; });
  if(gsaFinUrlOk(f.logoUrl, /(^|\.)(firebasestorage\.googleapis\.com|firebasestorage\.app)$/i)) q('img[data-fin-logo]').forEach(function(im){ im.src = f.logoUrl; });
}
function gsaFinTrack(log){
  var mark = function(){ try{ sessionStorage.setItem('gsa_fin','1'); }catch(e){} };
  if(document.querySelector('[data-fin-page]')){ mark(); log('fin_view'); }
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a');
    if(!a) return;
    if(a.hasAttribute('data-fin-apply')){ mark(); log('fin_apply_click', { mode: a.getAttribute('data-fin-mode') || 'contact' }); return; }
    if(a.hasAttribute('data-fin-learn') || a.hasAttribute('data-fin-nav')){ mark(); log('fin_learn_click'); }
  }, true);
  try{ if(new URLSearchParams(location.search).get('topic') === 'financing'){ mark();
    var m = document.querySelector('form[data-g-form] textarea[name="concerns"]') || document.querySelector('form[data-g-form="contact"] textarea[name="message"]') || document.getElementById('cf-message');
    if(m && !m.value) m.value = 'I\u2019d like to use Snap Finance for this repair. Please text me the application link with my estimate.';
  } }catch(e){}
}
function gsaViaFinancing(){ try{ return sessionStorage.getItem('gsa_fin') === '1'; }catch(e){ return false; } }
function gsaSpecialPhoto(s){
  var t = String((s.title||'')+' '+(s.description||'')).toLowerCase();
  var m = [[/oil|lube/,'oil-change-drain'],[/brake|rotor|pad/,'brake-caliper-service'],[/smog|emission/,'smog-emissions-inspection'],[/a\/c|\bac\b|air condition|freon|refrigerant/,'ac-system-manifold-gauges'],[/transmission/,'transmission-replacement'],[/diagnos|check engine|scan/,'engine-diagnostics-scan-tool'],[/suspension|shock|strut|steering|alignment/,'suspension-steering-inspection'],[/body|collision|dent|bumper/,'collision-repair-bodywork'],[/paint/,'automotive-paint-refinishing'],[/fleet|van/,'fleet-van-maintenance']];
  for(var i=0;i<m.length;i++) if(m[i][0].test(t)) return m[i][1];
  return 'suspension-steering-inspection';
}

initUI();
initTracking();
gsaFinTrack(logEvent);
getSite().then(gsaApplyFinancing).catch(function(){});
consent.whenAccepted(initGA);
renderReviews();
applyPhotos();
renderSpecials();
if($('[data-g-vehicles],[data-g-vehicle]')) import('./vehicles.js?v=20261229a').then(m => m.initVehicles({ esc, logEvent, load: async()=> (await getDocs(collection(db,'vehicles'))).docs.map(d=>d.data()) })).catch(e=>console.warn('vehicles', e));
$$('form[data-g-form]').forEach(initForm);
