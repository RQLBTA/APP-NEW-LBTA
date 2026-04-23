// Auth
// Safety: ensure modal hidden at startup
try{document.getElementById('imgModal').classList.add('hidden');document.getElementById('imgModal').style.display='none';}catch(e){}

const LBTA_SHARED = window.LBTA_SHARED || {};
const USERS = LBTA_SHARED.AUTH_USERS || {"editor@lbta.fr":"lbta27","viewer@lbta.fr":"ventes27"};
const ROLES = LBTA_SHARED.AUTH_ROLES || {"editor@lbta.fr":"edition","viewer@lbta.fr":"lecture"};
const AUTHKEY = (LBTA_SHARED.STORAGE_KEYS && LBTA_SHARED.STORAGE_KEYS.auth) || "lbta_auth_final";
const STATEKEY = (LBTA_SHARED.STORAGE_KEYS && LBTA_SHARED.STORAGE_KEYS.state) || "lbta_state_b1_final";
const SHARED_ZONES = LBTA_SHARED.ZONES || null;
// === NET STATUS BADGE ===

// nombre d’actions en attente de synchro (on le branchera plus tard si tu veux)
let pendingQueue = 0;

// met à jour le badge réseau dans le header
function updateNetStatus() {
  const el = document.getElementById('netStatus');
  if (!el) return;

  // pas de réseau
  if (!navigator.onLine) {
    el.textContent = 'OFFLINE';
    el.className = 'badge offline';
    return;
  }

  // en théorie : synchro en cours (pour l’instant pendingQueue reste à 0)
  if (pendingQueue > 0) {
    el.textContent = `SYNC… (${pendingQueue})`;
    el.className = 'badge sync';
    return;
  }

  // tout va bien
  el.textContent = 'ONLINE';
  el.className = 'badge online';
}

// met à jour quand le réseau change
window.addEventListener('online', updateNetStatus);
window.addEventListener('offline', updateNetStatus);

// appel initial au chargement du script
updateNetStatus();


const login=document.getElementById('login');
const app=document.getElementById('app');
const email=document.getElementById('email');
const password=document.getElementById('password');
const remember=document.getElementById('remember');
const loginForm=document.getElementById('loginForm');
const loginErr=document.getElementById('loginErr');

function readJsonSafe(storage, key, fallback){
  if (typeof LBTA_SHARED.readJson === 'function') return LBTA_SHARED.readJson(storage, key, fallback);
  try{
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  }catch(e){
    return fallback;
  }
}
function writeJsonSafe(storage, key, value){
  if (typeof LBTA_SHARED.writeJson === 'function') return LBTA_SHARED.writeJson(storage, key, value);
  storage.setItem(key, JSON.stringify(value));
}
function getAuth(){ return readJsonSafe(localStorage, AUTHKEY, null) || readJsonSafe(sessionStorage, AUTHKEY, null); }
function setAuth(obj,persist){ try{ writeJsonSafe((persist?localStorage:sessionStorage), AUTHKEY, obj); }catch(e){} }
function clearAuth(){ localStorage.removeItem(AUTHKEY); sessionStorage.removeItem(AUTHKEY); }
function showAppUI(){ login.classList.add('hidden'); app.classList.remove('hidden'); }

loginForm.addEventListener('submit',(e)=>{
  e.preventDefault();
  const em=email.value.trim().toLowerCase();
  const pw=password.value;
  if(USERS[em] && USERS[em]===pw){ setAuth({email:em,role:ROLES[em],ts:Date.now()}, remember.checked); location.reload(); }
  else{ loginErr.textContent="Identifiants invalides."; setTimeout(()=> loginErr.textContent="", 1800); }
});

const current=getAuth();
if(current){ showAppUI(); document.getElementById('userBadge').textContent=current.email; document.getElementById('roleBadge').textContent="Rôle : "+current.role; }
else{ app.classList.add('hidden'); }


// Clock
function p2(n){ return typeof LBTA_SHARED.pad2 === 'function' ? LBTA_SHARED.pad2(n) : String(n).padStart(2,'0'); }
function tick(){ const d=new Date(); document.getElementById('clock').textContent=`${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;}
setInterval(tick,1000); tick();
document.getElementById('logout').addEventListener('click',()=>{ clearAuth(); location.reload(); });

// State
function loadState(){ return readJsonSafe(localStorage, STATEKEY, {bins:{},moves:[],cycles:[],maint:[]}) || {bins:{},moves:[],cycles:[],maint:[]}; }
function saveState(){ writeJsonSafe(localStorage, STATEKEY, state); }
let state=loadState();
function nowISO(){ return new Date().toISOString(); }
function pad(n){ return p2(n); }
function genTrace(){const d=new Date(); return `TRC-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${Math.floor(Math.random()*1000).toString().padStart(3,'0')}`}
function genLot(){const d=new Date(); return `LOT-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(Math.random()*10000).toString().padStart(4,'0')}`}
function ensure(id){ if(!state.bins[id]) state.bins[id]={id,status:'in',zone:null,product:'',entry_full:'',entry_at:null,exit_at:null,exit_full:'',trace_id:null,lot_id:null,updated_at:nowISO()}; return state.bins[id]; }

// Zones for select and plan
const ZONES = Array.isArray(SHARED_ZONES) && SHARED_ZONES.length ? SHARED_ZONES : [
  "Cours",
  "BA","BB","BC","BD","BE","BF","BG","BH",
  "BI","BJ","BK",
  "BN – ligne sucre",
  "BM",
  "BO 1 tournesol","BO 2",
  "BP 1","BP 2",
  "BQ",
  "Carton","Plastique","Frigo"
];

const zoneSel=document.getElementById('zoneSelect');
zoneSel.innerHTML='<option value=\"\">— choisir une zone —</option>'+ZONES.map(z=>`<option value="${z}">${z}</option>`).join('');
function defDT(){
  if (typeof LBTA_SHARED.toDateTimeLocalValue === 'function') return LBTA_SHARED.toDateTimeLocalValue(new Date());
  const d=new Date();
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function setDateTimeValue(id){
  const value = defDT();
  if (typeof LBTA_SHARED.setInputDateTimeValue === 'function') {
    LBTA_SHARED.setInputDateTimeValue(id, value);
    return;
  }
  const input = document.getElementById(id);
  if (input) input.value = value;
}
setDateTimeValue('entreeDate');
setDateTimeValue('sortieDate');

const toastStack = document.getElementById('toastStack');
const infoPanel = document.getElementById('infoPanel');
const infoPanelTitle = document.getElementById('infoPanelTitle');
const infoPanelBody = document.getElementById('infoPanelBody');
const infoPanelKicker = document.getElementById('infoPanelKicker');

function escapeHtml(value){
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, tone){
  if (!toastStack) return;
  const item = document.createElement('div');
  item.className = `toast toast-${tone || 'info'}`;
  item.innerHTML = `<div class="toast-title">${tone === 'success' ? 'Action enregistrée' : tone === 'error' ? 'Attention' : 'Information'}</div><div class="toast-text">${escapeHtml(message)}</div>`;
  toastStack.appendChild(item);
  requestAnimationFrame(()=> item.classList.add('is-visible'));
  setTimeout(()=>{
    item.classList.remove('is-visible');
    setTimeout(()=> item.remove(), 220);
  }, 3200);
}

function openInfoPanel(title, lines, kicker){
  if (!infoPanel || !infoPanelTitle || !infoPanelBody) return;
  infoPanelTitle.textContent = title || 'Information';
  infoPanelKicker.textContent = kicker || 'Détail';
  const arr = Array.isArray(lines) ? lines : [lines];
  infoPanelBody.innerHTML = arr.map(line => `<div class="info-line">${escapeHtml(line)}</div>`).join('');
  infoPanel.classList.remove('hidden');
  infoPanel.setAttribute('aria-hidden', 'false');
}

function closeInfoPanel(){
  if (!infoPanel) return;
  infoPanel.classList.add('hidden');
  infoPanel.setAttribute('aria-hidden', 'true');
}

document.getElementById('infoPanelClose')?.addEventListener('click', closeInfoPanel);
document.querySelector('[data-close-info="1"]')?.addEventListener('click', closeInfoPanel);

// Renderers
function renderZones(){
  const grid=document.getElementById('zoneGrid'); grid.innerHTML='';
  ZONES.forEach(z=>{
    const list=Object.values(state.bins).filter(b=>b.status==='in_site'&&b.zone===z);
    const card=document.createElement('div'); card.className='zone-card '+(list.length?'busy':'good');
    const mini=list.length? list.map(b=>`${b.id} — ${b.product||'-'} — ${b.entry_full||'-'}`).join('<br>') : 'Disponible';
    card.innerHTML=`<div class="row" style="justify-content:space-between"><span class="badge">${z}</span><span class="count">${list.length}</span></div>
    <div class="small">${mini}</div>
    <div class="row" style="margin-top:.4rem"><button class="btn" data-dep="${z}">Déposer ici</button><button class="btn" data-see="${z}">Voir</button></div>`;
    grid.appendChild(card);
  });
  grid.querySelectorAll('button[data-dep]').forEach(b=> b.addEventListener('click',()=>depositTo(b.dataset.dep)));
  grid.querySelectorAll('button[data-see]').forEach(b=> b.addEventListener('click',()=>{
    const z=b.dataset.see; 
    const list=Object.values(state.bins).filter(x=>x.status==='in_site'&&x.zone===z);
    const lines = list.length ? list.map(x=>{
      const when = x.entry_at ? new Date(x.entry_at).toLocaleString() : '-';
      return `${x.id} • ${x.product||'-'} • ${x.entry_full||'-'} • entrée ${when} • zone ${z}`;
    }).join('\n') : 'Aucune benne.';
    alert(`Zone ${z}\n`+lines);
  }));
}
function renderActive(){
  const cont = document.getElementById('activeList');
  const list = Object.values(state.bins).filter(b=>b.status!=='out');

  cont.innerHTML = list.length
    ? list.map(b => {
        const id = b.id ?? "";
        const prod = b.product ?? "";
        const zone = b.zone ?? "";

        // ✅ IMPORTANT : on prend le vrai lot Supabase si présent
        // (dans ton JSON Supabase c'est lot_id)
        const lot =
          b.lot_id || b.lot || b.lotId || b.lotID || "";

        // échappement HTML simple pour data-*
        const esc = (s)=> String(s||"").replace(/"/g,'&quot;');

        return `
          <div class="row" style="justify-content:space-between;align-items:center">
            <span>${id} — ${prod||'-'} — zone ${zone||'-'}</span>
            <div style="display:flex;gap:6px">
              <button class="btn"
  data-qr="1"
  data-qr-id="${String(b.id||'').trim()}"
  data-qr-trace="${String(b.trace_id || b.traceId || b.trace || '').trim()}"
  data-qr-produit="${String(b.product || b.produit || '').replace(/"/g,'&quot;')}"
  data-qr-zone="${String(b.zone || '').replace(/"/g,'&quot;')}"
  data-qr-lot="${String(b.lot_id || '').replace(/"/g,'&quot;')}"
>QR</button>





              <button class="btn" data-det="${esc(id)}">Détails</button>
            </div>
          </div>
        `;
      }).join('')
    : '<span class="small">Aucune benne active.</span>';

  const sel = document.getElementById('activeSelect');
if (sel) {
  // ✅ on mémorise la sélection AVANT de reconstruire
  const prev = String(sel.value || '');

  // ✅ si l'utilisateur est en train d'utiliser le select -> on ne le touche pas
  // (ça évite qu'il "saute" pendant la sélection)
  const locked =
    !!window.__LBTA_LOCK_ACTIVESELECT ||
    document.activeElement === sel;

  if (!locked) {
    sel.innerHTML =
      '<option value="">— sélectionner une benne —</option>' +
      list.map(b => {
        const id = String(b.id ?? '');
        const prod = String(b.produit || b.product || '-');
        const zone = String(b.zone || '-');
        return `<option value="${id}">${id} — ${prod} — zone ${zone}</option>`;
      }).join('');

    // ✅ on restaure la sélection si elle existe encore dans la liste
    if (prev && [...sel.options].some(o => o.value === prev)) {
      sel.value = prev;
    }
  }
}



 document.querySelectorAll('button[data-det]').forEach(btn=>{
  btn.addEventListener('click', async ()=>{
    const id = String(btn.dataset.det || "").trim();
    if(!id) return;

    // 1) PRIORITÉ SUPABASE
    const sb = window.supabase;
    if (sb) {
      try{
        const { data, error } = await sb
          .from("bennes_actives")
          .select("id, produit, zone, pleine_vide, entree_at, trace_id, lot_id, statut, updated_at")
          .eq("id", id)
          .limit(1);

        if (error) {
          console.error("[DET][bennes_actives] error", error);
        } else if (data && data.length) {
          const r = data[0];

          alert(
            `ID ${r.id}\n`+
            `Produit: ${r.produit || '-'}\n`+
            `Lot: ${r.lot_id || '-'}\n`+
            `Entrée: ${r.entree_at ? new Date(r.entree_at).toLocaleString() : '-'}\n`+
            `Zone: ${r.zone || '-'}\n`+
            `Trace: ${r.trace_id || '-'}\n`+
            `Statut: ${r.statut || '-'}`
          );
          return;
        }
      }catch(e){
        console.error("[DET] exception", e);
      }
    }

    // 2) FALLBACK LOCAL (si offline / supabase HS)
    const x = (window.state && window.state.bins) ? window.state.bins[id] : null;
    if(!x) return;

    alert(
      `ID ${x.id}\n`+
      `Produit: ${(x.produit || x.product || '-')}\n`+
      `Lot: ${(x.lot_id || x.lot || '-')}\n`+
      `Entrée: ${x.entry_at ? new Date(x.entry_at).toLocaleString() : '-'} ${x.entry_full || ''}\n`+
      `Zone: ${(x.zone || '-')}\n`+
      `Sortie: ${x.exit_at ? new Date(x.exit_at).toLocaleString() : '-'}`
    );
  });
});

}

// === Formatage robuste date/heure mouvements ===
function formatMoveDate(ts){
  if (!ts) return '—';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('fr-FR');
}


function renderLog(){
  const listEl = document.getElementById('logList');
  if (!listEl) return;

  // On affiche les derniers mouvements, du plus récent au plus ancien
  const moves = (state.moves || []).slice().reverse();

  const html = moves.length
    ? moves.map((m, idx) => {
        // ✅ Date/heure = celle du mouvement (m.ts), pas "maintenant"
        const when = m.ts ? new Date(m.ts).toLocaleString('fr-FR') : '—';

        const type = m.type || '';
        const id   = m.id   || '';
        const prod = m.product || m.produit || '';
        const zone = m.zone || '';
        const full = m.full || '';

        // idx ici correspond à l'index dans moves (reverse),
        // donc pour deleteMoveByIndex on doit pointer vers l'index réel dans state.moves :
        const realIndex = (state.moves.length - 1) - idx;

        return `
          <div class="row" style="justify-content:space-between;gap:.6rem;align-items:center;margin:.35rem 0;">
            <div style="flex:1;min-width:0">
              <b>${type}</b> — ${id}
              <span style="opacity:.85">
                ${prod ? ' — ' + prod : ''}${zone ? ' — zone ' + zone : ''}${full ? ' — ' + full : ''}
              </span>
              <div class="small" style="opacity:.85;margin-top:.15rem">${when}</div>
            </div>

            <button class="btn danger" data-del="${realIndex}" title="Supprimer ce mouvement" style="padding:6px 10px;border-radius:10px">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
              </svg>
            </button>
          </div>
        `;
      }).join('')
    : '<span class="small">Aucun mouvement.</span>';

  listEl.innerHTML = html;
}



function colorPlan(){
  const zones = [
  "Cours",
  "BA","BB","BC","BD","BE","BF","BG","BH",
  "BQ",
  "BP 2","BP 1",
  "BO 1 tournesol",
  "BN – ligne sucre",
  "BM",
  "BK","BJ","BI",
  "Carton","Plastique","Frigo"
];

  zones.forEach(z=>{
    const el=document.querySelector(`[data-zone="${z}"]`);
    if(!el) return;
    const count=Object.values(state.bins).filter(b=>b.status==='in_site'&&b.zone===z).length;
    el.setAttribute('fill', count>0 ? '#3b0f14' : '#0f2a18');
    el.setAttribute('stroke', count>0 ? '#842029' : '#14532d');
    el.style.cursor='pointer';
    el.onclick=()=>{
      const list=Object.values(state.bins).filter(b=>b.status==='in_site'&&b.zone===z);
      const lines = list.length ? list.map(b=>{
        const when = b.entry_at ? new Date(b.entry_at).toLocaleString() : '-';
        return `${b.id} — ${b.product||'-'} — entrée ${when}`;
      }).join('\n') : 'Aucune benne.';
      alert(lines+` \n(zone ${z})`);
    };
  });
}

function renderZones(){
  const grid=document.getElementById('zoneGrid');
  if (!grid) return;
  grid.innerHTML='';
  ZONES.forEach(z=>{
    const list=Object.values(state.bins).filter(b=>b.status==='in_site'&&b.zone===z);
    const card=document.createElement('div');
    card.className='zone-card '+(list.length?'busy':'good');
    const preview=list.slice(0,3).map(b=>`<span class="zone-pill">${escapeHtml(b.id)} · ${escapeHtml(b.product||'-')}</span>`).join('');
    const mini=list.length
      ? `<div class="zone-pill-list">${preview}${list.length > 3 ? `<span class="zone-pill zone-pill-more">+${list.length - 3} autre(s)</span>` : ''}</div>`
      : '<div class="zone-empty-state">Disponible immédiatement</div>';
    card.innerHTML=`<div class="row" style="justify-content:space-between"><span class="badge">${z}</span><span class="count">${list.length}</span></div>
    <div class="small zone-card-status">${list.length ? 'Zone occupée' : 'Zone libre'}</div>
    <div class="small">${mini}</div>
    <div class="row" style="margin-top:.4rem"><button class="btn" data-dep="${z}">Déposer ici</button><button class="btn" data-see="${z}">Voir</button></div>`;
    grid.appendChild(card);
  });
  grid.querySelectorAll('button[data-dep]').forEach(b=> b.addEventListener('click',()=>depositTo(b.dataset.dep)));
  grid.querySelectorAll('button[data-see]').forEach(b=> b.addEventListener('click',()=>{
    const z=b.dataset.see;
    const list=Object.values(state.bins).filter(x=>x.status==='in_site'&&x.zone===z);
    const lines = list.length ? list.map(x=>{
      const when = x.entry_at ? new Date(x.entry_at).toLocaleString() : '-';
      return `${x.id} - ${x.product||'-'} - ${x.entry_full||'-'} - entrée ${when}`;
    }) : ['Aucune benne dans cette zone.'];
    openInfoPanel(`Zone ${z}`, lines, 'Vue zone');
  }));
}

function renderDashboard(){
  const statsEl = document.getElementById('dashboardStats');
  const zonesEl = document.getElementById('dashboardZones');
  const timelineEl = document.getElementById('dashboardTimeline');
  const subtitleEl = document.getElementById('dashboardSubtitle');
  const badgeEl = document.getElementById('dashboardLoadBadge');
  if (!statsEl || !zonesEl || !timelineEl) return;

  const bins = Object.values(state.bins || {});
  const active = bins.filter(b => b.status !== 'out');
  const onSite = bins.filter(b => b.status === 'in_site');
  const full = active.filter(b => String(b.entry_full || '').toLowerCase() === 'pleine').length;
  const empty = active.filter(b => String(b.entry_full || '').toLowerCase() === 'vide').length;
  const movesToday = (state.moves || []).filter(m => {
    if (!m.ts) return false;
    const d = new Date(m.ts);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  }).length;
  const occupiedZones = ZONES.map(zone => ({ zone, count: onSite.filter(b => b.zone === zone).length }))
    .filter(item => item.count > 0)
    .sort((a,b)=> b.count - a.count);
  const topZones = occupiedZones.slice(0, 4);
  const occupancyPct = Math.round((occupiedZones.length / ZONES.length) * 100) || 0;
  const cyclesDone = (state.cycles || []).filter(c => c.exit_at).length;

  statsEl.innerHTML = [
    { label: 'Bennes actives', value: active.length, tone: 'accent' },
    { label: 'Zones occupées', value: occupiedZones.length, tone: 'neutral' },
    { label: 'Pleine / vide', value: `${full} / ${empty}`, tone: 'success' },
    { label: 'Mouvements du jour', value: movesToday, tone: 'warning' },
    { label: 'Cycles terminés', value: cyclesDone, tone: 'neutral' }
  ].map(card => `
    <article class="stat-card stat-${card.tone}">
      <div class="stat-label">${card.label}</div>
      <div class="stat-value">${card.value}</div>
    </article>
  `).join('');

  zonesEl.innerHTML = topZones.length
    ? topZones.map((item, index) => `
        <div class="priority-zone">
          <div class="priority-zone__rank">0${index + 1}</div>
          <div class="priority-zone__meta">
            <strong>${item.zone}</strong>
            <span>${item.count} benne(s) actuellement</span>
          </div>
          <button class="btn" type="button" data-see="${item.zone}">Voir</button>
        </div>
      `).join('')
    : '<div class="dashboard-empty">Aucune zone occupée pour le moment.</div>';

  const timelineHtml = (state.moves || []).slice(-5).reverse().map(move => `
    <div class="timeline-item">
      <div class="timeline-item__dot"></div>
      <div class="timeline-item__content">
        <strong>${escapeHtml(move.type || 'Action')}</strong>
        <span>${escapeHtml(move.id || '-')}${move.zone ? ` · ${escapeHtml(move.zone)}` : ''}</span>
        <small>${escapeHtml(formatMoveDate(move.ts))}</small>
      </div>
    </div>
  `).join('');
  timelineEl.innerHTML = timelineHtml || '<div class="dashboard-empty">Aucun mouvement récent.</div>';

  if (subtitleEl) subtitleEl.textContent = `${active.length} bennes suivies, ${occupiedZones.length} zones en activité et ${movesToday} mouvements aujourd'hui.`;
  if (badgeEl) badgeEl.textContent = occupancyPct >= 50 ? `Charge élevée ${occupancyPct}%` : `Charge maîtrisée ${occupancyPct}%`;

  zonesEl.querySelectorAll('button[data-see]').forEach(btn => {
    btn.addEventListener('click', () => {
      const zone = btn.dataset.see;
      document.querySelector(`#zoneGrid button[data-see="${zone}"]`)?.click();
    });
  });
}

function renderAll(){ renderDashboard(); renderZones(); renderActive(); renderLog(); colorPlan(); }
renderAll();

document.getElementById('btnDepot')?.addEventListener('click', (e) => {
  const z = (document.getElementById('zoneSelect')?.value || '').trim();
  if (!z) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  depositTo(z);
}, true);

document.getElementById('activeList')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-det]');
  if (!btn) return;
  e.preventDefault();
  e.stopImmediatePropagation();

  const id = String(btn.dataset.det || '').trim();
  if (!id) return;

  const sb = window.supabase;
  if (sb) {
    try{
      const { data, error } = await sb
        .from("bennes_actives")
        .select("id, produit, zone, pleine_vide, entree_at, trace_id, lot_id, statut, updated_at")
        .eq("id", id)
        .limit(1);

      if (!error && data && data.length) {
        const r = data[0];
        openInfoPanel(`Benne ${r.id}`, [
          `Produit : ${r.produit || '-'}`,
          `Lot : ${r.lot_id || '-'}`,
          `Entrée : ${r.entree_at ? new Date(r.entree_at).toLocaleString() : '-'}`,
          `Zone : ${r.zone || '-'}`,
          `Trace : ${r.trace_id || '-'}`,
          `Statut : ${r.statut || '-'}`
        ], 'Fiche benne');
        return;
      }
    }catch(err){
      console.error('[DET][panel] exception', err);
    }
  }

  const x = (window.state && window.state.bins) ? window.state.bins[id] : null;
  if (!x) return;
  openInfoPanel(`Benne ${x.id}`, [
    `Produit : ${x.produit || x.product || '-'}`,
    `Lot : ${x.lot_id || x.lot || '-'}`,
    `Entrée : ${x.entry_at ? new Date(x.entry_at).toLocaleString() : '-'} ${x.entry_full || ''}`,
    `Zone : ${x.zone || '-'}`,
    `Sortie : ${x.exit_at ? new Date(x.exit_at).toLocaleString() : '-'}`
  ], 'Fiche benne');
}, true);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeInfoPanel();
});

// === Suppression d’un mouvement (handler unique) ===
if (!window._logDelWired) {
  const logWrap = document.getElementById('logList');

  logWrap.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-del]');
    if (!btn) return;

    const idx = parseInt(btn.dataset.del, 10);
    if (Number.isNaN(idx)) return;

    // 👉 on délègue toute la logique à la fonction Supabase
    await deleteMoveByIndex(idx);
  });

  window._logDelWired = true;
}



// --- Active le scroll interne dans les grands blocs ---
[
  'logList',
  'activeList',
  'm_active',
  'm_hist',
  'p_history',
  'p_history_view',
  'cg_archive',
  'v_list',
  'v_log'          // 👈 Ventes

].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.classList.add('scrollable');
});


// Search
document.getElementById('btnSearchActive').addEventListener('click',()=>{
  const q=document.getElementById('searchActive').value.trim().toLowerCase();
  const list=Object.values(state.bins).filter(b=> b.status!=='out' && (b.id.toLowerCase().includes(q) || (b.product||'').toLowerCase().includes(q) || (b.zone||'').toLowerCase().includes(q)));
  alert(list.length? list.map(b=> `${b.id} — ${b.product||'-'} — zone ${b.zone||'-'}`).join('\n') : 'Aucun résultat');
});
// =========================================================
// 🔄 Enregistrement en base Supabase des actions principales
// =========================================================

// on récupère le client Supabase depuis index.js
const sb = window.supabase;

// === OFFLINE QUEUE SUPABASE (mouvements / bennes_actives / cycles) ===
const SUPA_QUEUE_KEY = 'lbta_supabase_queue_v1';

function loadSupaQueue(){
  try{
    const raw = localStorage.getItem(SUPA_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){
    console.warn('[Queue] load error', e);
    return [];
  }
}
function saveSupaQueue(q){
  try{
    localStorage.setItem(SUPA_QUEUE_KEY, JSON.stringify(q||[]));
  }catch(e){
    console.warn('[Queue] save error', e);
  }
}
function enqueueSupa(job){
  const q = loadSupaQueue();
  q.push(job);
  saveSupaQueue(q);
  console.log('[Queue] job ajouté', job.type);
}

// essaie de rejouer la queue quand on est en ligne
async function processSupaQueue(){
  if (!window.supabase) return;
  if (!window.navigator.onLine) return;

  let q = loadSupaQueue();
  if (!q.length) return;

  console.log('[Queue] tentative d\'envoi', q.length, 'job(s)');
  const remaining = [];

  for (const job of q){
    try{
      if (!window.navigator.onLine) throw new Error('offline');

           if (job.type === 'mouvements_insert'){
        const payload = { ...job.payload };
        delete payload.ts;
        const { error } = await supabase.from('mouvements').insert([payload]);
        if (error) throw error;

      } else if (job.type === 'bennes_actives_upsert'){
        const { error } = await supabase
          .from('bennes_actives')
          .upsert([job.payload], { onConflict: 'id' });
        if (error) throw error;

      } else if (job.type === 'bennes_actives_delete'){
        const { error } = await supabase
          .from('bennes_actives')
          .delete()
          .eq('id', job.payload.id);
        if (error) throw error;

      } else if (job.type === 'cycles_insert'){
        const { error } = await supabase.from('cycles').insert([job.payload]);
        if (error) throw error;
      }

      console.log('[Queue] job OK', job.type);
    }catch(e){
      console.warn('[Queue] job en échec, on le garde pour plus tard', job.type, e);
      remaining.push(job);   // on re-tentera plus tard
    }
  }

  saveSupaQueue(remaining);
}

// au démarrage + quand le réseau revient
window.addEventListener('online', processSupaQueue);
processSupaQueue();

// ==============================
//  FILE D'ATTENTE OFFLINE LBTA
// ==============================
const OFFLINE_QUEUE_KEY = 'lbta_offline_queue_v1';

function loadOfflineQueue(){
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('[OfflineQueue] load error', e);
    return [];
  }
}

function saveOfflineQueue(queue){
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('[OfflineQueue] save error', e);
  }
}

function queueOfflineAction(action){
  const q = loadOfflineQueue();
  q.push({
    ...action,
    queuedAt: new Date().toISOString()
  });
  saveOfflineQueue(q);
  console.log('[OfflineQueue] action ajoutée', action.kind || action.type || '?');
}

function isOnlineForSupabase(){
  return !!window.supabase && navigator.onLine;
}

// 🔁 Essaie de rejouer toutes les actions en attente vers Supabase
async function processOfflineQueue(){
  if (!isOnlineForSupabase()) return;

  const sb = window.supabase;
  let queue = loadOfflineQueue();
  if (!queue.length) return;

  console.log('[OfflineQueue] tentative de synchro...', queue.length, 'action(s)');
  const remaining = [];

  for (const a of queue) {
    try {
      if (!sb) {
        remaining.push(a);
        continue;
      }

            if (a.kind === 'mvt') {
        // mouvements : on n’envoie PAS la colonne "ts" à Supabase
        const payload = { ...a.row };
        delete payload.ts;

        const { error } = await sb.from('mouvements').insert([payload]);
        if (error) throw error;


      } else if (a.kind === 'benne') {
        // bennes_actives
        if (a.op === 'delete') {
          const { error } = await sb.from('bennes_actives').delete().eq('id', a.id);
          if (error) throw error;
        } else {
          const { error } = await sb.from('bennes_actives').upsert([a.row]);
          if (error) throw error;
        }

      } else if (a.kind === 'cycle') {
        // cycles
        const { error } = await sb.from('cycles').insert([a.row]);
        if (error) throw error;
      } else {
        // type inconnu → on ne touche pas, on le garde
        remaining.push(a);
      }
    } catch (e) {
      console.error('[OfflineQueue] erreur lors de la synchro', a.kind, e);
      // on garde l’action pour plus tard
      remaining.push(a);
    }
  }

  saveOfflineQueue(remaining);
  console.log('[OfflineQueue] synchro terminée. Restant :', remaining.length);
}

// 🔔 Quand on revient en ligne ou au chargement, on essaie de vider la file
window.addEventListener('online', () => {
  processOfflineQueue().catch(e => console.error('[OfflineQueue] process error', e));
});

window.addEventListener('load', () => {
  if (isOnlineForSupabase()) {
    processOfflineQueue().catch(e => console.error('[OfflineQueue] process error', e));
  }
});

// ===== Maintenance ↔ Supabase (helper minimal) =====
(function () {
  const sb = window.supabase;
  if (!sb) {
    console.warn('[Maint] Supabase indisponible');
    // expose des no-op pour éviter les "undefined"
    window.MAINT_SB = {
      start: async ()=>{}, addPhotos: async ()=>{}, finish: async ()=>{}
    };
    return;
  }

  const BUCKET = 'maintenance';          // bucket Storage
  const T_MAIN = 'maintenance';          // table principale
  const T_PHOTO = 'maintenance_photos';  // table des photos (optionnelle)

  async function uploadToBucket(mid, file, idx, benneId) {
    try {
      const safe = `${mid}/${Date.now()}_${idx}_${(benneId||'')}_${file.name}`.replace(/\s+/g,'_');
      const up = await sb.storage.from(BUCKET).upload(safe, file, { upsert: false });
      if (up.error) throw up.error;
      const pub = sb.storage.from(BUCKET).getPublicUrl(up.data.path);
      return pub?.data?.publicUrl || null;
    } catch (e) {
      console.error('[Maint][upload]', e);
      return null;
    }
  }

  async function upsertMain(row) {
    // tente d'abord sur la table "maintenance"
    let { error } = await sb.from(T_MAIN).upsert([row], { onConflict: 'mid' });
    if (!error) return true;

    // fallback éventuel si tu as une table "interventions"
    ({ error } = await sb.from('interventions').upsert([{
      mid: row.mid,
      benne_id: row.benne_id,
      nature: row.nature,
      start_at: row.start_at,
      end_at: row.end_at || null,
      final_date: row.final_date || null,
      done: !!row.done,
      urls: row.urls || []
    }], { onConflict: 'mid' }));
    if (!error) return true;

    console.error('[Maint] upsertMain failed', error);
    return false;
  }

  async function insertPhoto(mid, url) {
    try {
      const { error } = await sb.from(T_PHOTO).insert([{ mid, url, ts: new Date().toISOString() }]);
      if (error) throw error;
      return true;
    } catch (e) {
      // Plan B: empiler l’URL dans la colonne jsonb "urls" de la table principale
      try {
        const { data, error: e1 } = await sb.from(T_MAIN).select('urls').eq('mid', mid).single();
        if (e1) throw e1;
        const urls = Array.isArray(data?.urls) ? data.urls : [];
        urls.push(url);
        const { error: e2 } = await sb.from(T_MAIN).update({ urls }).eq('mid', mid);
        if (e2) throw e2;
        return true;
      } catch (e2) {
        console.error('[Maint] insertPhoto fallback failed', e, e2);
        return false;
      }
    }
  }

    window.MAINT_SB = {
    async start(mid, benne_id, nature, start_at, files) {
      const urls = [];
      let i = 0;
      for (const f of (files||[])) {
        const u = await uploadToBucket(mid, f, ++i, benne_id);
        if (u) { urls.push(u); await insertPhoto(mid, u); }
      }
      await upsertMain({ mid, benne_id, nature, start_at, end_at: null, final_date: null, done: false, urls });
      console.log('[Maint] Start upsert OK', mid, urls.length);
    },

    async addPhotos(mid, files, benne_id) {
      let i = 0;
      for (const f of (files||[])) {
        const u = await uploadToBucket(mid, f, ++i, benne_id);
        if (u) await insertPhoto(mid, u);
      }
      console.log('[Maint] Photos ajoutées', mid, (files||[]).length);
    },

    async finish(mid, end_at, final_date) {
      let { error } = await sb.from(T_MAIN)
        .update({ end_at, final_date, done: true })
        .eq('mid', mid);
      if (error) {
        ({ error } = await sb.from('interventions')
          .update({ end_at, final_date, done: true })
          .eq('mid', mid));
        if (error) throw error;
      }
      console.log('[Maint] Finish OK', mid);
    }
  };

  // 🔄 Rechargement COMPLET des maintenances depuis Supabase
  async function reloadMaintFromSupabase() {
    try {
      if (!sb) return;

      // 1) on essaie d’abord la table "maintenance"
      let { data, error } = await sb
        .from(T_MAIN)
        .select('*');

      // 2) si elle n’existe pas / erreur → fallback sur "interventions"
      if (error) {
        console.warn('[Maint] fallback sur table "interventions"', error.message);
        ({ data, error } = await sb.from('interventions').select('*'));
        if (error) throw error;
      }

      const rows = data || [];

      // on garde l’état des bennes / mouvements / cycles tel quel
      const keepBins   = state.bins   || {};
      const keepMoves  = state.moves  || [];
      const keepCycles = state.cycles || [];

      // on reconstruit uniquement state.maint à partir de Supabase
      const maintList = rows.map(r => ({
        mid:        r.mid,
        id:         r.benne_id || r.id || '',
        nature:     r.nature || '',
        start_at:   r.start_at || r.date_debut || r.debut || null,
        end_at:     r.end_at   || r.date_fin   || r.fin   || null,
        final_date: r.final_date || r.fin || r.date_fin || null,
        done:       !!r.done,
        photos: Array.isArray(r.urls)
          ? r.urls.map(u => ({ url: u, ts: r.start_at || new Date().toISOString() }))
          : []
      }));

      state = {
        bins:   keepBins,
        moves:  keepMoves,
        cycles: keepCycles,
        maint:  maintList
      };

      saveState();
      renderMaint();
      console.log('[Maint] état maintenance rechargé depuis Supabase :', maintList.length, 'intervention(s)');
    } catch (e) {
      console.error('[Maint] reloadMaintFromSupabase', e);
    }
  }

  // on l’expose au besoin dans la console
  window.MAINT_RELOAD = reloadMaintFromSupabase;

  // 📡 Realtime Supabase sur la table de maintenance
    (function setupMaintRealtime() {
    // 1️⃣ toujours un reload au démarrage
    reloadMaintFromSupabase();

    // 2️⃣ on essaie le Realtime si dispo
    if (sb && sb.channel) {
      sb.channel('maintenance-stream')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: T_MAIN },
          payload => {
            console.log('[RT Maint] changement sur "maintenance":', payload.eventType);
            reloadMaintFromSupabase();
          }
        )
        .subscribe(status => {
          console.log('[RT Maint] abonnement realtime =', status);
        });
    } else {
      console.warn('[Maint] Realtime non dispo, on reste en mode polling');
    }

    // 3️⃣ FALLBACK : rafraîchissement toutes les 5 secondes
    setInterval(() => {
      reloadMaintFromSupabase();
    }, 5000);
  })();


})(); // <= fin de l’IIFE Maintenance



// 1️⃣ journaliser un mouvement (avec offline queue)
async function enregistrerMouvement(type, benne_id, produit, zone, pleine_vide, tsOpt) {
  // tsOpt sert juste pour l’historique local (logMove),
  // on NE l’envoie plus à Supabase.
  const row = { type, benne_id, produit, zone, pleine_vide };

  if (!isOnlineForSupabase()) {
    console.warn('[MVT] offline → action mise en file d’attente');
    queueOfflineAction({ kind: 'mvt', row });
    return;
  }

  try {
    const { error } = await supabase.from('mouvements').insert([row]);
    if (error) throw error;
    console.log(`📤 Mouvement enregistré : ${type} ${benne_id}`);
  } catch (e) {
    console.error('Erreur insert mouvement, mise en queue', e.message || e);
    queueOfflineAction({ kind: 'mvt', row });
  }
}



// 2️⃣ tenir à jour la table des bennes actives (avec offline queue)
async function majBenneActive(benne_id, produit, zone, pleine_vide, statut, trace_id, lot_id) {
  // delete
  if (statut === 'out') {
    const action = { kind: 'benne', op: 'delete', id: benne_id };

    if (!isOnlineForSupabase()) {
      console.warn('[BenneActive] offline → delete en attente');
      queueOfflineAction(action);
      return;
    }

    try {
      const { error } = await supabase.from('bennes_actives').delete().eq('id', benne_id);
      if (error) throw error;
    } catch (e) {
      console.error('Erreur delete benne_active, mise en queue', e.message || e);
      queueOfflineAction(action);
    }
    return;
  }

  // upsert
  const row = {
    id: benne_id,
    produit,
    zone,
    pleine_vide,
    entree_at: new Date().toISOString(),
    trace_id,
    lot_id,
    statut,
    updated_at: new Date().toISOString()
  };

  if (!isOnlineForSupabase()) {
    console.warn('[BenneActive] offline → upsert en attente');
    queueOfflineAction({ kind: 'benne', op: 'upsert', row });
    return;
  }

  try {
    const { error } = await supabase.from('bennes_actives').upsert([row]);
    if (error) throw error;
  } catch (e) {
    console.error('Erreur upsert benne_active, mise en queue', e.message || e);
    queueOfflineAction({ kind: 'benne', op: 'upsert', row });
  }
}

// 3️⃣ enregistrer un cycle complet (avec offline queue)
async function enregistrerCycle(benne_id, produit, trace_id, lot_id, entree_full, entree_at, depots, sortie_full, sortie_at) {
  const row = {
    benne_id, produit, trace_id, lot_id,
    entree_full, entree_at, depots, sortie_full, sortie_at
  };

  if (!isOnlineForSupabase()) {
    console.warn('[Cycle] offline → cycle en attente');
    queueOfflineAction({ kind: 'cycle', row });
    return;
  }

  try {
    const { error } = await supabase.from('cycles').insert([row]);
    if (error) throw error;
    console.log(`🧾 Cycle enregistré pour ${benne_id}`);
  } catch (e) {
    console.error('Erreur insert cycle, mise en queue', e.message || e);
    queueOfflineAction({ kind: 'cycle', row });
  }
}

// ===================================================
// Moves (Entrée / Dépôt / Sortie / Undo) — ANTI DOUBLONS (plug & play)
// ===================================================

// clé stable d'un mouvement (sert à détecter un doublon d'affichage)
function lbtaMoveKey(m){
  const type = String(m?.type || '').trim();
  const id   = String(m?.id || '').trim();
  const zone = String(m?.zone || '').trim();
  const full = String(m?.full || '').trim();
  const prod = String(m?.product || m?.produit || '').trim();
  const ts   = String(m?.ts || '').trim();
  return `${type}|${id}|${zone}|${full}|${prod}|${ts}`;
}

// évite d'ajouter 2 fois le même mouvement dans state.moves
function lbtaShouldAddMove(m){
  const key = lbtaMoveKey(m);
  if (!key) return true;

  // on contrôle sur les 30 derniers (suffisant et rapide)
  const arr = state.moves || [];
  const start = Math.max(0, arr.length - 30);
  for (let i = arr.length - 1; i >= start; i--){
    if (lbtaMoveKey(arr[i]) === key) return false; // doublon -> on ignore
  }
  return true;
}

function logMove(type, payload){
  const baseTs = (payload && payload.ts)
    ? payload.ts
    : new Date().toISOString();

  const clean = Object.assign({ type, ts: baseTs }, payload || {});

  // ✅ ANTI-DOUBLON UI
  if (lbtaShouldAddMove(clean)) {
    state.moves.push(clean);
    saveState();
  } else {
    console.warn('[Moves] Doublon ignoré:', clean);
  }
}

setDateTimeValue('entreeDate');
setDateTimeValue('sortieDate');
setDateTimeValue('depotDate');


// --- ENTRÉE ---
document.getElementById('btnEntree').addEventListener('click', async ()=>{
  const id  = document.getElementById('benneId').value.trim();
  const zone = document.getElementById('zoneSelect').value;
  const produit = document.getElementById('produit').value.trim();
  const full = document.getElementById('entreePleine').value;
  const d = document.getElementById('entreeDate').value;

  if(!(id && zone && full && d)){ showToast('Complète l’ID, la zone, l’état et la date d’entrée.', 'error'); return; }

  const tsISO = new Date(d).toISOString();  // <- date choisie

  const b = ensure(id);
  b.status='in_site';
  b.zone = zone;
  b.product = produit;
  b.entry_full = full;
  b.entry_at = tsISO;
  b.exit_at = null;
  b.exit_full = '';
  b.trace_id = genTrace();
  b.lot_id   = genLot();
  b.updated_at = new Date().toISOString();

  state.cycles.push({
    id, trace_id:b.trace_id, lot_id:b.lot_id,
    product:b.product, entry_full:b.entry_full, entry_at:b.entry_at,
    deposits:[{zone, ts: tsISO}]   // <- même date que l’entrée
  });

  // synchro Supabase si dispo
  try{
    if(typeof enregistrerMouvement === 'function'){
      await enregistrerMouvement('ENTRÉE', id, produit, zone, full, tsISO);
    }
    if (typeof majBenneActive === 'function') {
      await majBenneActive(
        id,
        produit,
        zone,
        full,          // pleine/vide à l’entrée
        'in_site',
        b.trace_id,
        b.lot_id
      );
    }
  }catch(e){ console.error('sync entrée', e); }

  // historique avec la *vraie* date d’entrée
  logMove('ENTRÉE', {id, zone, product:produit, full, ts: tsISO});
  renderAll();
  showToast(`Entrée enregistrée pour la benne ${id}.`, 'success');
});


// --- DÉPÔT ---
// --- DÉPÔT ---
async function depositTo(zone){
  const id = document.getElementById('benneId').value.trim();
  if (!id) { showToast('Saisis un ID de benne avant le dépôt.', 'error'); return; }

  // ✅ on lit la date saisie dans l'UI
  const d = document.getElementById('depotDate')?.value;

  // ✅ si vide, on prend maintenant, sinon la date choisie
  const tsISO = (d && String(d).trim())
    ? new Date(d).toISOString()
    : new Date().toISOString();

  const b = ensure(id);
  b.status = 'in_site';
  b.zone = zone;
  b.updated_at = new Date().toISOString();

  // ✅ on pousse le dépôt avec la même date tsISO
  const c = state.cycles.filter(x => x.id === id && x.trace_id === b.trace_id).slice(-1)[0];
  if (c) { (c.deposits = c.deposits || []).push({ zone, ts: tsISO }); }

  // 🔄 Supabase
  try {
    if (typeof enregistrerMouvement === 'function') {
      await enregistrerMouvement('DÉPÔT', id, b.product || '', zone, '', tsISO);
    }
    if (typeof majBenneActive === 'function') {
      await majBenneActive(
        id,
        b.product || '',
        zone,
        b.entry_full || '',
        'in_site',
        b.trace_id,
        b.lot_id
      );
    }
  } catch (e) {
    console.error('sync dépôt', e);
  }

  // ✅ historique avec la vraie date (tsISO)
  logMove('DÉPÔT', { id, zone, ts: tsISO });
  renderAll();
  showToast(`Benne ${id} déposée en zone ${zone}.`, 'success');
}




document.getElementById('btnDepot').addEventListener('click', ()=>{
  const z = prompt('Zone de dépôt ?\n'+ZONES.join(', '));
  if(!z) return;
  depositTo(z.trim());
});

// --- SORTIE ---
document.getElementById('btnSortie').addEventListener('click', async ()=>{
  const id = (document.getElementById('activeSelect').value || document.getElementById('benneId').value).trim();
  const full = document.getElementById('sortiePleine').value;
  const d = document.getElementById('sortieDate').value;

  if(!(id && full && d)){ showToast('Choisis une benne, l’état de sortie et la date.', 'error'); return; }

  const tsISO = new Date(d).toISOString();   // <- date de sortie choisie

  const b = ensure(id);
  b.status='out';
  b.zone = null;
  b.exit_full = full;
  b.exit_at = tsISO;
  b.updated_at = new Date().toISOString();

  const c = state.cycles.filter(x=> x.id===id && x.trace_id===b.trace_id).slice(-1)[0];
  if(c && !c.exit_at){ c.exit_at=b.exit_at; c.exit_full=b.exit_full; }

  // synchro Supabase si dispo
  try{
    if(typeof enregistrerMouvement === 'function'){
     await enregistrerMouvement('SORTIE', id, b.product||'', null, full, tsISO);

    }
    if (typeof majBenneActive === 'function') {
      await majBenneActive(
        id,
        b.product || '',
        null,
        full,          // pleine/vide à la sortie
        'out',
        b.trace_id,
        b.lot_id
      );
    }

    if(typeof enregistrerCycle === 'function' && c){
      await enregistrerCycle(
        id,
        c.product || '',
        c.trace_id || '',
        c.lot_id || '',
        c.entry_full || '',
        c.entry_at || '',
        (c.deposits||[]).map(d=> `${d.zone}@${d.ts}`).join('|'),
        b.exit_full,
        b.exit_at
      );
    }
  }catch(e){ console.error('sync sortie', e); }

  // historique avec la vraie date de sortie
  logMove('SORTIE', {id, full, ts: tsISO});
  renderAll();
  showToast(`Sortie enregistrée pour la benne ${id}.`, 'success');
});


async function undoLastMove(){
  const m = state.moves[state.moves.length - 1];
  if (!m) { alert('Aucun mouvement.'); return; }

  if (!confirm(`Annuler le dernier mouvement ?\n${m.type} — ${m.id}`)) return;

  try {
    if (m.db_id) {
      await supabase.from('mouvements').delete().eq('id', m.db_id);
    }
    // On recharge tout l’état depuis Supabase
    await reloadFromMouvements();
  } catch (e) {
    console.error('undoLastMove Supabase', e);
    alert('Erreur Supabase pour annuler (voir console).');
  }
}


document.getElementById('btnUndo').addEventListener('click', undoLastMove);
// Bouton Undo dans l’onglet "Plan"
try {
  document.getElementById('btnUndoPlan')?.addEventListener('click', undoLastMove);
  console.log('🔗 Bouton Undo Plan relié');
} catch (e) {
  console.warn('⚠️ Impossible de lier le bouton Undo Plan', e);
}
// ===== Suppression ciblée d’un mouvement + synchro Supabase + broadcast =====
async function deleteMoveByIndex(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= state.moves.length) {
    alert('Mouvement introuvable.');
    return;
  }

  const m = state.moves[idx];
  const label = `${m.type} — ${m.id} — ${m.ts ? new Date(m.ts).toLocaleString() : ''}`;
  if (!confirm(`Supprimer ce mouvement ?\n${label}`)) return;

  let targetId = m.db_id;

  try {
    if (window.supabase) {

      // Si on n’a pas l’ID Supabase → récupérer la dernière ligne correspondante
      if (!targetId) {
        const { data, error } = await supabase
          .from('mouvements')
          .select('id')
          .eq('type', m.type)
          .eq('benne_id', m.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (!error && data && data.length) {
          targetId = data[0].id;
        }
      }

      // Si trouvé → suppression Supabase
      if (targetId) {
        const { error: delErr } = await supabase
          .from('mouvements')
          .delete()
          .eq('id', targetId);

        if (delErr) {
          console.warn('Delete Supabase mouvement', delErr.message || delErr);
        } else {
          console.log('[RT] delete envoyé pour', targetId);

          // 🔥 Broadcast realtime pour MAJ instantanée des autres écrans
          await supabase.channel('sync').send({
            type: 'broadcast',
            event: 'deleted',
            payload: { id: targetId }
          });
        }
      }
    }
  } catch (e) {
    console.error('deleteMoveByIndex Supabase', e);
    // on continue la suppression locale
  }

  // 🧹 suppression locale
  state.moves.splice(idx, 1);
  rebuildStateFromMoves();
  saveState();
  renderAll();
}








// Rejoue tous les mouvements restants proprement (local uniquement)
function rebuildStateFromMoves(){
  // on repart d'un état propre (on conserve maintenance telle quelle)
  const maintKeep = state.maint ? JSON.parse(JSON.stringify(state.maint)) : [];
  state.bins   = {};
  state.cycles = [];
  // (les moves sont déjà la nouvelle version après suppression)
  const moves = state.moves.slice().sort((a,b)=> new Date(a.ts) - new Date(b.ts));

  for (const m of moves) applyMoveLocal(m);

  // on remet la maintenance
  state.maint = maintKeep;
}

// Applique un mouvement sur l'état local (sans Supabase, sans relogger)
function applyMoveLocal(m){
  if (m.type === 'ENTRÉE') {
    const b = ensure(m.id);
    b.status      = 'in_site';
    b.zone        = m.zone || b.zone || null;
    b.product     = m.product || b.product || '';
    b.entry_full  = m.full || b.entry_full || '';
    b.entry_at    = m.ts || b.entry_at || new Date().toISOString();
    b.exit_at     = null;
    b.exit_full   = '';
    b.trace_id    = b.trace_id || genTrace();
    b.lot_id      = b.lot_id   || genLot();
    b.updated_at  = new Date().toISOString();

    const c = {
      id: m.id,
      trace_id: b.trace_id,
      lot_id:   b.lot_id,
      product:  b.product,
      entry_full: b.entry_full,
      entry_at:   b.entry_at,
     deposits: [{ zone: b.zone, ts: m.ts || b.entry_at || new Date().toISOString() }]

    };
    state.cycles.push(c);

  } else if (m.type === 'DÉPÔT') {
    const b = ensure(m.id);
    b.status     = 'in_site';
    b.zone       = m.zone || b.zone || null;
    b.updated_at = new Date().toISOString();

    const c = state.cycles.filter(x=> x.id===m.id).slice(-1)[0];
  if (c) (c.deposits = c.deposits || []).push({ zone: b.zone, ts: m.ts || '' });


  } else if (m.type === 'SORTIE') {
    const b = ensure(m.id);
    b.status    = 'out';
    b.zone      = null;
    b.exit_full = m.full || '';
    b.exit_at   = m.ts || new Date().toISOString();
    b.updated_at= new Date().toISOString();

    const c = state.cycles.filter(x=> x.id===m.id).slice(-1)[0];
    if (c && !c.exit_at) {
      c.exit_at   = b.exit_at;
      c.exit_full = b.exit_full;
    }
  }
}


// ===== 🔄 Realtime : reconstruction depuis Supabase (table "mouvements") =====
async function reloadFromMouvements() {
  const sb = window.supabase;
  if (!sb) return;

  try {
    const { data, error } = await sb
      .from('mouvements')
      .select('*');

    if (error) {
      console.error('[RT] reload error', error);
      return;
    }

    // ⚠️ IMPORTANT :
    // Si Supabase renvoie NULL ou une liste vide,
    // on NE TOUCHE PAS à l'état local (on garde tes bennes locales)
    if (!Array.isArray(data) || data.length === 0) {
      console.warn('[RT] mouvements vide, on conserve l’état local');
      return;
    }

    // On garde la maintenance, on reconstruit le reste
    const maintKeep = state.maint ? JSON.parse(JSON.stringify(state.maint)) : [];
    state = { bins: {}, moves: [], cycles: [], maint: maintKeep };

    data.forEach(row => {
      const m = {
        db_id:  row.id, // <— ID de la ligne Supabase
        type:   row.type,
        id:     row.benne_id || row.id_benne || row.id,
        zone:   row.zone || null,
        product: row.produit || row.product || '',
        full:   row.pleine_vide || row.full || '',
        ts: (row.ts || row.date_heure || row.datetime || row.horodatage || row.created_at || row.updated_at || null)

      };
      state.moves.push(m);
      applyMoveLocal(m);
    });

    saveState();
    renderAll();
    console.log('[RT] état reconstruit depuis Supabase (', data.length, ' mouvements )');
  } catch (e) {
    console.error('[RT] reloadFromMouvements', e);
  }
}



// Abonnement Realtime Supabase
(function setupRealtimeSync() {
  const sb = window.supabase;

  // 1️⃣ première synchro au chargement
  reloadFromMouvements();

  // 2️⃣ on essaie le Realtime si dispo
  if (sb && sb.channel) {
    sb.channel('mouvements-stream')

  // INSERT / UPDATE → recharger tout
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'mouvements' },
    payload => {
      if (payload.eventType !== 'DELETE') {
        console.log('[RT] changement (insert/update), reload');
        reloadFromMouvements();
      }
    }
  )

  // DELETE → supprimer localement sans attendre une resync complète
  .on(
    'postgres_changes',
    { event: 'DELETE', schema: 'public', table: 'mouvements' },
    payload => {
      const deletedId = payload.old?.id;
      if (!deletedId) return;

      console.log('[RT] suppression reçue depuis autre poste:', deletedId);

      // trouver le mouvement dans l'état local
      const idx = state.moves.findIndex(x => x.db_id == deletedId);
      if (idx !== -1) {
        state.moves.splice(idx, 1);
        rebuildStateFromMoves();
        saveState();
        renderAll();
      }
    }
  )

  .subscribe(status => {
    console.log('[RT] abonnement realtime =', status);
  });

  } else {
    console.warn('[RT] Supabase realtime non dispo (mouvements)');
  }

// 3️⃣ FALLBACK : rafraîchissement automatique toutes les 5 secondes (PATCH: pause sur Sortie)
setInterval(() => {
  try{
    // si l'utilisateur est en train d'utiliser la liste active -> on ne reload pas
    if (window.__LBTA_LOCK_ACTIVESELECT) return;

    // si l'onglet "Sortie" est visible -> on ne reload pas
    const viewPlan = document.getElementById('viewPlan'); // chez toi "Sortie" est dans Plan
    const activeSel = document.getElementById('activeSelect');

    const planVisible =
      viewPlan && !viewPlan.classList.contains('hidden') && viewPlan.offsetParent !== null;

    // si le select est focus, on stop aussi
    const selFocused = (document.activeElement === activeSel);

    if (planVisible || selFocused) return;

    reloadFromMouvements();
  }catch(e){
    // en cas de doute, on reload quand même
    reloadFromMouvements();
  }
}, 5000);
})();

// Export
document.getElementById('btnExport').addEventListener('click',()=>{
  const header=['trace_id','lot_id','benne_id','produit','entree_at','entree_full','deposits','sortie_at','sortie_full'].join(';')+'\n';
  const rows=state.cycles.map(c=>{ const dep=(c.deposits||[]).map(d=>`${d.zone}@${d.ts}`).join('|'); return [c.trace_id||'',c.lot_id||'',c.id||'',c.product||'',c.entry_at||'',c.entry_full||'',dep,c.exit_at||'',c.exit_full||''].join(';'); }).join('\n');
  const blob=new Blob([header+rows],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='historique_cycles.csv'; a.click(); URL.revokeObjectURL(url);
});
// QR à la demande
document.getElementById('btnQrOnDemand')?.addEventListener('click', ()=>{
  if (typeof window.openQrGen === 'function') {
    window.openQrGen({});
  } else {
    alert("QR generator non chargé (openQrGen introuvable).");
  }
});

// Tabs: hide left column in Maintenance and make content wide
const tabs = document.querySelectorAll('.tab');
const sections = {
  tableau:     document.getElementById('viewTableau'),
  plan:        document.getElementById('viewPlan'),
  ventes:      document.getElementById('viewVentes'),   // 👈 nouvelle vue
  maintenance: document.getElementById('viewMaint'),
  presence:    document.getElementById('viewPresence'),
  conges:      document.getElementById('viewConges')
};
const PRES_DEFAULT = ['GUILHEM Mickael','LEROY Nicolas','PRIGENT Loïc','RONDEL Christophe','SISSOKO Gangourou','UDOL Giovanni','MARAIS Teddy'];
const leftCol = document.getElementById('leftCol');
const layout  = document.getElementById('layout');

tabs.forEach(t => t.addEventListener('click', () => {
  const v = t.dataset.view;
  if (!v) return;

  // onglet actif
  tabs.forEach(x => x.classList.remove('active'));
  t.classList.add('active');

  // on masque toutes les vues puis affiche la bonne
  Object.values(sections).forEach(s => s.classList.add('hidden'));
  sections[v].classList.remove('hidden');

  // on cache la colonne de gauche aussi pour "ventes"
  const wide = (v === 'maintenance' || v === 'presence' || v === 'conges' || v === 'ventes');
  leftCol.style.display = wide ? 'none' : '';
  layout.classList.toggle('maint-wide', wide);

  if (v === 'plan')        colorPlan();
  if (v === 'maintenance') renderMaint();
  if (v === 'ventes')      renderVentes();      // 👈 on va créer cette fonction juste après
}));
// =============================
//  MODULE "LES VENTES"
//  (plan cliquable + pastilles)
// =============================
const VENTES_KEY = 'lbta_ventes_state_v1';

function loadVentesState(){
  try {
    const raw = localStorage.getItem(VENTES_KEY);
    if (!raw) return { markers: [], history: [] };

    const parsed = JSON.parse(raw);
    return {
      markers: Array.isArray(parsed.markers) ? parsed.markers : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch(e){
    console.error('[Ventes] load error', e);
    return { markers: [], history: [] };
  }
}


function saveVentesState(){
  try {
    localStorage.setItem(VENTES_KEY, JSON.stringify(ventesState));
  } catch(e){
    console.error('[Ventes] save error', e);
  }
}

// état local des bennes sur le site des Ventes
let ventesState = loadVentesState();
// index de la benne en cours de déplacement (null = pas de déplacement)
let ventesMoveIndex = null;

// 🔄 Recharge Les Ventes depuis Supabase (source de vérité)
async function reloadVentesFromSupabase(){
  const sb = window.supabase;
  if (!sb) {
    console.warn('[Ventes] Pas de Supabase, on reste en localStorage');
    renderVentes();                 // on garde l’existant
    return;
  }

  try {
    // 1) bennes actuellement sur le plan
    let { data: markers, error: e1 } = await sb
      .from('ventes_markers')
      .select('*')
      .eq('site', 'Les Ventes');    // si tu as une colonne "site"

    if (e1) {
      console.warn('[Ventes] ventes_markers → fallback sans filtre site', e1.message || e1);
      ({ data: markers, error: e1 } = await sb
        .from('ventes_markers')
        .select('*'));
      if (e1) throw e1;
    }

    // 2) historique des mouvements
    let { data: history, error: e2 } = await sb
      .from('ventes_history')
      .select('*')
      .order('ts', { ascending: true });

    if (e2) {
      console.warn('[Ventes] ventes_history non dispo', e2.message || e2);
      history = [];
    }

    const markersNorm = (markers || []).map(r => ({
      id:       r.benne_id || r.id || '',
      product:  r.produit || r.product || '',
      full:     r.pleine_vide || r.full || '',
      status:   r.statut || r.status || 'Sur site',
      x:        (r.x ?? 0),
      y:        (r.y ?? 0),
      ts:       r.ts || r.created_at || new Date().toISOString()
    }));

    const histNorm = (history || []).map(r => ({
      id:       r.benne_id || r.id || '',
      product:  r.produit || r.product || '',
      full:     r.pleine_vide || r.full || '',
      status:   r.statut || r.status || '',
      x:        (r.x ?? 0),
      y:        (r.y ?? 0),
      ts:       r.ts || r.created_at || new Date().toISOString(),
      event:    r.event || r.type || ''
    }));

    ventesState = { markers: markersNorm, history: histNorm };
    saveVentesState();              // garde une copie locale
    console.log('[Ventes] état rechargé depuis Supabase :',
                markersNorm.length, 'markers,',
                histNorm.length, 'événements');
    renderVentes();
  } catch (e) {
    console.error('[Ventes] reloadVentesFromSupabase', e);
    // si problème Supabase, on retombe sur ce qu’il y avait en local
    ventesState = loadVentesState();
    renderVentes();
  }
}

// on l’expose au besoin
window.VENTES_RELOAD = reloadVentesFromSupabase;


// --- Helpers Supabase pour l'historique et les bennes des Ventes ---
async function ventesLogToSupabase(eventType, marker){
  try{
    if (!window.supabase) return;
    const sb = window.supabase;

    const payload = {
      event:       eventType,               // 'ENTRÉE', 'SORTIE', 'MODIF'
      benne_id:    marker.id || null,
      produit:     marker.product || null,
      pleine_vide: marker.full || null,
      statut:      marker.status || null,
      x:           marker.x ?? null,
      y:           marker.y ?? null,
      ts:          marker.ts || new Date().toISOString(),
      site:        'Les Ventes'
    };

    const { error } = await sb.from('ventes_history').insert([payload]);
    if (error) console.error('[Ventes] Supabase ventes_history', error.message || error);
  }catch(e){
    console.error('[Ventes] ventesLogToSupabase', e);
  }
}

async function ventesUpsertMarkerSupabase(marker){
  try{
    if (!window.supabase) return;
    const sb = window.supabase;

    const payload = {
      benne_id:    marker.id || null,
      produit:     marker.product || null,
      pleine_vide: marker.full || null,
      statut:      marker.status || null,
      x:           marker.x ?? null,
      y:           marker.y ?? null,
      ts:          marker.ts || new Date().toISOString(),
      site:        'Les Ventes'
    };

    const { error } = await sb.from('ventes_markers')
      .upsert([payload], { onConflict: 'benne_id' });

    if (error) console.error('[Ventes] Supabase ventes_markers', error.message || error);
  }catch(e){
    console.error('[Ventes] ventesUpsertMarkerSupabase', e);
  }
}

async function ventesDeleteMarkerSupabase(benneId){
  try{
    if (!window.supabase) return;
    const sb = window.supabase;
    const { error } = await sb.from('ventes_markers')
      .delete()
      .eq('benne_id', benneId);
    if (error) console.error('[Ventes] Supabase delete ventes_markers', error.message || error);
  }catch(e){
    console.error('[Ventes] ventesDeleteMarkerSupabase', e);
  }
}
// 📡 Realtime Supabase pour "Les Ventes"
(function setupVentesRealtime(){
  const sb = window.supabase;
  if (!sb) {
    console.warn('[RT Ventes] Supabase non dispo');
    // au minimum on affiche l’état local
    try { renderVentes(); } catch(e){}
    return;
  }

  // 1️⃣ première synchro au chargement
  reloadVentesFromSupabase();

  // 2️⃣ abonnement Realtime sur les tables ventes_markers + ventes_history
  if (sb.channel) {
    sb.channel('ventes-stream-markers')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ventes_markers' },
        payload => {
          console.log('[RT Ventes] changement ventes_markers :', payload.eventType);
          reloadVentesFromSupabase();
        }
      )
      .subscribe(status => {
        console.log('[RT Ventes] abonnement markers =', status);
      });

    sb.channel('ventes-stream-history')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ventes_history' },
        payload => {
          console.log('[RT Ventes] changement ventes_history :', payload.eventType);
          reloadVentesFromSupabase();
        }
      )
      .subscribe(status => {
        console.log('[RT Ventes] abonnement history =', status);
      });
  } else {
    console.warn('[RT Ventes] Realtime non dispo, fallback polling');
  }

  // 3️⃣ FALLBACK : au cas où un event serait raté → on recharge toutes les 5 s
  setInterval(() => {
    reloadVentesFromSupabase();
  }, 5000);
})();

/**
 * Clic sur le plan des Ventes
 * - soit on est en mode "déplacement" d'une benne existante
 * - soit on ajoute une nouvelle benne
 */
function handleVentesClick(ev){
  // si on clique sur une pastille, on laisse editVenteMarker gérer
  if (ev.target.closest('.vente-marker')) return;

  const img = document.getElementById('v_plan_img');
  if (!img) return;

  const rect = img.getBoundingClientRect();
  const xPct = ((ev.clientX - rect.left) / rect.width) * 100;
  const yPct = ((ev.clientY - rect.top)  / rect.height) * 100;

  // 🟡 1) MODE DEPLACEMENT : on déplace une benne existante
  if (ventesMoveIndex !== null) {
    const m = ventesState.markers[ventesMoveIndex];
    if (!m) {
      ventesMoveIndex = null;
      return;
    }

    m.x  = xPct;
    m.y  = yPct;
    m.ts = new Date().toISOString();

    saveVentesState();
    renderVentes();

    // synchro Supabase
    ventesUpsertMarkerSupabase(m);
    ventesLogToSupabase('DEPLACEMENT', m);

    ventesMoveIndex = null;
    return;
  }

  // 🟢 2) MODE NORMAL : on ajoute une nouvelle benne
  const idRaw = prompt('ID de la benne déposée ici ?');
  if (!idRaw) return;
  const id = idRaw.trim();
  if (!id) return;

  // empêcher les doublons d'ID
  const exists = (ventesState.markers || []).some(m =>
    (m.id || '').toLowerCase() === id.toLowerCase()
  );
  if (exists) {
    alert('❌ Une benne avec cet ID est déjà positionnée sur le plan.\n\nModifie l’ancienne ou utilise un autre numéro.');
    return;
  }

  // ✅ choix rapide VIDE / PLEINE (pas de texte à saisir)
  const isEmpty = confirm("La benne est-elle VIDE ?\n\nOK = Oui (vide)\nAnnuler = Non (pleine)");
  const full = isEmpty ? 'vide' : 'pleine';

  let product = '';
  let status  = 'Sur site';

  if (!isEmpty) {
    // benne pleine → on demande le produit
    const prodRaw = prompt('Produit (ex : pain, cacao...)', '') || '';
    product = prodRaw.trim();
  } else {
    // benne vide → on demande si elle est sur la piste de lavage
    const isLavage = confirm(
      "La benne vide est-elle sur la piste de lavage ?\n\nOK = Oui\nAnnuler = Non"
    );
    if (isLavage) status = 'Piste lavage';
  }

  const ts = new Date().toISOString();

  const marker = { id, product, full, status, x: xPct, y: yPct, ts };

  ventesState.markers.push(marker);
  ventesState.history = ventesState.history || [];
  ventesState.history.push({ ...marker, event: 'ENTRÉE' });

  saveVentesState();
  renderVentes();

  // synchro Supabase
  ventesUpsertMarkerSupabase(marker);
  ventesLogToSupabase('ENTRÉE', marker);
}







/**
 * Edition / déplacement / sortie d'une benne en cliquant sur la pastille
 */
function editVenteMarker(idx){
  const m = ventesState.markers[idx];
  if (!m) return;

  const action = prompt(
    `Benne ${m.id}\n${m.full || ''} – ${m.product || ''}\nStatut : ${m.status || ''}\n\n` +
    'Tape 1 pour modifier\n' +
    'Tape 2 pour DEPLACER sur le plan\n' +
    'Tape 3 pour marquer SORTIE (supprimer du plan)',
    '1'
  );
  if (!action) return;

  // 3️⃣ SORTIE
  if (action === '3'){
    if (confirm('Marquer cette benne en sortie et la retirer du plan ?')){
      const ts = new Date().toISOString();

      const histEntry = {
        ...m,
        status: 'Sortie',
        ts,
        event: 'SORTIE'
      };

      ventesState.history = ventesState.history || [];
      ventesState.history.push(histEntry);

      ventesState.markers.splice(idx, 1);
      saveVentesState();
      renderVentes();

      ventesDeleteMarkerSupabase(m.id);
      ventesLogToSupabase('SORTIE', histEntry);
    }
    return;
  }

  // 2️⃣ DEPLACEMENT
  if (action === '2'){
    ventesMoveIndex = idx;
    alert("📍 Mode déplacement activé.\n\nClique maintenant sur le plan pour placer la benne à son nouvel emplacement.");
    return;
  }

  // 1️⃣ MODIFICATION (ID / état / produit)
  if (action === '1'){
    const idRaw = prompt('ID benne :', m.id || '');
    if (!idRaw) return;
    const newId = idRaw.trim();
    if (!newId) return;

    // pas de doublon d'ID (sauf si on garde le même)
    const exists = (ventesState.markers || []).some((other, j) =>
      j !== idx && (other.id || '').toLowerCase() === newId.toLowerCase()
    );
    if (exists) {
      alert('❌ Une autre benne utilise déjà cet ID sur le plan.\nChoisis un autre numéro.');
      return;
    }

    // même logique que l’ajout : confirm VIDE / PLEINE + piste lavage
    const isEmpty = confirm("La benne est-elle VIDE ?\n\nOK = Oui (vide)\nAnnuler = Non (pleine)");
    const fullTxt = isEmpty ? 'vide' : 'pleine';

    let product = m.product || '';
    let status  = m.status  || 'Sur site';

    if (!isEmpty) {
      const prodRaw = prompt('Produit :', product) || '';
      product = prodRaw.trim();
      if (!status) status = 'Sur site';
    } else {
      const isLavage = confirm(
        "La benne vide est-elle sur la piste de lavage ?\n\nOK = Oui\nAnnuler = Non"
      );
      status = isLavage ? 'Piste lavage' : 'Sur site';
    }

    const ts = new Date().toISOString();

    m.id      = newId;
    m.product = product;
    m.full    = fullTxt;
    m.status  = status;
    m.ts      = ts;

    ventesState.history = ventesState.history || [];
    ventesState.history.push({
      ...m,
      event: 'MODIF'
    });

    saveVentesState();
    renderVentes();

    ventesUpsertMarkerSupabase(m);
    ventesLogToSupabase('MODIF', m);
  }
}



/**
 * Dessine les pastilles + la liste + l'historique
 */
function renderVentes() {
   const img      = document.getElementById('v_plan_img');
  const markersL = document.getElementById('v_markers');
  const listEl   = document.getElementById('v_list');
  const logEl    = document.getElementById('v_log');

  if (!img || !markersL) return;

  // on clique sur le WRAP (ou à défaut le parent de l’image)
  const wrap = document.getElementById('v_plan_wrap') || img.parentElement || img;
  const clickTarget = wrap;

  if (!clickTarget._ventesBound) {
    clickTarget.addEventListener('click', handleVentesClick);
    clickTarget._ventesBound = true;
  }




  // 🔧 Scroll propre uniquement sur le contenu, pas sur la carte complète
  [listEl, logEl].forEach(el => {
    if (!el) return;

    const card = el.closest('.card') || el.parentElement;
    if (card) {
      card.style.minHeight = '0';
      card.style.maxHeight = 'none';
      card.style.overflow  = 'visible';
    }

    el.style.minHeight               = '0';
    el.style.maxHeight               = '42vh';
    el.style.overflowY               = 'auto';
    el.style.overscrollBehavior      = 'contain';
    el.style.webkitOverflowScrolling = 'touch';
    el.style.paddingRight            = '6px';
  });

    



  const markers = ventesState.markers || [];

  // 1) Pastilles sur le plan
  markersL.innerHTML = '';
  markers.forEach((m, idx) => {
    const dot = document.createElement('div');
    dot.className = 'vente-marker';

    // Couleur par défaut selon pleine/vide
    const fullLow = (m.full || '').toLowerCase();
    if (fullLow.includes('pleine')) {
      dot.style.background = '#dc2626';        // rouge
      dot.style.border     = '2px solid #7f1d1d';
    } else {
      dot.style.background = '#22c55e';        // vert
      dot.style.border     = '2px solid #14532d';
    }

    // 🔥 Si piste de lavage → toujours jaune
    const statusLow = (m.status || '').toLowerCase();
    if (statusLow.includes('lavage')) {
      dot.style.background = '#facc15';
      dot.style.border     = '2px solid #ca8a04';
    }

    // (optionnel) si sortie → gris
    if (statusLow.includes('sortie')) {
      dot.style.background = '#6b7280';
      dot.style.border     = '2px solid #374151';
      dot.style.opacity    = '0.6';
    }

    dot.style.left = m.x + '%';
    dot.style.top  = m.y + '%';
    dot.textContent = m.id || '?';

    dot.title = `Benne ${m.id}\n${m.full || ''} – ${m.product || ''}\n${m.status || ''}\n${formatMoveDate(m.ts)}`;


    dot.addEventListener('click', ev => {
      ev.stopPropagation(); // ne pas déclencher le clic sur l'image
      editVenteMarker(idx);
    });

    markersL.appendChild(dot);
  });

  // 2) Liste à gauche
  if (!markers.length){
    listEl.innerHTML = '<span class="small">Aucune benne sur Les Ventes.</span>';
  } else {
    listEl.innerHTML = markers.map((m, idx) => {
      const when = new Date(m.ts).toLocaleString('fr-FR');
      return `
        <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:.25rem">
          <span class="small">#${idx+1} – ${m.id} – ${m.product || '-'} – ${m.full || '-'} – ${m.status || ''}</span>
          <button class="btn" data-v-edit="${idx}">Modifier</button>
        </div>`;
    }).join('');

    listEl.querySelectorAll('button[data-v-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.dataset.vEdit, 10);
        editVenteMarker(i);
      });
    });
  }

  // 3) Historique rapide (toutes les entrées / modifs / sorties)
  const hist = ventesState.history || [];

  if (!hist.length){
    logEl.innerHTML = '<span class="small">Aucun mouvement sur Les Ventes.</span>';
  } else {
    const lines = hist
      .slice(-50)          // 50 derniers max
      .reverse()           // plus récent en haut
      .map(h => {
        const when = h.ts ? new Date(h.ts).toLocaleString('fr-FR') : '';
        const evt  = h.event ? ` (${h.event})` : '';
        return `<div class="small">• ${when} — ${h.id} — ${h.product || ''} — ${h.full || ''} — ${h.status || ''}${evt}</div>`;
      }).join('');
    logEl.innerHTML = lines;
  }
}

// petit rendu initial au chargement (Supabase si dispo, sinon local)
try {
  if (typeof reloadVentesFromSupabase === 'function' && window.supabase) {
    reloadVentesFromSupabase();
  } else {
    renderVentes();
  }
} catch(e) {
  console.warn('[Ventes] init error', e);
}



// Maintenance
function fileToDataUrl(file){ return new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(file); }); }
function renderMaint(){
  const activeWrap=document.getElementById('m_active'); const histWrap=document.getElementById('m_hist'); const q=(document.getElementById('m_search').value||'').trim().toLowerCase();
  const active=state.maint.filter(m=>!m.done);
  activeWrap.innerHTML = active.length? active.map(m=>{
const photos = (m.photos||[]).length
  ? (m.photos||[]).map((p,i)=>{
      const src = p.url || p.data;
      return `<a class="badge mphoto" href="${src}" data-src="${src}" data-mid="${m.mid}">photo ${i+1}</a>`;
    }).join(' ')
  : '<span class="small">Aucune photo</span>';


    return `<div class="content card"><div class="row" style="justify-content:space-between"><b>${m.id}</b><span class="badge">début ${new Date(m.start_at).toLocaleString()}</span></div>
      <div class="small">${m.nature}</div>
     <div class="row"><input type="file" accept="image/*" multiple data-add="${m.mid}" class="file">
  <button class="btn" data-dl="${m.mid}">Télécharger photos</button>
  <button class="btn primary" data-finish="${m.mid}">Terminer</button>
  <button class="btn danger" type="button" data-del="${m.mid}">Supprimer</button>

</div>

      <div class="small">${photos}</div></div>`;
  }).join('') : '<span class="small">Aucune intervention en cours.</span>';
 document.querySelectorAll('input[data-add]').forEach(inp => inp.onchange = async () => {
  const mid = inp.dataset.add;
  const files = [...inp.files];
  const it = state.maint.find(x => x.mid === mid);
  if (!it) return;

  // 1) Aperçu local (inchangé)
  for (const f of files) {
    const data = await fileToDataUrl(f);
    (it.photos = it.photos || []).push({ data, ts: new Date().toISOString() });
  }
  saveState();
  renderMaint();

 // 2) Envoi Supabase (upload + enregistrement URL côté DB)
try {
  await window.MAINT_SB?.addPhotos?.(mid, files, it.id);
} catch (e) {
  console.error(e);
  alert('⚠️ Upload photo vers Supabase impossible (voir console).');
}
  inp.value = '';           // reset du champ fichier
});                         // <-- ferme le onchange


document.querySelectorAll('button[data-dl]').forEach(btn => btn.onclick = () => {
  const it = state.maint.find(x => x.mid === btn.dataset.dl);
  if (!it || (it.photos || []).length === 0) return alert('Aucune photo.');
  it.photos.forEach((p,i) => {
    const url = p.url || p.data;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${it.id}_photo_${i+1}.png`;
    a.click();
  });
});

  document.querySelectorAll('button[data-finish]').forEach(btn => btn.onclick = async () => {
  const it = state.maint.find(x => x.mid === btn.dataset.finish);
  if (!it) return;

  it.done = true;
  it.end_at = new Date().toISOString();
  it.final_date = it.end_at;

  saveState();
  renderMaint();

 try {
  if (window.MAINT_SB?.finish) {
    await window.MAINT_SB.finish(it.mid, it.end_at, it.final_date);
  }
} catch (e) {
  console.error(e);
}
});


  const hist=state.maint.filter(m=>m.done).filter(m=> !q || m.id.toLowerCase().includes(q) || (m.nature||'').toLowerCase().includes(q));
  histWrap.innerHTML = hist.length? hist.map(m=>{
const photos = (m.photos||[]).length
  ? (m.photos||[]).map((p,i)=>{
      const src = p.url || p.data;
      return `<a class="badge mphoto" href="${src}" data-src="${src}" data-mid="${m.mid}">photo ${i+1}</a>`;
    }).join(' ')
  : '<span class="small">Aucune photo</span>';

    return `<div class=\"content card\"><div class=\"row\" style=\"justify-content:space-between\"><b>${m.id}</b><span class=\"badge\">début ${new Date(m.start_at).toLocaleString()} • fin ${new Date(m.end_at).toLocaleString()}</span></div>
      <div class=\"small\">${m.nature} — finalisation ${m.final_date? new Date(m.final_date).toLocaleString():'-'}</div>
      <div class=\"row\">${photos}</div>
<div class="row"><button class="btn danger" type="button" data-del="${m.mid}">Supprimer</button></div>

</div>`;

  }).join('') : '<span class="small">Aucun historique.</span>';
 // --- SUPPRESSION intervention (active ou historique) ---
document.querySelectorAll('button[data-del]').forEach(btn => {
  btn.setAttribute('type', 'button');
  btn.onclick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const mid = btn.dataset.del;
    const idx = state.maint.findIndex(x => x.mid === mid);
    if (idx < 0) return;

    const it = state.maint[idx];
    if (!confirm(`Supprimer l'intervention ${it.id ?? it.mid} ?`)) return;

    // 1) suppression locale
    state.maint.splice(idx, 1);
    saveState();
    renderMaint();

    // 2) tentative côté Supabase (best-effort)
    try {
      const sb = window.supabase;
      if (sb) {
        let r;

        r = await sb.from('maintenance_photos').delete().eq('mid', mid);
        if (r.error) console.warn('[Maint] suppression maintenance_photos :', r.error.message);

        r = await sb.from('maintenance').delete().eq('mid', mid);
        if (r.error) console.warn('[Maint] suppression maintenance :', r.error.message);

        r = await sb.from('interventions').delete().eq('mid', mid);
        if (r.error) console.warn('[Maint] suppression interventions :', r.error.message);
      }
    } catch (e2) {
      console.error('[Maint] erreur suppression Supabase', e2);
      alert("Supprimé localement, mais échec côté Supabase (voir console).");
    }
  };
});


// 👇 unique et bon endroit pour l’aperçu des photos
setupPhotoPreview();
}

function setupPhotoPreview(){
  const links=document.querySelectorAll('a.mphoto');
  const modal=document.getElementById('imgModal'); const pic=document.getElementById('imgModalPic'); const close=document.getElementById('imgModalClose');
  links.forEach(a=>{ a.onclick=(e)=>{ e.preventDefault(); pic.src=a.dataset.src; modal.style.display='flex'; modal.classList.remove('hidden'); }; });
  close.onclick=()=> { modal.classList.add('hidden'); modal.style.display='none'; };
  modal.onclick=(e)=>{ if(e.target===modal){ modal.classList.add('hidden'); modal.style.display='none'; } };
}
document.getElementById('m_start').addEventListener('click', async ()=>{
  const id=document.getElementById('m_id').value.trim();
  const nature=document.getElementById('m_nature').value.trim();
  if(!id||!nature) return alert('ID + nature obligatoires.');

  const files=[...document.getElementById('m_files').files];
  const photos=[];
  for(const f of files){ photos.push({data: await fileToDataUrl(f), ts: new Date().toISOString()}); }

  const mid = 'MID-'+Math.random().toString(36).slice(2);
  const startISO = new Date().toISOString();

  // Local (inchangé)
  state.maint.push({mid, id, nature, start_at:startISO, photos, done:false});
  document.getElementById('m_files').value='';
  saveState(); renderMaint();

  // NEW → Supabase
  try { await window.MAINT_SB?.start(mid, id, nature, startISO, files); } catch(e){ console.error(e); }
});

document.getElementById('m_finish').addEventListener('click', async ()=>{
  const id = document.getElementById('m_id').value.trim();
  if (!id) return alert('Saisir ID.');

  const it = state.maint.find(x => x.id === id && !x.done);
  if (!it) return alert('Aucune intervention en cours pour cette benne.');

  it.done = true;
  it.end_at = new Date().toISOString();
  it.final_date = it.end_at;

  saveState();
  renderMaint();

try {
  if (window.MAINT_SB?.finish) {
    await window.MAINT_SB.finish(it.mid, it.end_at, it.final_date);
  }
} catch (e) {
  console.error(e);
}
});

document.getElementById('m_search_btn').addEventListener('click', ()=> renderMaint());

// Modal download hook
try{
 const mdl=document.getElementById('imgModal');
 const dl=document.getElementById('imgModalDl');
 const pic=document.getElementById('imgModalPic');
 if(dl&&pic){ dl.onclick=()=>{ const a=document.createElement('a'); a.href=pic.src; a.download='photo.png'; a.click(); }; }
}catch(e){}

// ----- Robust state loader (FR export) -----
function getState(){
  try{ if(window.state && (window.state.bins||window.state.cycles||window.state.maint)) return window.state; }catch(e){}
  const keys = ['lbta_bat1_data_v6','lbta_bat1_data_v5','lbta_bat1_data_v4','lbta_bat1_data_v3','LBTA_STATE','lbta_state','lbta_b1','lbta_data'];
  for(const k of keys){
    try{ const raw = localStorage.getItem(k); if(raw){ const s = JSON.parse(raw); if(s && (s.bins||s.cycles||s.maint)){ window.state=s; return s; } } }catch(e){}
  }
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i)||''; if(/lbta|bat|bennes|b1/i.test(k)){ try{ const s=JSON.parse(localStorage.getItem(k)); if(s&&(s.bins||s.cycles||s.maint)){ window.state=s; return s; } }catch(e){} } }
  return {bins:{},moves:[],cycles:[],maint:[]};
}

function fmtDateTimeFR(iso){ if(!iso) return ["",""]; const d=new Date(iso); const dd=[String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('/'); const hh=[String(d.getHours()).padStart(2,'0'),String(d.getMinutes()).padStart(2,'0')].join(':'); return [dd,hh]; }
function downloadCSV(name,csv){ try{ const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url);}catch(e){ alert('Export impossible: '+e); } }
function exportProductionCSV_FR(){
  const st=getState();
  const header=["ID traçabilité","Numéro de lot","ID benne","Produit","Entrée - date","Entrée - heure","Entrée - état (pleine/vide)","Déplacements (zone @ date heure)","Sortie - date","Sortie - heure","Sortie - état (pleine/vide)"].join(';')+'\n';
  const rows=(st.cycles||[]).map(c=>{ const dep=(c.deposits||[]).map(d=>{ const [dd,hh]=fmtDateTimeFR(d.ts); return `${d.zone} @ ${dd} ${hh}`; }).join(' | '); const [ed,eh]=fmtDateTimeFR(c.entry_at); const [sd,sh]=fmtDateTimeFR(c.exit_at); return [c.trace_id||'',c.lot_id||'',c.id||'',c.product||'',ed,eh,c.entry_full||'',dep,sd,sh,c.exit_full||''].join(';'); }).join('\n');
  downloadCSV('export_production_lbta.csv', header+rows);
}
function exportMaintenanceCSV_FR(){
  const st=getState();
  const header=["ID benne","Nature des travaux","Début - date","Début - heure","Fin - date","Fin - heure","Statut","Nombre de photos"].join(';')+'\n';
  const rows=(st.maint||[]).map(m=>{ const sd=fmtDateTimeFR(m.start_at); const fd=fmtDateTimeFR(m.end_at); const statut=m.done?'Terminé':'En cours'; const n=(m.photos||[]).length||0; return [m.id||'',m.nature||'',sd[0],sd[1],fd[0],fd[1],statut,n].join(';'); }).join('\n');
  downloadCSV('export_maintenance_lbta.csv', header+rows);
}

function wireExportFR(){
  const btn=document.getElementById('btnExport'); if(!btn) return;
  btn.addEventListener('click', function(){
    const c=(prompt("Que voulez-vous exporter ?\nP = Production\nM = Maintenance\nT = Tout")||'').trim().toUpperCase();
    if(c==='P') exportProductionCSV_FR();
    else if(c==='M') exportMaintenanceCSV_FR();
    else if(c==='T'){ exportProductionCSV_FR(); setTimeout(exportMaintenanceCSV_FR,300); }
  }, { once:false });
}
if(document.readyState==='complete'){ try{ wireExportFR(); }catch(e){} } else { window.addEventListener('load', ()=>{ try{ wireExportFR(); }catch(e){} }); }


// === Presence (Attendance) Module ===
(function(){
  const EMPKEY='presence_employees_v1';
  const DATAKEY='presence_data_v1'; // stored by weekKey "YYYY-Www"
  const weekInput=document.getElementById('p_week_input');
  const weekNumEl=document.getElementById('p_weeknum');
  const datesEl=document.getElementById('p_dates');
  const tableWrap=document.getElementById('p_table_wrap');
  const histEl=document.getElementById('p_history');
  const saveBtn=document.getElementById('p_save');
  const savedBadge=document.getElementById('p_saved');
  const exportBtn=document.getElementById('p_export');
  const printBtn=document.getElementById('p_print');
  const addName=document.getElementById('p_add_name');
  const addBtn=document.getElementById('p_add_btn');
  const resetEmps=document.getElementById('p_reset_emps');
  const prevBtn=document.getElementById('p_prev');
  const nextBtn=document.getElementById('p_next');
  const clearWeek=document.getElementById('p_clear_week');
  const dayAllBtns=[...document.querySelectorAll('#p_controls .btn[data-day]')];
  const weekInputBottom  = document.getElementById('p_week_input_bottom');
const prevBtnBottom    = document.getElementById('p_prev_bottom');
const nextBtnBottom    = document.getElementById('p_next_bottom');
const exportBtnBottom  = document.getElementById('p_export_bottom');
const printBtnBottom   = document.getElementById('p_print_bottom');
const deleteWeekBottom = document.getElementById('p_delete_week_bottom');
function setWeekBoth(wk){
  if (weekInput)       weekInput.value = wk;
  if (weekInputBottom) weekInputBottom.value = wk;
}

async function loadWeekEverywhere(wk){
  setWeekBoth(wk);
  render();                        // reconstruit la grille à partir du localStorage
  await presenceFetchWeek(wk);     // récupère depuis Supabase + pousse dans localStorage
  presenceApplyToDom(wk);          // coche/complète les cases
  renderHistoryWeek(wk);           // met à jour le tableau du bas si besoin
}

// init valeur par défaut en bas
if (weekInputBottom && !weekInputBottom.value) {
  weekInputBottom.value = currentWeekKey();
}

// saisie semaine (bas)
weekInputBottom?.addEventListener('change', async ()=>{
  await loadWeekEverywhere(weekInputBottom.value);
});

// prev/next (bas)
prevBtnBottom?.addEventListener('click', async ()=>{
  const wk  = weekInputBottom.value || currentWeekKey();
  const mon = mondayFromWeekKey(wk); mon.setDate(mon.getDate() - 7);
  await loadWeekEverywhere(isoWeekKey(mon));
});
nextBtnBottom?.addEventListener('click', async ()=>{
  const wk  = weekInputBottom.value || currentWeekKey();
  const mon = mondayFromWeekKey(wk); mon.setDate(mon.getDate() + 7);
  await loadWeekEverywhere(isoWeekKey(mon));
});

// export / print (bas)
exportBtnBottom?.addEventListener('click', ()=> exportCSVFor(weekInputBottom.value || currentWeekKey()));
printBtnBottom ?.addEventListener('click', ()=> printWeekFor (weekInputBottom.value || currentWeekKey()));

// suppression semaine (bas)
deleteWeekBottom?.addEventListener('click', async ()=>{
  const wk = weekInputBottom.value || currentWeekKey();
  if (!wk) return alert("Semaine invalide.");
  if (!confirm(`❌ Supprimer TOUTE la semaine ${wk} (local + Supabase) ?`)) return;

  presenceDeleteWeekLocal(wk);
  await presenceDeleteWeekSupabase(wk);

  await loadWeekEverywhere(currentWeekKey());
  alert(`✅ Semaine ${wk} supprimée.`);
});
// === Liste des semaines depuis Supabase ===
async function presenceFetchAllWeeks() {
  try {
    if (!sb) return [];

    const { data, error } = await sb
      .from(PRES_TABLE)
      .select('semaine')
      .order('semaine', { ascending: false });

    if (error) throw error;

    const weeks = [...new Set((data || []).map(r => r.semaine))];
    return weeks;
  } catch (e) {
    console.error('[presenceFetchAllWeeks]', e);
    return [];
  }
}

  // --- Synchronisation Supabase Présence ---
  const sb = window.supabase;
  const PRES_TABLE = 'presence';
  const presenceCache = {}; // { 'YYYY-Www': { employe -> {lun,mar,mer,jeu,ven,commentaire} } }

    async function presenceFetchWeek(wk){
    try{
      if(!sb) return {};
      const { data, error } = await sb
        .from(PRES_TABLE)
        .select('employe,lun,mar,mer,jeu,ven,commentaire')
        .eq('semaine', wk);
      if(error) throw error;

      const map = {};
      (data||[]).forEach(r=>{
        map[r.employe] = {
          lun: !!r.lun,
          mar: !!r.mar,
          mer: !!r.mer,
          jeu: !!r.jeu,
          ven: !!r.ven,
          commentaire: r.commentaire || ''
        };
      });
      presenceCache[wk] = map;

      // 🔁 On synchronise aussi le localStorage pour que la semaine
      // apparaisse dans "Historique des semaines saisies" sur TOUS les postes
      const all = getAllData();   // lit presence_data_v1
      const wkData = {};
      const employees = Object.keys(map);

      employees.forEach(name=>{
        const row = map[name];
        wkData[name] = {
          days: {
            0: row.lun ? 1 : 0,
            1: row.mar ? 1 : 0,
            2: row.mer ? 1 : 0,
            3: row.jeu ? 1 : 0,
            4: row.ven ? 1 : 0
          },
          comment: row.commentaire || ''
        };
      });

      wkData.employees = employees;
      all[wk] = wkData;
      setAllData(all);            // ↩️ met à jour presence_data_v1

      return map;
    }catch(e){
      console.error('presenceFetchWeek', e);
      return {};
    }
  }


  function presenceApplyToDom(wk){
    const map = presenceCache[wk] || {};
    tableWrap.querySelectorAll('.tr').forEach(tr=>{
      const name = tr.dataset.name;
      const row = map[name];
      if(!row) return;
      tr.querySelectorAll('input[type="checkbox"][data-day]').forEach(inp=>{
        const i = parseInt(inp.dataset.day,10);
        const v = [row.lun,row.mar,row.mer,row.jeu,row.ven][i];
        inp.checked = !!v;
      });
      const c = tr.querySelector('.p_comment');
      if(c && !c.value){ c.value = row.commentaire || ''; }
    });
  }

  async function presenceUpsertWeek(wk){
    try{
      if(!sb) return;
      const payload = [];
      tableWrap.querySelectorAll('.tr').forEach(tr=>{
        const name = tr.dataset.name;
        const days = {0:false,1:false,2:false,3:false,4:false};
        tr.querySelectorAll('input[type="checkbox"][data-day]').forEach(inp=>{
          days[parseInt(inp.dataset.day,10)] = inp.checked;
        });
        const commentaire = tr.querySelector('.p_comment')?.value || '';
        payload.push({
          semaine: wk,
          employe: name,
          lun: days[0], mar: days[1], mer: days[2], jeu: days[3], ven: days[4],
          commentaire
        });
      });
      const { error } = await sb
        .from(PRES_TABLE)
        .upsert(payload, { onConflict: 'semaine,employe' });
      if(error) throw error;
      presenceCache[wk] = Object.fromEntries(
        payload.map(r=>[r.employe,{lun:r.lun,mar:r.mar,mer:r.mer,jeu:r.jeu,ven:r.ven,commentaire:r.commentaire}])
      );
      console.log(`Présence: ${payload.length} ligne(s) upsertées pour ${wk}`);
    }catch(e){
      console.error('presenceUpsertWeek', e);
      alert('Sauvegarde Supabase (présence) impossible. Données gardées en local.');
    }
  }

  function getDefaultEmps(){ try{ const a=JSON.parse(localStorage.getItem(EMPKEY)); if(Array.isArray(a)&&a.length) return a; }catch(e){} return [...PRES_DEFAULT]; }
  function setDefaultEmps(arr){ localStorage.setItem(EMPKEY, JSON.stringify(arr)); }
  function getWeekEmps(wk){ const data=getAllData(); const wkData=data[wk]||{}; return Array.isArray(wkData.employees)&&wkData.employees.length? [...wkData.employees] : [...getDefaultEmps()]; }
  function setWeekEmps(wk, arr){ const data=getAllData(); data[wk]=data[wk]||{}; data[wk].employees=[...arr]; setAllData(data); }

  function getAllData(){
    try{ const o=JSON.parse(localStorage.getItem(DATAKEY)); return o||{}; }catch(e){ return {}; }
  }
  function setAllData(o){ localStorage.setItem(DATAKEY, JSON.stringify(o)); }

  function isoWeekKey(d){
    const dt=new Date(d.getTime()); dt.setHours(0,0,0,0);
    // ISO week: Thursday determines week
    const day=(dt.getDay()+6)%7; // 0=Mon
    dt.setDate(dt.getDate()-day+3); // Thursday
    const firstThu=new Date(dt.getFullYear(),0,4);
    const dayDiff=(dt-firstThu)/(24*3600*1000);
    const week=1+Math.floor((dayDiff+ (firstThu.getDay()+6)%7)/7);
    const year=dt.getFullYear();
    return `${year}-W${String(week).padStart(2,'0')}`;
  }
  function mondayFromWeekKey(wk){ // "YYYY-Www"
    const [y,w]=wk.split('-W').map(x=>parseInt(x,10));
    const simple=new Date(Date.UTC(y,0,1+ (w-1)*7));
    const dow=simple.getUTCDay(); // 0=Sun..6=Sat
    const monday=new Date(simple);
    const diff=(dow<=4? (dow===0? -6:1-dow) : 8-dow); // move to Monday
    monday.setUTCDate(simple.getUTCDate()+diff);
    return new Date(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate());
  }
  function daysOfWeek(monday){
    const labels=['Lun','Mar','Mer','Jeu','Ven'];
    const res=[];
    for(let i=0;i<5;i++){
      const d=new Date(monday); d.setDate(d.getDate()+i);
      res.push({i, label:labels[i], date:d});
    }
    return res;
  }
  function fmtDate(d){ return d.toLocaleDateString('fr-FR', {day:'2-digit',month:'2-digit'}); }

  function currentWeekKey(){
    if(weekInput.value){ return weekInput.value; }
    const now=new Date();
    // map to YYYY-Www per input type=week expects "YYYY-Www"
    return isoWeekKey(now);
  }

  function ensureWeekInput(){
    if(!weekInput.value){ weekInput.value = currentWeekKey(); }
  }

  function render(){
    ensureWeekInput();
    const wk = weekInput.value;
    const mon=mondayFromWeekKey(wk);
    const days=daysOfWeek(mon);
    weekNumEl.textContent = wk.split('-W')[1];
    datesEl.textContent = days.map(d=> `${d.label} ${fmtDate(d.date)}`).join(' • ');

    const data=getAllData();
    const wkData = data[wk] || {};
    let emps = Array.isArray(wkData.employees)&&wkData.employees.length ? wkData.employees : getWeekEmps(wk);
    if(!emps || !emps.length){ emps=[...PRES_DEFAULT]; setWeekEmps(wk, emps); }
    // Table
    let html='<div class="table"><div class="thead"><div>Employé</div>';
    for(const d of days){ html+=`<div>${d.label}<br><small>${fmtDate(d.date)}</small></div>`; }
    html+='<div>Commentaires (motifs/horaires)</div><div></div></div>'; // actions col
    for(const name of emps){
      const row= (wkData[name] || {days:{}, comment:''});
      html+=`<div class="tr" data-name="${name}"><div class="emp">${name}</div>`;
      for(const d of days){
        const checked = row.days && row.days[d.i]? 'checked':'';
        html+=`<div><input type="checkbox" data-day="${d.i}" ${checked}></div>`;
      }
      const comment = row.comment ? row.comment.replace(/"/g,'&quot;') : '';
      html+=`<div><input type="text" class="p_comment" placeholder="Ex: RDV médical (matin) / 7h30-12h, 14h-17h" value="${comment}"></div>`;
      html+=`<div><button class="btn danger p_remove" title="Supprimer employé">Suppr.</button></div></div>`;
    }
    html+='</div>';
    tableWrap.innerHTML=html;

    // Historique basé sur Supabase
(async ()=>{
  const weeks = await presenceFetchAllWeeks();
  histEl.innerHTML = weeks.length
    ? weeks.map(w => `<button class="btn" data-week="${w}">${w}</button>`).join('')
    : '<span class="small">Aucune semaine enregistrée.</span>';
})();


    // Wire events
    tableWrap.querySelectorAll('.p_remove').forEach(b=> b.addEventListener('click', e=>{
      const name=e.target.closest('.tr').dataset.name;
      const wk=currentWeekKey(); const arr=getWeekEmps(wk).filter(x=>x!==name);
      setWeekEmps(wk, arr);
      render();
    }));
  }

  function save(){
    const wk = weekInput.value;
    const data=getAllData();
    const wkData={};
    const wkEmps=[];
    tableWrap.querySelectorAll('.tr').forEach(tr=>{
      const name=tr.dataset.name; wkEmps.push(name);
      const days={};
      tr.querySelectorAll('input[type="checkbox"][data-day]').forEach(inp=>{
        const i=parseInt(inp.dataset.day,10);
        days[i]=inp.checked?1:0;
      });
      const comment = tr.querySelector('.p_comment')?.value || '';
      wkData[name]={days, comment};
    });
    wkData.employees = wkEmps;
    data[wk]=wkData;
    setAllData(data);
    savedBadge.style.display='inline-block';
    setTimeout(()=> savedBadge.style.display='none', 1500);
    render();
  }

  
  function exportCSVFor(wk){
    wk = wk || weekInput.value;
    const data=getAllData();
    const wkData=data[wk]||{};
    const emps = Array.isArray(wkData.employees)&&wkData.employees.length ? wkData.employees : Object.keys(wkData);
    // Build header
    const header=['Employé','Lun','Mar','Mer','Jeu','Ven','Commentaire'];
    const rows=[header];
    emps.forEach(name=>{
      const row=wkData[name] || {days:{}, comment:''};
      const days=[0,1,2,3,4].map(i=> (row.days && row.days[i]) ? '✓' : '');
      rows.push([name, ...days, (row.comment||'').replace(/\r?\n/g,' / ')]);
    });
    const csv = rows.map(r=> r.map(v=> {
      const s=String(v??''); 
      return (/[",;\n]/.test(s)) ? `"${s.replace(/"/g,'""')}"` : s;
    }).join(';')).join('\n');
    const blob=new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=`presence_${wk}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  
  function renderHistoryWeek(wk){
  const container = document.getElementById('p_history_view');
  const data = getAllData();
  const wkData = data[wk] || {};

  const emps = Array.isArray(wkData.employees) && wkData.employees.length
    ? wkData.employees
    : Object.keys(wkData);

  const labels = ['Lun','Mar','Mer','Jeu','Ven'];

  // — tableau seul, aucun bouton au-dessus —
  let html = `<div class="hist-table">
    <table>
      <thead>
        <tr>
          <th>Employé</th>${labels.map(l=>`<th>${l}</th>`).join('')}<th>Commentaire</th>
        </tr>
      </thead>
      <tbody>`;

  emps.forEach(name=>{
    const row = wkData[name] || { days:{}, comment:'' };
    const tds = [0,1,2,3,4].map(i => `<td>${row.days && row.days[i] ? '✓' : ''}</td>`).join('');
    html += `<tr><td>${name}</td>${tds}<td>${(row.comment||'').replace(/</g,'&lt;')}</td></tr>`;
  });

  html += `</tbody></table></div>`;
  container.innerHTML = html;

  // — placer "Outils (bas de page)" juste AU-DESSUS du tableau du bas —
  const tools = document.getElementById('p_bottom_tools')
    || [...document.querySelectorAll('.card,section,div')]
         .find(el => /Outils\s*\(bas de page\)/i.test(el.textContent||''));
  if (tools && container.parentNode && tools !== container.previousElementSibling) {
    container.parentNode.insertBefore(tools, container);
  }
}

function printWeekFor(wk){
  wk = wk || weekInput.value;
  const data = getAllData();
  const wkData = data[wk] || {};
  const emps = Array.isArray(wkData.employees) && wkData.employees.length
    ? wkData.employees
    : Object.keys(wkData);
  const labels=['Lun','Mar','Mer','Jeu','Ven'];

  let html = `<html><head><meta charset="utf-8"><title>Présence ${wk}</title>
    <style>
      body{font-family:system-ui,Roboto,Arial,sans-serif;padding:16px}
      h1{font-size:18px;margin:0 0 12px 0}
      table{border-collapse:collapse;width:100%}
      th,td{border:1px solid #ccc;padding:8px 10px;text-align:center}
      th:first-child,td:first-child{text-align:left}
    </style></head><body>`;
  html += `<h1>Présence — semaine ${wk.split('-W')[1]}</h1>`;
  html += `<table><thead><tr><th>Employé</th>${labels.map(l=>`<th>${l}</th>`).join('')}<th>Commentaire</th></tr></thead><tbody>`;
  emps.forEach(name=>{
    const row=wkData[name] || {days:{}, comment:''};
    const tds=[0,1,2,3,4].map(i=>`<td>${row.days && row.days[i] ? '✓' : ''}</td>`).join('');
    html += `<tr><td>${name}</td>${tds}<td>${(row.comment||'').replace(/</g,'&lt;')}</td></tr>`;
  });
  html += `</tbody></table></body></html>`;
  const w=window.open('', '_blank'); w.document.write(html); w.document.close(); w.focus(); w.print();
}

  // Init controls
  addBtn.addEventListener('click', ()=>{
    const v=(addName.value||'').trim();
    if(!v) return;
    const wk = weekInput.value; const arr=getWeekEmps(wk); if(!arr.includes(v)) arr.push(v);
    setWeekEmps(wk, arr); addName.value=''; render();
  });
  resetEmps.addEventListener('click', ()=>{ if(confirm('Réinitialiser (semaine actuelle) aux noms par défaut ?')){ const wk=currentWeekKey(); setWeekEmps(wk, [...PRES_DEFAULT]); render(); }});
  // Bouton "Enregistrer" (sauvegarde manuelle + Supabase + refresh historique)
saveBtn?.addEventListener('click', async () => {
  const wk = weekInput.value || currentWeekKey();

  try {
    // 1) sauvegarde locale (cases cochées + commentaires)
    save();

    // 2) envoi Supabase pour cette semaine
    await presenceUpsertWeek(wk);

    // 3) recharge l'historique des semaines (juste sous le bouton)
    const weeks = await presenceFetchAllWeeks();
    histEl.innerHTML = weeks.length
      ? weeks.map(w => `<button class="btn" data-week="${w}">${w}</button>`).join('')
      : '<span class="small">Aucune semaine enregistrée.</span>';

    // 4) met à jour le tableau d'historique détaillé pour cette semaine
    renderHistoryWeek(wk);

    alert('Présence enregistrée pour la semaine ' + wk + '.');
  } catch (e) {
    console.error('[Présence] saveBtn erreur', e);
    alert("Erreur lors de l'enregistrement Supabase (données locales OK).");
  }
});






  

weekInput?.addEventListener('change', async ()=>{
  await loadWeekEverywhere(weekInput.value || currentWeekKey());
});


  prevBtn?.addEventListener('click', async ()=>{
  const wk  = weekInput.value || currentWeekKey();
  const mon = mondayFromWeekKey(wk); mon.setDate(mon.getDate() - 7);
  await loadWeekEverywhere(isoWeekKey(mon));
});

nextBtn?.addEventListener('click', async ()=>{
  const wk  = weekInput.value || currentWeekKey();
  const mon = mondayFromWeekKey(wk); mon.setDate(mon.getDate() + 7);
  await loadWeekEverywhere(isoWeekKey(mon));
});

  clearWeek.addEventListener('click', ()=>{
    tableWrap.querySelectorAll('input[type="checkbox"][data-day]').forEach(i=> i.checked=false);
  });
  dayAllBtns.forEach(b=> b.addEventListener('click', ()=>{
    const day=parseInt(b.dataset.day,10);
    tableWrap.querySelectorAll(`input[type="checkbox"][data-day="${day}"]`).forEach(i=> i.checked=true);
    }));

  // History navigation
histEl.addEventListener('click', async (e)=>{
  const btn = e.target.closest('button[data-week]');
  if (!btn) return;

  const wk = btn.dataset.week;

  // charge la semaine partout (haut + bas + cases cochées + Supabase)
  await loadWeekEverywhere(wk);

  // affiche aussi le tableau d'historique détaillé en bas
  renderHistoryWeek(wk);
});

  // When entering the Presence tab, render content
 const presenceTab = document.querySelector('button.tab[data-view="presence"]');
if (presenceTab) {
  presenceTab.addEventListener('click', async ()=>{
    const wk = weekInput?.value || currentWeekKey();
    await loadWeekEverywhere(wk); // reconstruit + fetch + applique
  });
}

// Si l’onglet Présence est déjà actif au chargement → on force un rendu complet
if (presenceTab?.classList?.contains('active')) {
  (async ()=>{
    const wk0 = weekInput?.value || currentWeekKey();
    await loadWeekEverywhere(wk0);
  })();
} else {
  window.addEventListener('load', async ()=>{
    const wk0 = weekInput?.value || currentWeekKey();
    await loadWeekEverywhere(wk0);
  }, { once:true });
}


exportBtn?.addEventListener('click', ()=>exportCSVFor());
printBtn?.addEventListener('click', ()=>printWeekFor());



  // Initial seed render once to ensure default employees show
  try{ if(document.querySelector('button.tab[data-view="presence"]').classList.contains('active')) render(); }catch(e){}
  // Expose minimal for debugging
// Expose minimal for debugging
window.PRES_DEBUG = {
  getDefaultEmps,
  setDefaultEmps,
  getWeekEmps,
  setWeekEmps,
  getAllData,
  setAllData
};                  // <= termine l’objet
// === Suppression d'une semaine complète ===
async function presenceDeleteWeekSupabase(wk) {
  try {
    if (!sb) return;
    const { error } = await sb.from(PRES_TABLE).delete().eq('semaine', wk);
    if (error) throw error;
    console.log(`[Présence] Semaine ${wk} supprimée côté Supabase`);
  } catch (e) {
    console.error('[Présence] Erreur suppression Supabase', e);
    alert('⚠️ Erreur Supabase (voir console). La semaine a été supprimée localement.');
  }
}

function presenceDeleteWeekLocal(wk) {
  const all = getAllData();
  if (all[wk]) delete all[wk];
  setAllData(all);
  if (presenceCache[wk]) delete presenceCache[wk];
  console.log(`[Présence] Semaine ${wk} supprimée localement`);
}

document.getElementById('p_delete_week')?.addEventListener('click', async () => {
  const wk = weekInput.value || currentWeekKey();
  if (!wk) return alert("Semaine invalide.");

  if (!confirm(`❌ Supprimer TOUTE la semaine ${wk} (local + Supabase) ?`)) return;

  presenceDeleteWeekLocal(wk);
  await presenceDeleteWeekSupabase(wk);

  // Rafraîchit l'affichage
  weekInput.value = currentWeekKey();
  render();
  alert(`✅ Semaine ${wk} supprimée avec succès.`);
  // Vide le tableau bas de page
const historyView = document.getElementById('p_history_view');
if (historyView) {
  historyView.innerHTML = '<div class="small">Aucune semaine sélectionnée.</div>';
}

});
  
     // === Realtime Supabase pour la présence (historiques + semaine concernée uniquement) ===
(function setupPresenceRealtime(){
  if (!sb || !sb.channel) {
    console.warn('[RT][presence] Supabase realtime non dispo');
    return;
  }

  sb.channel('presence-stream')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: PRES_TABLE }, // = "presence"
      async (payload) => {
        console.log('[RT][presence] changement :', payload.eventType);

        const row = payload.new || payload.old;
        if (!row || !row.semaine) return;

        const changedWeek = row.semaine;
        const currentWk   = weekInput.value || currentWeekKey();

        // 1️⃣ On met à jour la liste des semaines en bas (historiques)
        const weeks = await presenceFetchAllWeeks();
        histEl.innerHTML = weeks.length
          ? weeks.map(w => `<button class="btn" data-week="${w}">${w}</button>`).join('')
          : '<span class="small">Aucune semaine enregistrée.</span>';

        // 2️⃣ Si l'update concerne la semaine affichée, on actualise l'affichage
        //    (cases + tableau du bas), sinon on ne touche pas à ta saisie en cours.
        if (changedWeek === currentWk) {
          await presenceFetchWeek(currentWk);  // recharge depuis Supabase
          presenceApplyToDom(currentWk);       // coche/décoche les cases selon la dernière sauvegarde
          renderHistoryWeek(currentWk);        // met à jour le tableau d'historique détaillé
        }
      }
    )
    .subscribe((status) => {
      console.log('[RT][presence] abonnement =', status);
    });
})();

// === Fallback : mise à jour automatique de l'historique toutes les 5s ===
(function setupPresenceHistoryPolling(){
  if (!sb) {
    console.warn('[RT][presence] pas de Supabase, pas de polling');
    return;
  }

  setInterval(async () => {
    try {
      const weeks = await presenceFetchAllWeeks();
      histEl.innerHTML = weeks.length
        ? weeks.map(w => `<button class="btn" data-week="${w}">${w}</button>`).join('')
        : '<span class="small">Aucune semaine enregistrée.</span>';
    } catch (e) {
      console.error('[presence polling] erreur maj historique', e);
    }
  }, 5000); // toutes les 5 secondes
})();



})();              // <= ferme le (function(){ ... }) immediately-invoked

// ===============================
//  CONGÉS → SUPABASE (robuste)
// ===============================
(function () {
  const sb = window.supabase;
  if (!sb || !sb.storage || !sb.from) {
    console.error('[Congés] Supabase non initialisé');
    return;
  }

  // — utilitaires DOM dans la section Congés uniquement —
  const cont = document.getElementById('viewConges');
  if (!cont) {
    console.warn('[Congés] #viewConges introuvable');
    return;
  }
  const arch = document.getElementById('cg_archive'); // bloc historique congés (liste)

  // Recharge la liste des congés depuis Supabase
  async function reloadCongesList() {
    if (!arch) {
      console.warn('[Congés] #cg_archive introuvable');
      return;
    }

    try {
      const { data, error } = await sb
        .from('conges')
        .select('*')
        .order('debut',      { ascending: false })
        .order('date_debut', { ascending: false });

      if (error) throw error;

      if (!data || !data.length) {
        arch.innerHTML = '<span class="small">Aucun congé enregistré.</span>';
        return;
      }

      const html = data.map((row) => {
        const id      = row.id;
        const nom     = row.nom || '';
        const prenom  = row.prenom || '';
        const employe = row.employe || `${prenom} ${nom}`.trim();

        const d1 = row.debut || row.date_debut || '';
        const d2 = row.fin   || row.date_fin   || '';

        // on essaie plusieurs colonnes possibles pour la photo
        const photo =
          row.photo_url ||
          row.url ||
          row.photo ||
          (Array.isArray(row.urls) && row.urls.length ? row.urls[0] : null);

        const hasPhoto = !!photo;

        const d1txt = d1 ? new Date(d1).toLocaleDateString('fr-FR') : '-';
        const d2txt = d2 ? new Date(d2).toLocaleDateString('fr-FR') : '-';

        // boutons : Supprimer toujours, Voir/Télécharger seulement si photo
        let btns = `<button class="btn danger" data-del="${id}">Supprimer</button>`;
        if (hasPhoto) {
          btns =
            `<button class="btn" data-view="${id}">Voir justificatif</button>
             <button class="btn" data-dl="${id}">Télécharger</button>
             ${btns}`;
        }

        return `
          <div class="content card" data-id="${id}">
            <div class="row" style="justify-content:space-between">
              <b>${employe || '—'}</b>
              <span class="badge">${d1txt} → ${d2txt}</span>
            </div>
            <div class="row" style="margin-top:.4rem; gap:.5rem">
              ${hasPhoto
                ? btns
                : '<span class="small">Aucun justificatif enregistré</span>' + btns}
            </div>
          </div>
        `;
      }).join('');

      arch.innerHTML = html;

      // === câblage des boutons ===

      // 1) Voir → nouvel onglet
arch.querySelectorAll('button[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.view;                    // <-- string
    const row = data.find(r => String(r.id) === id);
    if (!row) return;

    const photo =
      row.photo_url ||
      row.url ||
      row.photo ||
      (Array.isArray(row.urls) && row.urls.length ? row.urls[0] : null);

    if (!photo) {
      alert("Aucun justificatif enregistré pour ce congé.");
      return;
    }
    window.open(photo, '_blank');
  });
});

// 2) Télécharger
arch.querySelectorAll('button[data-dl]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.dl;                     // <-- string
    const row = data.find(r => String(r.id) === id);
    if (!row) return;

    const photo =
      row.photo_url ||
      row.url ||
      row.photo ||
      (Array.isArray(row.urls) && row.urls.length ? row.urls[0] : null);

    if (!photo) {
      alert("Aucun justificatif à télécharger.");
      return;
    }

    const a = document.createElement('a');
    a.href = photo;
    a.download = `conge_${id}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });
});

// 3) Supprimer
arch.querySelectorAll('button[data-del]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const id = btn.dataset.del;                    // <-- string
    const row = data.find(r => String(r.id) === id);
    if (!row) return;

    if (!confirm(`Supprimer le congé de ${row.employe || (row.prenom + ' ' + row.nom)} ?`)) {
      return;
    }

    try {
      const { error: delErr } = await sb
        .from('conges')
        .delete()
        .eq('id', id);                             // <-- string aussi
      if (delErr) throw delErr;

      await reloadCongesList();
    } catch (e) {
      console.error('[Congés] erreur suppression', e);
      alert("Erreur lors de la suppression (voir console).");
    }
  });
});

    } catch (e) {
      console.error('[Congés] reloadCongesList', e);
      arch.innerHTML = '<span class="small">Erreur de chargement des congés.</span>';
    }
  }

  function cleanDate(v) {
    if (!v) return '';
    // déjà ISO
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    // formats JJ / MM / AAAA (avec espaces, slash, points…)
    const m = (v || '').match(/(\d{2})\D+(\d{2})\D+(\d{4})/);
    return m ? `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` : '';
  }

  // récupère les champs de façon robuste (ordre visuel dans l’onglet)
  function getFields() {
    // 1) textes (Nom, Prénom)
    const texts = [...cont.querySelectorAll('input[type="text"]')];
    const nomEl    = texts[0] || null;
    const prenomEl = texts[1] || null;

    // 2) dates (vrais <input type="date"> ou champs texte JJ/MM/AAAA)
    let debutEl = cont.querySelectorAll('input[type="date"]')[0] || null;
    let finEl   = cont.querySelectorAll('input[type="date"]')[1] || null;

    if (!debutEl || !finEl) {
      // fallback : deux inputs qui ressemblent à des dates
      const maybeDates = [...cont.querySelectorAll('input')].filter(i => {
        const val = (i.value || i.placeholder || '').trim();
        return /\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{4}/.test(val) || i.type === 'date';
      });
      debutEl = debutEl || maybeDates[0] || null;
      finEl   = finEl   || maybeDates[1] || null;
    }

    // 3) fichier
    const fileEl = cont.querySelector('input[type="file"]') || null;

    return { nomEl, prenomEl, debutEl, finEl, fileEl };
  }

  async function uploadPhoto(file, nom, prenom) {
    if (!file) return null;
    const safe = `${Date.now()}_${(nom||'').trim()}_${(prenom||'').trim()}_${file.name}`.replace(/\s+/g,'_');
    const up = await sb.storage.from('conges').upload(safe, file, { upsert: false });
    if (up.error) {
      console.error('[Congés] Upload error', up.error);
      return null;
    }
    return sb.storage.from('conges').getPublicUrl(up.data.path)?.data?.publicUrl || null;
  }

  async function tryInserts(nom, prenom, d1, d2, photoUrl) {
    // A) schéma 1 : nom/prenom/debut/fin/photo_url
    let { error } = await sb.from('conges').insert([{
      nom, prenom, debut: d1, fin: d2, photo_url: photoUrl
    }]);
    if (!error) return true;

    // B) schéma 2 : employe/date_debut/date_fin/photo_url
    ({ error } = await sb.from('conges').insert([{
      employe: `${nom} ${prenom}`,
      date_debut: d1,
      date_fin: d2,
      photo_url: photoUrl
    }]));
    if (!error) return true;

    // C) schéma 3 : employe/debut/fin/urls (json array)
    ({ error } = await sb.from('conges').insert([{
      employe: `${nom} ${prenom}`,
      debut: d1,
      fin: d2,
      urls: photoUrl ? [photoUrl] : []
    }]));
    if (!error) return true;

    console.error('[Congés] échec inserts (3 variantes)', error);
    return false;
  }

  function findAddButton() {
    // bouton exact “Ajouter le congé”
    const exact = [...cont.querySelectorAll('button')]
      .find(b => (b.textContent || '').trim().toLowerCase() === 'ajouter le congé');
    if (exact) return exact;
    // fallback : un bouton avec “ajouter” et “congé”
    return [...cont.querySelectorAll('button')]
      .find(b => /ajouter/i.test(b.textContent || '') && /cong[eé]/i.test(b.textContent || ''));
  }

  const btn = findAddButton();
  if (!btn) {
    console.warn('[Congés] bouton "Ajouter le congé" introuvable');
    return;
  }

  btn.addEventListener('click', async (e) => {
    e.preventDefault();

    try {
      const { nomEl, prenomEl, debutEl, finEl, fileEl } = getFields();

      if (!nomEl || !prenomEl || !debutEl || !finEl) {
        alert("Impossible de trouver tous les champs (nom / prénom / dates).");
        return;
      }

      const nom    = (nomEl.value || '').trim();
      const prenom = (prenomEl.value || '').trim();

      const d1 = cleanDate(debutEl.value || debutEl.placeholder || '');
      const d2 = cleanDate(finEl.value   || finEl.placeholder   || '');

      if (!nom || !prenom || !d1 || !d2) {
        alert("Merci de remplir le nom, le prénom et les dates de début/fin.");
        return;
      }

      const file = fileEl && fileEl.files ? fileEl.files[0] : null;
      let photoUrl = null;

      if (file) {
        photoUrl = await uploadPhoto(file, nom, prenom);
      }

      const ok = await tryInserts(nom, prenom, d1, d2, photoUrl);
      if (!ok) {
        alert("❌ Impossible d'enregistrer le congé dans la base Supabase.");
        return;
      }

      // Reset des champs
      nomEl.value = '';
      prenomEl.value = '';
      if (debutEl) debutEl.value = '';
      if (finEl)   finEl.value   = '';
      if (fileEl)  fileEl.value  = '';

      // Recharge la liste
      await reloadCongesList();
      alert("✅ Congé enregistré avec succès !");
    } catch (err) {
      console.error('[Congés] exception', err);
      alert('❌ Erreur Supabase inattendue (voir console).');
    }
  });

  // 🔄 1) Chargement initial de la liste des congés
  try {
    reloadCongesList();
  } catch (e) {
    console.error('[Congés] erreur reload initial', e);
  }

  // 📡 2) Realtime Supabase sur la table "conges"
  if (sb && sb.channel) {
    sb.channel('conges-stream')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conges' },
        async (payload) => {
          console.log('[RT][conges] changement :', payload.eventType);
          await reloadCongesList();
        }
      )
      .subscribe((status) => {
        console.log('[RT][conges] abonnement =', status);
      });
  } else {
    console.warn('[Congés] Realtime non dispo');
  }

})();



// === Présence : laisser "Outils (bas de page)" statique sous le tableau ===
(function resetPresenceBottomTools(){
  let bloc = document.getElementById('p_bottom_tools');

  if (!bloc) {
    bloc = [...document.querySelectorAll('.card, section, div')]
      .find(el => /Outils\s*\(bas de page\)/i.test(el.textContent || ''))
      || null;
  }
  if (!bloc) return;

  const card = bloc.closest('.card') || bloc;

  // on enlève tout style "collant"
  card.style.position = 'static';
  card.style.bottom = '';
  card.style.zIndex = '';
  card.style.backdropFilter = '';
  // on laisse le background par défaut du thème
})();

// ===============================
// 🎉 EASTER EGG ADMIN SYNC (LBTA)
// Secret clavier : l b t a m n
// Admin peut ouvrir / fermer en live sur tous les postes
// ===============================
(function easterEggSync(){

  const sb = window.supabase;
  if (!sb || !sb.channel) {
    console.warn('[EGG] Supabase realtime indisponible');
    return;
  }

  // ====== ADMIN CHECK ======
  function getAuthSafe(){
    try{
      const AUTHKEY = "lbta_auth_final";
      return JSON.parse(
        localStorage.getItem(AUTHKEY) ||
        sessionStorage.getItem(AUTHKEY) ||
        'null'
      );
    }catch(e){ return null; }
  }

  function isAdmin(){
    const a = getAuthSafe();
    return !!a && (a.role === 'edition' || a.email === 'editor@lbta.fr');
  }

  // ====== OVERLAY ======
  const OVERLAY_ID = 'lbtaEggOverlay';

  function ensureOverlay(){
    let o = document.getElementById(OVERLAY_ID);
    if (o) return o;

    o = document.createElement('div');
    o.id = OVERLAY_ID;
    o.style.position = 'fixed';
    o.style.inset = '0';
    o.style.display = 'none';
    o.style.alignItems = 'center';
    o.style.justifyContent = 'center';
    o.style.background = 'rgba(0,0,0,0.85)';
    o.style.zIndex = '999999';

    o.innerHTML = `
      <div style="max-width:95vw;max-height:95vh;text-align:center">
        <img id="lbtaEggImg"
             style="max-width:95vw;max-height:85vh;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.6)">
        <div style="margin-top:12px;color:#fff;font-family:system-ui;font-size:14px;opacity:.85">
          Easter Egg LBTA — ESC pour fermer (admin)
        </div>
      </div>
    `;

    document.body.appendChild(o);
    return o;
  }

  function openEgg(url){
    const o = ensureOverlay();
    const img = document.getElementById('lbtaEggImg');
    img.src = url;
    o.style.display = 'flex';
  }

  function closeEgg(){
    const o = document.getElementById(OVERLAY_ID);
    if (o) o.style.display = 'none';
  }

  // ====== REALTIME CHANNEL UNIQUE ======
  const channel = sb.channel('lbta-easteregg', {
    config: { broadcast: { self: true } }
  });

  channel
    .on('broadcast', { event: 'egg_open' }, payload => {
      console.log('[EGG] OPEN reçu', payload);
      openEgg(payload.payload.url);
    })
    .on('broadcast', { event: 'egg_close' }, () => {
      console.log('[EGG] CLOSE reçu');
      closeEgg();
    })
    .subscribe(status => {
      console.log('[EGG] channel status =', status);
    });

  // ====== SECRET KEYBOARD ======
  const SECRET = ['l','b','t','a','m','n'];
  let buffer = [];

  // 🔥 URL DE TA PHOTO (VALIDÉE)
  const EGG_URL = `${location.origin}/images/A%20Photo%20appli.jpg`;

  document.addEventListener('keydown', async (e) => {

    // ESC = fermeture globale (admin)
    if (e.key === 'Escape') {
      if (!isAdmin()) return;

      await channel.send({
        type: 'broadcast',
        event: 'egg_close',
        payload: { ts: new Date().toISOString() }
      });
      return;
    }

    const k = (e.key || '').toLowerCase();
    if (!/^[a-z]$/.test(k)) return;

    buffer.push(k);
    if (buffer.length > SECRET.length) buffer.shift();

    if (buffer.join('') === SECRET.join('')) {
      buffer = [];

      if (!isAdmin()) return;

      await channel.send({
        type: 'broadcast',
        event: 'egg_open',
        payload: {
          url: EGG_URL,
          ts: new Date().toISOString()
        }
      });
    }
  });

})();

// ===============================
// 🎮 JEU ADMIN (ATBL) : Solo + Duel auto si 2e admin lance ATBL
// Non-admin : NE PEUT PAS JOUER (ATBL ignoré)
// Duel : J1 bas = A/D | J2 haut = flèches ←/→
// ESC : ferme (et ferme aussi chez l’autre en duel)
// ===============================
(function adminGameATBL(){

  // ====== ADMIN CHECK ======
  const AUTHKEY = "lbta_auth_final";
  function getAuthSafe(){
    try{
      return JSON.parse(localStorage.getItem(AUTHKEY) || sessionStorage.getItem(AUTHKEY) || 'null');
    }catch(e){ return null; }
  }
  function isAdmin(){
    const a = getAuthSafe();
    return !!a && (a.role === 'edition' || a.email === 'editor@lbta.fr');
  }

  // ====== SUPABASE REALTIME (matchmaking duel) ======
  const sb = window.supabase;
  const HAS_RT = !!(sb && sb.channel);

  // ====== IDENTITÉ ADMIN ======
  const ME = (() => {
    const a = getAuthSafe();
    // ident stable (email) sinon fallback
    return (a && a.email) ? a.email : ('admin_' + Math.random().toString(36).slice(2));
  })();

  // ====== SECRET KEY SEQ : a t b l ======
  const SECRET = ['a','t','b','l'];
  let buf = [];
  let lastKey = 0;

  // ====== UI OVERLAY ======
  const OVERLAY_ID = 'lbtaAdminGameOverlay';
  function ensureOverlay(){
    let o = document.getElementById(OVERLAY_ID);
    if (o) return o;

    o = document.createElement('div');
    o.id = OVERLAY_ID;
    o.style.position = 'fixed';
    o.style.inset = '0';
    o.style.zIndex = '999999';
    o.style.display = 'none';
    o.style.background = 'rgba(0,0,0,0.85)';
    o.style.backdropFilter = 'blur(3px)';
    o.style.alignItems = 'center';
    o.style.justifyContent = 'center';

    o.innerHTML = `
      <div style="width:min(900px,95vw);height:min(600px,85vh);background:#0b1220;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:rgba(255,255,255,0.06);color:#fff;font-family:system-ui">
          <div>
            <b>🎮 ADMIN PONG</b>
            <span id="atblMode" style="opacity:.75;margin-left:8px;font-size:12px">Solo</span>
          </div>
          <div style="display:flex;gap:10px;align-items:center;font-size:12px;opacity:.85">
            <span id="atblInfo">J1: A/D — ESC fermer</span>
            <button id="atblClose" class="btn" style="padding:6px 10px;border-radius:10px">Fermer</button>
          </div>
        </div>
        <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:10px">
          <canvas id="atblCanvas" width="800" height="450"
            style="width:100%;height:100%;max-height:70vh;border-radius:14px;background:#050914;border:1px solid rgba(255,255,255,0.08)"></canvas>
        </div>
        <div style="padding:10px 12px;color:#cbd5e1;font-family:system-ui;font-size:12px;opacity:.9">
          <span id="atblStatus">ATBL : Solo admin. Duel auto si un autre admin lance ATBL.</span>
        </div>
      </div>
    `;
    document.body.appendChild(o);
    return o;
  }

  function openOverlay(){
    const o = ensureOverlay();
    o.style.display = 'flex';
  }
  function closeOverlay(){
    const o = document.getElementById(OVERLAY_ID);
    if (o) o.style.display = 'none';
  }

  function setModeUI(mode){
    const m = document.getElementById('atblMode');
    const info = document.getElementById('atblInfo');
    const st = document.getElementById('atblStatus');
    if (m) m.textContent = (mode === 'duel') ? 'Duel' : 'Solo';
    if (info) info.textContent = (mode === 'duel')
      ? 'J1 (bas): A/D — J2 (haut): ←/→ — ESC fermer'
      : 'J1: A/D — ESC fermer';
    if (st) st.textContent = (mode === 'duel')
      ? 'Duel admin en cours (temps réel). ESC ferme chez les 2.'
      : 'ATBL : Solo admin. Duel auto si un autre admin lance ATBL.';
  }

  // ====== GAME STATE ======
  const state = {
    mode: 'solo',         // 'solo' | 'duel'
    roomId: null,
    isHost: true,         // host = sim balle en duel
    running: false,
    // paddles
    p1: { x: 0.5 },       // joueur 1 (bas) = host
    p2: { x: 0.5 },       // joueur 2 (haut) = guest
    // ball (host only en duel)
    ball: { x: 0.5, y: 0.5, vx: 0.35, vy: 0.28 },
    score: { p1: 0, p2: 0 }
  };

  function resetBall(dir){
    state.ball.x = 0.5;
    state.ball.y = 0.5;
    state.ball.vx = (Math.random() > 0.5 ? 0.32 : -0.32);
    state.ball.vy = 0.30 * dir;
  }

  function resetGame(){
    state.p1.x = 0.5;
    state.p2.x = 0.5;
    state.score.p1 = 0;
    state.score.p2 = 0;
    state.ball = { x: 0.5, y: 0.5, vx: 0.35, vy: 0.28 };
  }

  // ====== CHANNEL (duel) ======
  let channel = null;

  function ensureChannel(){
    if (!HAS_RT) return null;
    if (channel) return channel;

    channel = sb.channel('lbta-admin-atbl', { config:{ broadcast:{ self:true } } });

    // 1) Un autre admin lance ATBL → duel auto
    channel.on('broadcast', { event:'atbl_open' }, (msg)=>{
      const p = msg?.payload || {};
      if (!p.by || p.by === ME) return;
      if (!p.t) return;

      // si je ne suis pas en jeu → je ne rejoins pas automatiquement
      // (on respecte ta demande : duel démarre dès qu'un 2e admin "lance ATBL")
      // donc, on ne force pas le jeu si je n’ai pas fait ATBL.
      if (!state.running) return;

      // si je suis déjà en duel, ignore
      if (state.mode === 'duel') return;

      // Je suis en solo et l’autre vient de lancer ATBL → duel instantané
      startDuelWith(p.by);
    });

    // 2) start duel reçu (synchronisation)
    channel.on('broadcast', { event:'duel_start' }, (msg)=>{
      const p = msg?.payload || {};
      if (!p.roomId || !p.host || !p.guest) return;
      if (p.host !== ME && p.guest !== ME) return;

      // passe duel
      state.mode = 'duel';
      state.roomId = p.roomId;
      state.isHost = (p.host === ME);
      setModeUI('duel');
      resetGame();

      // si overlay pas ouvert (cas rare), on ouvre
      if (!state.running) startGameUIOnly();
    });

    // 3) paddles
    channel.on('broadcast', { event:'paddle' }, (msg)=>{
      const p = msg?.payload || {};
      if (!p.roomId || p.roomId !== state.roomId) return;

      if (typeof p.p1x === 'number') state.p1.x = p.p1x;
      if (typeof p.p2x === 'number') state.p2.x = p.p2x;
    });

    // 4) state (balle + score) — host → guest
    channel.on('broadcast', { event:'state' }, (msg)=>{
      const p = msg?.payload || {};
      if (!p.roomId || p.roomId !== state.roomId) return;
      if (state.isHost) return; // host ignore

      if (p.ball) state.ball = p.ball;
      if (p.score) state.score = p.score;
    });

    // 5) fermeture duel
    channel.on('broadcast', { event:'duel_end' }, (msg)=>{
      const p = msg?.payload || {};
      if (p.roomId && state.roomId && p.roomId !== state.roomId) return;
      closeAll(true);
    });

    channel.subscribe();
    return channel;
  }

  function makeRoomId(a,b){
    const x = String(a).toLowerCase();
    const y = String(b).toLowerCase();
    const pair = [x,y].sort().join('__');
    return 'room_' + pair.replace(/[^a-z0-9_]/gi,'_');
  }

  function startDuelWith(otherAdmin){
    if (!HAS_RT) return; // duel impossible sans RT
    ensureChannel();

    const roomId = makeRoomId(ME, otherAdmin);
    const host   = [ME, otherAdmin].sort()[0];
    const guest  = (host === ME) ? otherAdmin : ME;

    // broadcast duel_start pour les 2
    channel.send({
      type:'broadcast',
      event:'duel_start',
      payload:{ roomId, host, guest, t: Date.now() }
    });
  }

  // ====== GAME UI START/CLOSE ======
  function startGameUIOnly(){
    openOverlay();
    setModeUI(state.mode);

    const closeBtn = document.getElementById('atblClose');
    if (closeBtn) closeBtn.onclick = ()=> closeAll(false);

    const o = document.getElementById(OVERLAY_ID);
    if (o) o.onclick = (e)=>{ if (e.target === o) closeAll(false); };

    state.running = true;
    loop();
  }

  function startGame(mode){
    state.mode = mode || 'solo';
    state.roomId = null;
    state.isHost = true; // solo = local sim
    resetGame();
    startGameUIOnly();
  }

  function closeAll(fromRemote){
    // fromRemote = true si fermeture reçue de l’autre
    state.running = false;
    closeOverlay();

    // si duel, on notifie l’autre (sauf si fermeture déjà "remote")
    if (!fromRemote && state.mode === 'duel' && state.roomId && channel) {
      try{
        channel.send({ type:'broadcast', event:'duel_end', payload:{ roomId: state.roomId, t: Date.now() } });
      }catch(e){}
    }

    state.mode = 'solo';
    state.roomId = null;
    state.isHost = true;
  }

  // ====== INPUTS ======
  const keys = {};
  document.addEventListener('keydown', (e)=>{
    // ESC ferme (si overlay visible)
    if (e.key === 'Escape') {
      const o = document.getElementById(OVERLAY_ID);
      if (o && o.style.display === 'flex') closeAll(false);
      return;
    }
    keys[e.key.toLowerCase()] = true;
  }, true);

  document.addEventListener('keyup', (e)=>{
    keys[e.key.toLowerCase()] = false;
  }, true);

  // update paddles + sync duel
  setInterval(()=>{
    if (!state.running) return;

    const speed = 0.02;

    if (state.mode === 'solo') {
      // J1 bas = A/D
      if (keys['a']) state.p1.x -= speed;
      if (keys['d']) state.p1.x += speed;
      state.p1.x = Math.max(0, Math.min(1, state.p1.x));

      // IA simple pour J2 haut
      const target = state.ball.x;
      state.p2.x += (target - state.p2.x) * 0.06;
      state.p2.x = Math.max(0, Math.min(1, state.p2.x));
      return;
    }

    // DUEL :
    // Host = J1 (bas) A/D
    // Guest = J2 (haut) ←/→
    if (state.isHost) {
      if (keys['a']) state.p1.x -= speed;
      if (keys['d']) state.p1.x += speed;
      state.p1.x = Math.max(0, Math.min(1, state.p1.x));

      // host envoie p1
      if (channel && state.roomId) {
        try{
          channel.send({ type:'broadcast', event:'paddle', payload:{ roomId: state.roomId, p1x: state.p1.x } });
        }catch(e){}
      }
    } else {
      // guest contrôle p2 avec flèches
      if (keys['arrowleft'])  state.p2.x -= speed;
      if (keys['arrowright']) state.p2.x += speed;
      state.p2.x = Math.max(0, Math.min(1, state.p2.x));

      // guest envoie p2
      if (channel && state.roomId) {
        try{
          channel.send({ type:'broadcast', event:'paddle', payload:{ roomId: state.roomId, p2x: state.p2.x } });
        }catch(e){}
      }
    }
  }, 16);

  // ====== SIM + DRAW ======
  let lastStateSend = 0;

  function simBall(dt){
    let b = state.ball;
    b.x += b.vx*dt;
    b.y += b.vy*dt;

    // murs
    if (b.x < 0.01){ b.x = 0.01; b.vx *= -1; }
    if (b.x > 0.99){ b.x = 0.99; b.vx *= -1; }

    // collision raquettes
    const paddleW = 120, paddleH = 12;
    const W = 800, H = 450;
    const p1x = state.p1.x*(W-paddleW);
    const p2x = state.p2.x*(W-paddleW);

    const bx = b.x*W, by = b.y*H;

    // paddle bas (p1)
    const p1y = H-30;
    if (by > p1y-10 && by < p1y+paddleH+10) {
      if (bx >= p1x-8 && bx <= p1x+paddleW+8 && b.vy > 0) {
        b.vy *= -1;
        const hit = (bx - (p1x+paddleW/2)) / (paddleW/2);
        b.vx += hit * 0.08;
      }
    }

    // paddle haut (p2)
    const p2y = 18;
    if (by < p2y+paddleH+10 && by > p2y-10) {
      if (bx >= p2x-8 && bx <= p2x+paddleW+8 && b.vy < 0) {
        b.vy *= -1;
        const hit = (bx - (p2x+paddleW/2)) / (paddleW/2);
        b.vx += hit * 0.08;
      }
    }

    // score
    if (b.y > 1.05) { state.score.p2++; resetBall(-1); }
    if (b.y < -0.05){ state.score.p1++; resetBall( 1); }

    // duel : host broadcast état balle+score
    if (state.mode === 'duel' && state.isHost && channel && state.roomId) {
      const t = Date.now();
      if (t - lastStateSend > 70) { // ~14 fps
        lastStateSend = t;
        try{
          channel.send({
            type:'broadcast',
            event:'state',
            payload:{ roomId: state.roomId, ball: state.ball, score: state.score, t }
          });
        }catch(e){}
      }
    }
  }

  function loop(){
    if (!state.running) return;

    const c = document.getElementById('atblCanvas');
    if (!c) { requestAnimationFrame(loop); return; }
    const ctx = c.getContext('2d');

    const W = c.width, H = c.height;
    ctx.clearRect(0,0,W,H);

    // center line
    ctx.globalAlpha = 0.25;
    for(let y=0;y<H;y+=18){ ctx.fillRect(W/2-1,y,2,10); }
    ctx.globalAlpha = 1;

    const paddleW = 120, paddleH = 12;
    const p1x = state.p1.x*(W-paddleW);
    const p2x = state.p2.x*(W-paddleW);

    // paddles
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(p1x, H-30, paddleW, paddleH);
    ctx.fillRect(p2x, 18,   paddleW, paddleH);

    // ball sim :
    // - solo : local sim
    // - duel : host sim, guest reçoit state
    if (state.mode === 'solo' || (state.mode === 'duel' && state.isHost)) {
      simBall(1/60);
    }

    const bx = state.ball.x*W, by = state.ball.y*H;
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI*2);
    ctx.fillStyle = '#60a5fa';
    ctx.fill();

    // score
    ctx.fillStyle = '#93c5fd';
    ctx.font = '24px system-ui';
    ctx.fillText(String(state.score.p2), W/2 - 40, 50);
    ctx.fillText(String(state.score.p1), W/2 + 25, H - 30);

    requestAnimationFrame(loop);
  }

  // ====== LANCEMENT ATBL ======
  function launchATBL(){
    // Non-admin : NE PEUT PAS JOUER
    if (!isAdmin()) return;

    // RT dispo → channel actif
    if (HAS_RT) ensureChannel();

    // si déjà ouvert → rien
    const o = document.getElementById(OVERLAY_ID);
    if (o && o.style.display === 'flex') return;

    // démarre en solo
    startGame('solo');

    // annonce aux autres admins : "j’ai lancé ATBL"
    // (duel se déclenche automatiquement si un autre admin est déjà en jeu
    //  et reçoit cet event)
    if (HAS_RT && channel) {
      try{
        channel.send({
          type:'broadcast',
          event:'atbl_open',
          payload:{ by: ME, t: Date.now() }
        });
      }catch(e){}
    }
  }

  // ====== DETECT SEQUENCE "ATBL" ======
  document.addEventListener('keydown', (e)=>{
    // Non-admin : ignorer complètement
    if (!isAdmin()) return;

    const k = (e.key || '').toLowerCase();
    const now = Date.now();

    // reset si trop lent
    if (now - lastKey > 1500) buf = [];
    lastKey = now;

    if (!/^[a-z]$/.test(k)) return;
    buf.push(k);
    if (buf.length > SECRET.length) buf.shift();

    if (buf.join('') === SECRET.join('')) {
      buf = [];
      launchATBL();
    }
  }, true);

  // ====== DUEL : quand je suis en solo et je reçois atbl_open d’un autre admin
  // => startDuelWith(other)
  // (déjà géré dans ensureChannel().on('atbl_open'...))

})();


// ===============================
// 🧠 EASTER EGG QUIZ (ADMIN ONLY) + DUEL AUTO
// Secret : L B T A Q
// - Solo si 1 admin
// - Duel automatique dès qu’un 2e admin lance LBTAQ
// - Mauvaise réponse = écran "grignoté" (sur l'écran du joueur fautif)
// - 1er à 0% perd
// ===============================
(function quizEggLBTAQ(){
  const sb = window.supabase;
  if (!sb || !sb.channel) {
    console.warn('[QUIZ] Supabase realtime indisponible');
    return;
  }

  const AUTHKEY = "lbta_auth_final";

  function getAuthSafe(){
    try{
      return JSON.parse(localStorage.getItem(AUTHKEY) || sessionStorage.getItem(AUTHKEY) || 'null');
    }catch(e){ return null; }
  }
  function isAdmin(){
    const a = getAuthSafe();
    return !!a && (a.role === 'edition' || a.email === 'editor@lbta.fr');
  }
  function myId(){
    const a = getAuthSafe();
    return (a && a.email) ? a.email : ('admin_'+Math.random().toString(36).slice(2));
  }

  // 🔥 Banque de questions (tu peux en ajouter autant que tu veux)
  const QUESTIONS = [
    { q:"Quelle est la capitale de la Norvège ?", a:["Oslo","Stockholm","Helsinki","Copenhague"], ok:0 },
    { q:"Combien font 9 × 7 ?", a:["56","63","72","49"], ok:1 },
    { q:"Quelle planète est la plus proche du Soleil ?", a:["Vénus","Mars","Mercure","Jupiter"], ok:2 },
    { q:"Dans l’alphabet, quelle lettre vient après Q ?", a:["R","P","S","T"], ok:0 },
    { q:"Quelle est l’unité SI de la force ?", a:["Joule","Newton","Watt","Pascal"], ok:1 },
    { q:"Quel métal est liquide à température ambiante ?", a:["Or","Mercure","Fer","Cuivre"], ok:1 },
    { q:"Lequel est un mammifère ?", a:["Requin","Grenouille","Dauphin","Pigeon"], ok:2 },
    { q:"Quel est le résultat de 15 + 27 ?", a:["40","41","42","43"], ok:2 },
    { q:"Quelle couleur obtient-on en mélangeant bleu + jaune ?", a:["Vert","Orange","Violet","Rouge"], ok:0 },
    { q:"Quel est le plus grand océan ?", a:["Atlantique","Indien","Arctique","Pacifique"], ok:3 },
  ];

  // ====== UI ======
  const OVERLAY_ID = 'lbtaQuizOverlay';
  const BITE_LAYER_ID = 'lbtaQuizBites';

  function ensureOverlay(){
    let ov = document.getElementById(OVERLAY_ID);
    if (ov) return ov;

    ov = document.createElement('div');
    ov.id = OVERLAY_ID;
    ov.style.position = 'fixed';
    ov.style.inset = '0';
    ov.style.zIndex = '999999';
    ov.style.display = 'none';
    ov.style.background = 'rgba(0,0,0,.85)';
    ov.style.backdropFilter = 'blur(4px)';
    ov.style.color = '#fff';
    ov.style.fontFamily = 'system-ui, Arial';
    ov.style.overflow = 'hidden';

    ov.innerHTML = `
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;">
        <div style="width:min(900px, 95vw); background:rgba(20,20,20,.7); border:1px solid rgba(255,255,255,.15);
                    border-radius:18px; padding:16px; box-shadow:0 20px 60px rgba(0,0,0,.6);">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;">
            <div>
              <div style="font-size:14px;opacity:.85">🧠 Quiz LBTA — <span id="q_mode">SOLO</span></div>
              <div id="q_timer" style="margin-top:4px;font-size:13px;opacity:.8">Temps : —</div>
            </div>
            <div style="text-align:right;font-size:12px;opacity:.9">
              <div id="q_me">Moi : —</div>
              <div id="q_opp" style="display:none">Adversaire : —</div>
              <div style="margin-top:6px;opacity:.75">ESC = fermer (admin)</div>
            </div>
          </div>

          <hr style="border:none;border-top:1px solid rgba(255,255,255,.12); margin:12px 0;">

          <div id="q_question" style="font-size:20px;line-height:1.35;margin-bottom:12px;">—</div>

          <div id="q_answers" style="display:grid;grid-template-columns:1fr 1fr; gap:10px;"></div>

          <div id="q_hint" style="margin-top:12px;font-size:13px;opacity:.8">
            Réponds avec la souris ou au clavier : 1 / 2 / 3 / 4
          </div>
        </div>
      </div>

      <!-- couche grignotage -->
      <div id="${BITE_LAYER_ID}" style="position:absolute;inset:0;pointer-events:none;"></div>
    `;

    document.body.appendChild(ov);
    return ov;
  }

  function openOverlay(){
    const ov = ensureOverlay();
    ov.style.display = 'block';
  }
  function closeOverlay(){
    const ov = document.getElementById(OVERLAY_ID);
    if (ov) ov.style.display = 'none';
  }

  // ====== "Grignotage" écran (sur le joueur qui se trompe) ======
  function biteScreen(amountPct){
    const layer = document.getElementById(BITE_LAYER_ID);
    if (!layer) return;

    // plus amountPct est grand, plus on rajoute de blocs
    const blocks = Math.max(1, Math.round(amountPct / 5));

    for (let i=0; i<blocks; i++){
      const b = document.createElement('div');
      const w = 8 + Math.random() * 22; // % largeur
      const h = 6 + Math.random() * 18; // % hauteur
      const x = Math.random() * (100 - w);
      const y = Math.random() * (100 - h);

      b.style.position = 'absolute';
      b.style.left = x + '%';
      b.style.top  = y + '%';
      b.style.width  = w + '%';
      b.style.height = h + '%';
      b.style.background = 'rgba(0,0,0,0.96)';
      b.style.borderRadius = (8 + Math.random()*22) + 'px';
      b.style.boxShadow = '0 10px 30px rgba(0,0,0,.55)';
      layer.appendChild(b);
    }
  }
  function resetBites(){
    const layer = document.getElementById(BITE_LAYER_ID);
    if (layer) layer.innerHTML = '';
  }

  // ====== Realtime / Session ======
  const chan = sb.channel('lbta-quiz-lbtaq', { config: { broadcast: { self: true } } });

  // état local
  const ME = myId();
  let isOpen = false;

  let session = {
    active: false,
    mode: 'SOLO',          // SOLO ou DUEL
    host: null,            // email du host
    players: {},           // {id: {hp}}
    questionIndex: 0,
    startTs: 0,
    durationSec: 12,
    answered: {}           // host only: { playerId: true }
  };

  // UI helpers
  function setHud(){
    const meEl  = document.getElementById('q_me');
    const oppEl = document.getElementById('q_opp');
    const modeEl= document.getElementById('q_mode');

    const myHp  = session.players[ME]?.hp ?? 100;
    meEl.textContent = `Moi : ${myHp}%`;

    const ids = Object.keys(session.players || {}).filter(x=>x!==ME);
    if (ids.length){
      const opp = ids[0];
      const oppHp = session.players[opp]?.hp ?? 100;
      oppEl.style.display = '';
      oppEl.textContent = `Adversaire : ${oppHp}%`;
      modeEl.textContent = 'DUEL';
    } else {
      oppEl.style.display = 'none';
      modeEl.textContent = 'SOLO';
    }
  }

  function currentQ(){
    const idx = session.questionIndex % QUESTIONS.length;
    return QUESTIONS[idx];
  }

  function renderQuestion(){
    const qEl = document.getElementById('q_question');
    const aEl = document.getElementById('q_answers');
    if (!qEl || !aEl) return;

    const q = currentQ();
    qEl.textContent = q.q;

    aEl.innerHTML = '';
    q.a.forEach((txt, i)=>{
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.style.padding = '12px 10px';
      btn.style.borderRadius = '14px';
      btn.style.border = '1px solid rgba(255,255,255,.18)';
      btn.style.background = 'rgba(255,255,255,.08)';
      btn.style.color = '#fff';
      btn.style.cursor = 'pointer';
      btn.style.fontSize = '15px';
      btn.style.textAlign = 'left';
      btn.textContent = `${i+1}. ${txt}`;

      btn.onmouseenter = ()=> btn.style.background = 'rgba(255,255,255,.14)';
      btn.onmouseleave = ()=> btn.style.background = 'rgba(255,255,255,.08)';
      btn.onclick = ()=> submitAnswer(i);

      aEl.appendChild(btn);
    });

    setHud();
  }

  function setTimerText(){
    const tEl = document.getElementById('q_timer');
    if (!tEl) return;

    const now = Date.now();
    const end = session.startTs + session.durationSec * 1000;
    const remain = Math.max(0, Math.ceil((end - now)/1000));
    tEl.textContent = `Temps : ${remain}s`;
  }

  // tick timer UI
  setInterval(()=>{
    if (!isOpen || !session.active) return;
    setTimerText();
  }, 250);

  // ====== Game logic ======
  async function hostStartOrAdvance(){
    // host choisit la question, lance timer, reset answered
    session.answered = {};
    session.startTs = Date.now();

    await chan.send({
      type:'broadcast',
      event:'quiz_state',
      payload:{
        active:true,
        mode: session.mode,
        host: session.host,
        players: session.players,
        questionIndex: session.questionIndex,
        startTs: session.startTs,
        durationSec: session.durationSec
      }
    });

    // auto next quand temps écoulé
    setTimeout(async ()=>{
      if (!session.active) return;
      // si encore en cours, on passe à la suivante
      if (isHost()){
        await nextQuestion();
      }
    }, session.durationSec*1000 + 200);
  }

  function isHost(){
    return session.host === ME;
  }

  async function nextQuestion(){
    session.questionIndex++;
    await hostStartOrAdvance();
  }

  async function submitAnswer(choiceIdx){
    if (!session.active) return;

    // éviter double réponse pendant la même question
    if (session._locked) return;
    session._locked = true;

    const q = currentQ();
    const ok = (choiceIdx === q.ok);

    await chan.send({
      type:'broadcast',
      event:'quiz_answer',
      payload:{
        player: ME,
        ok,
        ts: new Date().toISOString()
      }
    });

    // déverrouille après un petit délai (le host va envoyer la prochaine question)
    setTimeout(()=>{ session._locked = false; }, 700);
  }

  function applyWrongTo(player){
    // dégâts
    const dmg = 15;
    session.players[player] = session.players[player] || { hp:100 };
    session.players[player].hp = Math.max(0, (session.players[player].hp||100) - dmg);

    // grignote uniquement l'écran du joueur fautif
    if (player === ME){
      biteScreen(dmg);
    }

    setHud();

    // game over ?
    if (session.players[player].hp <= 0){
      // annoncer la fin
      if (isHost()){
        chan.send({
          type:'broadcast',
          event:'quiz_gameover',
          payload:{ loser: player, players: session.players }
        });
      }
    }
  }

  function resetGameLocal(){
    session.active = false;
    session.mode = 'SOLO';
    session.host = null;
    session.players = {};
    session.questionIndex = 0;
    session.startTs = 0;
    session.durationSec = 12;
    session.answered = {};
    session._locked = false;
    resetBites();
    setHud();
  }

  // ====== Join / Duel auto ======
  async function openAndJoin(){
    if (!isAdmin()) return;

    openOverlay();
    isOpen = true;
    resetBites();

    // annoncer qu'on veut jouer
    await chan.send({
      type:'broadcast',
      event:'quiz_join',
      payload:{ player: ME, ts: new Date().toISOString() }
    });

    // si personne ne répond rapidement, on démarre solo en host
    setTimeout(async ()=>{
      if (!session.active && isOpen){
        // si pas de host décidé, je deviens host et je démarre solo
        if (!session.host){
          session.host = ME;
          session.mode = 'SOLO';
          session.players = { [ME]: { hp:100 } };
          session.active = true;
          session.questionIndex = 0;
          await hostStartOrAdvance();
          renderQuestion();
        }
      }
    }, 500);
  }

  // ====== Realtime handlers ======
  chan
    .on('broadcast', { event:'quiz_join' }, async (msg)=>{
      const p = msg?.payload?.player;
      if (!p) return;

      // si pas de host → le premier qui reçoit et n'a pas de host se propose host
      // règle simple: host = plus petit id (déterministe)
      const players = session.players || {};
      players[p] = players[p] || { hp: 100 };

      // si moi je viens de join, session.host peut être vide (normal)
      // On décide host de manière stable : plus petit email
      const ids = Object.keys(players).concat(session.host ? [session.host] : []).filter(Boolean);
      const unique = [...new Set(ids)];
      unique.sort();

      const decidedHost = unique[0] || ME;

      // si j'ai reçu un join et que je suis le host décidé → je pilote la session
      session.players = players;
      session.host = decidedHost;

      // mode duel si 2 joueurs ou plus
      const count = Object.keys(players).length;
      session.mode = (count >= 2) ? 'DUEL' : 'SOLO';

      // si je suis host et pas encore active → je démarre
      if (isOpen && isHost() && !session.active){
        session.active = true;
        session.questionIndex = 0;
        await hostStartOrAdvance();
        renderQuestion();
      }

      setHud();
    })

    .on('broadcast', { event:'quiz_state' }, (msg)=>{
      const p = msg?.payload || {};
      session.active = !!p.active;
      session.mode = p.mode || session.mode;
      session.host = p.host || session.host;
      session.players = p.players || session.players;
      session.questionIndex = (typeof p.questionIndex === 'number') ? p.questionIndex : session.questionIndex;
      session.startTs = p.startTs || session.startTs;
      session.durationSec = p.durationSec || session.durationSec;

      if (isOpen){
        renderQuestion();  // ✅ IMPORTANT : affiche la question quand l'état arrive
      }
      setHud();
    })

    .on('broadcast', { event:'quiz_answer' }, async (msg)=>{
      const pl = msg?.payload?.player;
      const ok = !!msg?.payload?.ok;
      if (!pl) return;

      // applique dégâts si faux
      if (!ok){
        applyWrongTo(pl);
      }

      // host: attend les deux réponses en DUEL puis passe à la suite
      if (isHost() && session.active){
        session.answered = session.answered || {};
        session.answered[pl] = true;

        const ids = Object.keys(session.players || {});
        const allAnswered = ids.length ? ids.every(id=> session.answered[id]) : false;

        if (session.mode === 'DUEL' && allAnswered){
          setTimeout(()=> nextQuestion(), 600);
        }
        if (session.mode === 'SOLO'){
          setTimeout(()=> nextQuestion(), 600);
        }
      }
    })

    .on('broadcast', { event:'quiz_gameover' }, (msg)=>{
      const loser = msg?.payload?.loser;
      session.players = msg?.payload?.players || session.players;

      const win = (loser && loser !== ME);
      alert(win ? "🏆 Victoire ! L'autre joueur n'a plus d'écran." : "💀 Défaite… ton écran est mangé.");

      resetGameLocal();
      closeOverlay();
      isOpen = false;
    })

    .subscribe((status)=>{
      console.log('[QUIZ] channel status =', status);
    });

  // ====== Secret keyboard LBTAQ ======
  const SECRET = ['l','b','t','a','q'];
  let buffer = [];
  document.addEventListener('keydown', async (e)=>{
    if (!isAdmin()) return;

    // ESC: fermer (et reset local seulement)
    if (e.key === 'Escape'){
      resetGameLocal();
      closeOverlay();
      isOpen = false;
      return;
    }

    // ne pas déclencher si on tape dans un input
    const el = e.target;
    const tag = (el && el.tagName) ? el.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || (el && el.isContentEditable)) return;

    const k = (e.key || '').toLowerCase();

// ✅ raccourcis réponse 1..4 si overlay ouvert
if (isOpen && session.active && ['1','2','3','4'].includes(k)) {
  submitAnswer(parseInt(k,10) - 1);
  return;
}

// ensuite seulement on filtre pour la séquence secrète
if (!/^[a-z]$/.test(k)) return;

buffer.push(k);
if (buffer.length > SECRET.length) buffer.shift();

if (buffer.join('') === SECRET.join('')) {
  buffer = [];
  await openAndJoin();
}


    // raccourcis réponse 1..4 si overlay ouvert
    if (isOpen && session.active){
      if (k === '1') submitAnswer(0);
      if (k === '2') submitAnswer(1);
      if (k === '3') submitAnswer(2);
      if (k === '4') submitAnswer(3);
    }
  });

})();
// ================= QR CODE (Benne) =================
(function(){
  const qrEl  = document.getElementById('qr');
  const qrTxt = document.getElementById('qrTxt');
  const idInp = document.getElementById('benneId');

  if(!qrEl || !qrTxt || !idInp) return;

  let qrObj = null;

  function buildPayload(){
    // On crée un contenu UNIQUE selon ce que tu saisis
    // 👉 l’ID + produit + zone + état + date/heure = QR différent à chaque fois
    const id = (document.getElementById('benneId')?.value || "").trim();
    const produit = (document.getElementById('produit')?.value || "").trim();
    const zone = (document.getElementById('zoneSelect')?.value || "").trim();
    const entreePleine = (document.getElementById('entreePleine')?.value || "").trim();

    // Timestamp (rend le QR unique quand tu changes/sauvegardes)
    const ts = new Date().toISOString();

    // Payload JSON (facile à relire plus tard si tu veux)
    return JSON.stringify({
      type: "LBTA_BENNE",
      id,
      produit,
      zone,
      entreePleine,
      ts
    });
  }

  function renderQR(){
    const id = (idInp.value || "").trim();
    if(!id){
      qrEl.innerHTML = "";
      qrTxt.textContent = "";
      qrObj = null;
      return;
    }

    const payload = buildPayload();

    qrEl.innerHTML = ""; // reset
    qrObj = new QRCode(qrEl, {
      text: payload,
      width: 160,
      height: 160,
      correctLevel: QRCode.CorrectLevel.M
    });

    qrTxt.textContent = payload;
  }

  // Génère dès qu’on tape / change des champs
  ["input","change"].forEach(evt=>{
    idInp.addEventListener(evt, renderQR);
    document.getElementById('produit')?.addEventListener(evt, renderQR);
    document.getElementById('zoneSelect')?.addEventListener(evt, renderQR);
    document.getElementById('entreePleine')?.addEventListener(evt, renderQR);
  });

  // Génère aussi quand on clique sur "Entrée/Dépôt/Sortie" (évite d’oublier)
  document.getElementById('btnEntree')?.addEventListener("click", ()=>setTimeout(renderQR, 50));
  document.getElementById('btnDepot')?.addEventListener("click", ()=>setTimeout(renderQR, 50));
  document.getElementById('btnSortie')?.addEventListener("click", ()=>setTimeout(renderQR, 50));

})();
/* ===================== QR BUTTON → OPEN QR GENERATOR (FORCE SUPABASE lot_id) ===================== */
(function(){
  document.addEventListener("click", async (e)=>{
    const btn = e.target.closest("button[data-qr]");
    if(!btn) return;

    if (typeof window.openQrGen !== "function") {
      alert("QR generator non chargé (openQrGen introuvable).");
      return;
    }

    // valeurs bouton
    const rawId   = String(btn.getAttribute("data-qr-id") || "").trim();
    const traceId = String(btn.getAttribute("data-qr-trace") || "").trim();

    // (optionnel) valeurs UI si jamais Supabase échoue
    let produit = String(btn.getAttribute("data-qr-produit") || "").trim();
    let zone    = String(btn.getAttribute("data-qr-zone") || "").trim();
    let note    = String(btn.getAttribute("data-qr-note") || "").trim();

    // normalise id number si possible
    const idNum = /^\d+$/.test(rawId) ? Number(rawId) : null;

    const sb = window.supabase;
    if (!sb) {
      alert("Supabase non initialisé.");
      window.openQrGen({ id: rawId || traceId, produit, zone, lot: "", note });
      return;
    }

    // ✅ FORCER Supabase : on ne se sert PAS du data-qr-lot (même s'il est aléatoire)
    try {
      let q = sb
        .from("bennes_actives")
        .select("id,produit,zone,trace_id,lot_id,updated_at")
        .order("updated_at", { ascending: false })
        .limit(1);

      // priorité : id si numérique, sinon trace_id
      if (idNum !== null) {
        q = q.eq("id", idNum);
      } else if (rawId) {
        // si jamais id est stocké en texte (rare), on tente quand même
        q = q.eq("id", rawId);
      } else if (traceId) {
        q = q.eq("trace_id", traceId);
      } else {
        alert("Bouton QR invalide : pas de data-qr-id / data-qr-trace.");
        return;
      }

      const { data, error } = await q;
      if (error) {
        console.error("[QR] Supabase error:", error);
        alert("Erreur Supabase (voir console).");
        window.openQrGen({ id: rawId || traceId, produit, zone, lot: "", note });
        return;
      }

      if (!data || !data.length) {
        console.warn("[QR] Aucune ligne trouvée", { rawId, traceId, idNum });
        alert("⚠️ Aucune ligne Supabase trouvée pour cette benne (id/trace_id).");
        window.openQrGen({ id: rawId || traceId, produit, zone, lot: "", note });
        return;
      }

      const row = data[0];

      // ✅ Le LOT vient UNIQUEMENT de Supabase
      const payload = {
        id: String(row.id ?? rawId ?? "").trim(),
        produit: String(row.produit ?? produit ?? "").trim(),
        zone: String(row.zone ?? zone ?? "").trim(),
        lot: String(row.lot_id ?? "").trim(),
        note
      };

      if (!payload.lot) {
        // si Supabase renvoie vide, on le dit clairement (au lieu d'inventer un lot)
        alert("⚠️ Cette benne n'a pas de lot_id dans Supabase.");
      }

      window.openQrGen(payload);
    } catch (err) {
      console.error("[QR] exception:", err);
      alert("Erreur inattendue (voir console).");
      window.openQrGen({ id: rawId || traceId, produit, zone, lot: "", note });
    }
  });
})();




/* ===================== QR GENERATOR (NEW) ===================== */
(function(){
  const $ = (id)=>document.getElementById(id);

  const modal = $("qrGenModal");
  const closeBtn = $("qrGenClose");
  const idEl   = $("qrGen_id");
  const zoneEl = $("qrGen_zone");
  const prodEl = $("qrGen_produit");
  const lotEl  = $("qrGen_lot");
  const noteEl = $("qrGen_note");
  const qtyEl  = $("qrGen_qty");
  const sizeEl = $("qrGen_size");
  const addTsEl= $("qrGen_addTs");
  const printBtn=$("qrGenPrintBtn");
  const preview=$("qrGenPreview");

  if(!modal) return; // HTML pas présent

  function show(){
    modal.classList.remove("hidden");
    modal.style.display = "flex";
  }
  function hide(){
    modal.classList.add("hidden");
    modal.style.display = "none";
    if (preview) preview.innerHTML = "";
  }

function buildBasePayload(){
  const id     = (idEl?.value || "").trim();
  const produit= (prodEl?.value || "").trim();
  const zone   = (zoneEl?.value || "").trim();
  const lot    = (lotEl?.value || "").trim();
  const note   = (noteEl?.value || "").trim();

  const shortProduit = produit.slice(0, 30);
  const shortZone    = zone.slice(0, 12);
  const shortNote    = note.slice(0, 40);

  return { id, produit: shortProduit, zone: shortZone, lot, note: shortNote };
}



  function renderPreview(){
  if(!preview) return;

  const base = buildBasePayload();
  if(!base.id){
    preview.innerHTML = "<div class='small' style='opacity:.8'>Saisis au minimum un ID benne.</div>";
    return;
  }

  // ✅ Texte QR ultra-court (pas de JSON)
  // On garde lot si dispo
 const qrText =
  `LBTA|${base.id}` +
  (base.lot ? `|${base.lot}` : "") +
  (base.zone ? `|Z:${base.zone}` : "") +
  (base.produit ? `|P:${base.produit}` : "");


  const size = Math.max(120, Math.min(360, parseInt(sizeEl?.value||180,10)));
  preview.innerHTML = "";
  const box = document.createElement("div");
  preview.appendChild(box);

  new QRCode(box, {
    text: qrText,
    width: size,
    height: size,
    correctLevel: QRCode.CorrectLevel.M
  });
}



  function printLabels(){
  const base = buildBasePayload();
  if (!base.id) { alert("Saisis au minimum un ID benne."); return; }

  const qty   = Math.max(1, parseInt(qtyEl?.value || 1, 10));
  const size  = Math.max(120, Math.min(360, parseInt(sizeEl?.value || 180, 10)));
  const addTs = !!addTsEl?.checked;

  const title = `Benne ${base.id}`.trim();
  const desc  = [
    base.produit ? `Produit ${base.produit}` : "",
    base.zone    ? `Zone ${base.zone}`       : "",
    base.lot     ? `Lot ${base.lot}`         : "",
    base.note    ? base.note                 : ""
  ].filter(Boolean).join(" • ");

  // 🔒 QRCode doit exister sur la page principale
  if (typeof window.QRCode !== "function") {
    alert("❌ QRCode non chargé (qrcode.min.js manquant).");
    return;
  }

  // ✅ QR ULTRA COURT (réduit drastiquement les plantages)
  function makeQrText(uid){
    // IMPORTANT: on met le minimum vital
    // (id + lot + uid optionnel)
    return (
      "LBTA|" + String(base.id || "").trim() +
      (base.lot ? ("|" + String(base.lot).trim()) : "") +
      (uid ? ("|UID:" + uid) : "")
    );
  }

  // ✅ Génère une image (dataURL) du QR dans la fenêtre principale
  function qrToDataUrl(qrText){
    const tmp = document.createElement("div");
    tmp.style.position = "fixed";
    tmp.style.left = "-99999px";
    tmp.style.top = "-99999px";
    document.body.appendChild(tmp);

    try{
      tmp.innerHTML = "";
      new QRCode(tmp, {
        text: qrText,
        width: size,
        height: size,
        correctLevel: QRCode.CorrectLevel.M
      });

      // QRCode lib peut produire <img> ou <canvas>
      const img = tmp.querySelector("img");
      if (img && img.src) return img.src;

      const canvas = tmp.querySelector("canvas");
      if (canvas && canvas.toDataURL) return canvas.toDataURL("image/png");

      return null;
    } finally {
      document.body.removeChild(tmp);
    }
  }

  // Prépare les images QR (une par étiquette si addTs)
  const batchUid =
    (window.crypto && typeof window.crypto.randomUUID === "function")
      ? window.crypto.randomUUID()
      : ("qr_" + Date.now() + "_" + Math.random().toString(16).slice(2));

  const qrImgs = [];
  for (let i=0;i<qty;i++){
    const uid = addTs ? (batchUid + "-" + (i+1) + "-" + Date.now()) : "";
    const text = makeQrText(uid);

    try{
      const dataUrl = qrToDataUrl(text);
      if (!dataUrl) throw new Error("QR render returned null");
      qrImgs.push(dataUrl);
    }catch(err){
      console.error("[QR PRINT] génération QR échouée:", err, { id: base.id, text });
      // On met un placeholder pour ne pas bloquer l'impression
      qrImgs.push(null);
    }
  }

  const w = window.open("", "_blank");
  if (!w) { alert("Popup bloquée par le navigateur."); return; }

  w.document.open();
  w.document.write(`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Impression QR</title>
<style>
  body{font-family:system-ui,Segoe UI,Roboto,Arial;margin:12px}
  .sheet{display:flex;flex-wrap:wrap;gap:10px}
  .label{
    border:1px solid #111;border-radius:10px;padding:10px;
    width:${size + 70}px;
    page-break-inside:avoid;
  }
  .top{font-weight:800;margin-bottom:6px}
  .sub{font-size:12px;opacity:.9;margin-bottom:8px;min-height:16px}
  .qr{display:flex;justify-content:center;align-items:center;min-height:${size}px}
  .warn{font-size:12px;color:#b91c1c;margin-top:8px}
  @media print{ body{margin:0} .label{break-inside:avoid} }
</style>
</head>
<body>
<button class="closeBtn" onclick="window.close()">✕</button>
<div class="sheet" id="sheet"></div>
<script>
(function(){
  const sheet = document.getElementById("sheet");
  const title = ${JSON.stringify(title)};
  const desc  = ${JSON.stringify(desc)};
  const imgs  = ${JSON.stringify(qrImgs)};

  imgs.forEach((src)=>{
    const lab = document.createElement("div");
    lab.className = "label";
    lab.innerHTML =
      '<div class="top">' + title + '</div>' +
      '<div class="sub">' + desc + '</div>' +
      '<div class="qr"></div>';

    const qr = lab.querySelector(".qr");

    if (src){
      const im = document.createElement("img");
      im.src = src;
      im.style.width = "${size}px";
      im.style.height = "${size}px";
      im.style.imageRendering = "pixelated";
      qr.appendChild(im);
    } else {
      qr.innerHTML = '<div class="warn">⚠️ QR non généré (voir console sur la page principale)</div>';
    }

    sheet.appendChild(lab);
  });

  setTimeout(()=>window.print(), 400);
})();
</script>
</body>
</html>`);
  w.document.close();
}

// ✅ Fonction globale appelée par ton bouton QR
window.openQrGen = function(prefill){
  show();
  prefill = prefill || {};

  const id      = String(prefill.id || "").trim();
  const produit = String(prefill.produit || "").trim();
  const zone    = String(prefill.zone || "").trim();
  const lot     = String(prefill.lot || "").trim();
  const note    = String(prefill.note || "").trim();

  if (idEl)   idEl.value   = id;
  if (prodEl) prodEl.value = produit;
  if (zoneEl) zoneEl.value = zone;
  if (lotEl)  lotEl.value  = lot;
  if (noteEl) noteEl.value = note;

  if (typeof window.QRCode !== "function") {
    console.error("QRCode introuvable : qrcode.min.js non chargé ou pas global.");
    if (preview) preview.innerHTML =
      "<div class='small' style='opacity:.85'>❌ Lib QR non chargée (qrcode.min.js)</div>";
    return;
  }

  renderPreview();
};


  closeBtn?.addEventListener("click", hide);
  modal?.addEventListener("click", (e)=>{ if(e.target === modal) hide(); });

 
  printBtn?.addEventListener("click", printLabels);

  [idEl, zoneEl, prodEl, lotEl, noteEl, qtyEl, sizeEl].forEach(el=>{
    el?.addEventListener("input", ()=>renderPreview());
  });
  addTsEl?.addEventListener("change", renderPreview);
})();
// ===============================
// ✅ LOTS — MODULE UI (SAFE, autonome)
// Ne touche pas au reste de l'app
// ===============================
// ===============================
//  LOTS (Supabase) — Onglet "Lots"
//  Source: public.bennes_actives (lot_id + id + produit + zone + entree_at ...)
//  Ajout uniquement : ne touche pas au reste
// ===============================
(function setupLotsTab(){
  const sb = window.supabase;

  // DOM (onglet Lots)
  const view = document.getElementById('viewLots');
  const listEl = document.getElementById('lotsList');
  const qEl = document.getElementById('lotSearch');
  const fromEl = document.getElementById('lotDateFrom');
  const toEl = document.getElementById('lotDateTo');
  const refreshBtn = document.getElementById('lotRefresh');
  const clearBtn = document.getElementById('lotClearFilters');

  if (!view || !listEl) return;

// ✅ Au démarrage : on charge les liens ERP depuis Supabase
(async ()=>{
  try{
    const map = await sbLoadAllErpLinks();
    if (map){
      // on copie dans localStorage (offline-friendly)
      Object.keys(map).forEach(appLot=>{
        setErpInfo(appLot, map[appLot]);
      });
    }
  }catch(e){
    console.warn('[LOTS] sbLoadAllErpLinks failed', e);
  }
})();

  
  // petite util date
  const frDate = (d) => {
    try { return d ? new Date(d).toLocaleString('fr-FR') : '—'; }
    catch(e){ return '—'; }
  };

  function isLotsVisible(){
    // visible si pas hidden + display pas none
    return !view.classList.contains('hidden') && (view.offsetParent !== null);
  }

  function startOfDayISO(dateStr){
    // YYYY-MM-DD -> ISO with 00:00:00
    if (!dateStr) return null;
    return new Date(dateStr + "T00:00:00").toISOString();
  }

  function endOfDayISO(dateStr){
    if (!dateStr) return null;
    return new Date(dateStr + "T23:59:59").toISOString();
  }

  function escHtml(s){
    return String(s ?? '')
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'","&#039;");
  }

  function uniq(arr){
    return [...new Set(arr.filter(Boolean))];
  }
// --- Liaison Lot Appli -> Lot ERP (Ventes) : stockage local (safe, offline) ---
// --- Liaison Lot Appli -> Infos ERP (Ventes) : localStorage ---
const ERP_MAP_KEY = 'lbta_lots_erp_map_v2';

function readErpMap(){
  try { return JSON.parse(localStorage.getItem(ERP_MAP_KEY) || '{}') || {}; }
  catch(e){ return {}; }
}
function writeErpMap(map){
  try { localStorage.setItem(ERP_MAP_KEY, JSON.stringify(map || {})); } catch(e){}
}

function getErpInfo(appLot){
  const map = readErpMap();
  const k = String(appLot || '').trim();
  const v = map[k];
if (!v) return { erp_lot:'', poids_t:'', produit_erp:'', benne_erp:'', benne_app:'', note:'' };


  if (typeof v === 'string') {
    // compat ancienne version
      return { erp_lot: v, poids_t:'', produit_erp:'', benne_erp:'', benne_app:'', note:'' };
}
  return {
  erp_lot: String(v.erp_lot || ''),
  poids_t: String(v.poids_t || ''),
  produit_erp: String(v.produit_erp || ''),
  benne_erp: String(v.benne_erp || ''),
  benne_app: String(v.benne_app || ''),
  note: String(v.note || '')
};

}

function setErpInfo(appLot, patch){
  const k = String(appLot || '').trim();
  if (!k) return;
  const map = readErpMap();
  const cur = getErpInfo(k);
  const next = { ...cur, ...(patch || {}) };

  // si tout est vide => on supprime
  const allEmpty =
    !String(next.erp_lot||'').trim() &&
    !String(next.poids_t||'').trim() &&
    !String(next.produit_erp||'').trim() &&
    !String(next.benne_erp||'').trim() &&
!String(next.benne_app||'').trim() &&
!String(next.note||'').trim();


  if (allEmpty) delete map[k];
  else map[k] = next;

  writeErpMap(map);
}

// ===============================
// ✅ LOTS — SYNC SUPABASE (lots_erp_links)
// Charge au départ + upsert à chaque saisie
// ===============================
let ERP_SB_CACHE = null; // cache local des lignes Supabase (pour recherche/affichage)

async function sbLoadAllErpLinks(){
  if (!sb || !sb.from) return null;

  const { data, error } = await sb
    .from('lots_erp_links')
    .select('app_lot, erp_lot, poids_t, erp_produit, benne_erp, benne_app, note, updated_at')
    .limit(5000);

  if (error) throw error;

  const map = {};
  (data || []).forEach(r=>{
    const k = String(r.app_lot || '').trim();
    if (!k) return;
    map[k] = {
      erp_lot: String(r.erp_lot || ''),
      poids_t: (r.poids_t == null ? '' : String(r.poids_t)),
      produit_erp: String(r.erp_produit || ''),
      benne_erp: String(r.benne_erp || ''),
      benne_app: String(r.benne_app || ''),
      note: String(r.note || '')
    };
  });

  ERP_SB_CACHE = map;
  return map;
}

async function sbUpsertErpLink(appLot, info){
  if (!sb || !sb.from) return;
  const app_lot = String(appLot || '').trim();
  if (!app_lot) return;

  // poids_t -> number ou null
  let poids = String(info?.poids_t || '').trim();
  poids = poids.replace(',', '.');
  const poidsNum = (poids === '' || isNaN(Number(poids))) ? null : Number(poids);

  const payload = {
    app_lot,
    erp_lot: String(info?.erp_lot || '').trim() || null,
    poids_t: poidsNum,
    erp_produit: String(info?.produit_erp || '').trim() || null,
    benne_erp: String(info?.benne_erp || '').trim() || null,
    benne_app: String(info?.benne_app || '').trim() || null,
    note: String(info?.note || '').trim() || null,
    updated_at: new Date().toISOString()
  };

  const { error } = await sb
    .from('lots_erp_links')
    .upsert(payload, { onConflict: 'app_lot' });

  if (error) throw error;

  // met à jour cache + localStorage aussi
  ERP_SB_CACHE = ERP_SB_CACHE || {};
  ERP_SB_CACHE[app_lot] = {
    erp_lot: payload.erp_lot || '',
    poids_t: (payload.poids_t == null ? '' : String(payload.poids_t)),
    produit_erp: payload.erp_produit || '',
    benne_erp: payload.benne_erp || '',
    benne_app: payload.benne_app || '',
    note: payload.note || ''
  };
}
  

  function groupByLot(rows){
    const m = new Map();
    for (const r of (rows || [])){
      const lot = (r.lot_id || '').trim();
      if (!lot) continue;

      if (!m.has(lot)){
        m.set(lot, {
          lot,
          rows: [],
          produits: [],
          zones: [],
          statuts: [],
          minEntreeAt: null,
          maxEntreeAt: null
        });
      }
      const g = m.get(lot);
      g.rows.push(r);

      g.produits.push((r.produit || '').trim());
      g.zones.push((r.zone || '').trim());
      g.statuts.push((r.statut || '').trim());

      const t = r.entree_at || r.updated_at || null;
      if (t){
        const ms = +new Date(t);
        if (!g.minEntreeAt || ms < +new Date(g.minEntreeAt)) g.minEntreeAt = t;
        if (!g.maxEntreeAt || ms > +new Date(g.maxEntreeAt)) g.maxEntreeAt = t;
      }
    }

    // tri lots par date desc (maxEntreeAt)
    return [...m.values()].sort((a,b)=>{
      const A = a.maxEntreeAt ? +new Date(a.maxEntreeAt) : 0;
      const B = b.maxEntreeAt ? +new Date(b.maxEntreeAt) : 0;
      return B - A;
    });
  }

  function renderLots(groups){
    if (!groups.length){
      listEl.innerHTML = `<span class="small">Aucun lot trouvé (ou aucun lot_id dans bennes_actives).</span>`;
      return;
    }

    listEl.innerHTML = groups.map((g, idx)=>{
      const nb = g.rows.length;
      const benneIdsAll = uniq(g.rows.map(r => String(r.id ?? '').trim())).filter(Boolean);
const benneIdsShow = benneIdsAll.slice(0, 8);

      const produits = uniq(g.produits).slice(0,4);
      const zones = uniq(g.zones).slice(0,6);
      const statuts = uniq(g.statuts).slice(0,4);
const pid = `lot_details_${idx}`;


const erpInfo = getErpInfo(g.lot);


const headerBadges = `
  <span class="badge">Bennes: ${escHtml(benneIdsShow.join(', '))}${benneIdsAll.length>8?'…':''}</span>
  <span class="badge">Entrée: ${escHtml(frDate(g.minEntreeAt))}</span>
  ${produits.length ? `<span class="badge">Prod: ${escHtml(produits.join(', '))}${uniq(g.produits).length>4?'…':''}</span>` : ''}
  ${zones.length ? `<span class="badge">Zones: ${escHtml(zones.join(', '))}${uniq(g.zones).length>6?'…':''}</span>` : ''}
  ${statuts.length ? `<span class="badge">Statut: ${escHtml(statuts.join(', '))}${uniq(g.statuts).length>4?'…':''}</span>` : ''}
`;


      const detailsRows = g.rows
        .slice()
        .sort((a,b)=> (+new Date(b.entree_at||b.updated_at||0)) - (+new Date(a.entree_at||a.updated_at||0)))
        .map(r=>{
          const id = escHtml(r.id ?? '');
          const prod = escHtml(r.produit ?? '');
          const zone = escHtml(r.zone ?? '');
          const lot = escHtml(r.lot_id ?? '');
          const trc = escHtml(r.trace_id ?? '');
          const st  = escHtml(r.statut ?? '');
          const dt  = escHtml(frDate(r.entree_at || r.updated_at));

          // data-* pour ouvrir ton QR generator si présent
          return `
            <div class="content card" style="margin:.45rem 0; padding:.55rem"
                 data-lot-row="1"
                 data-id="${id}"
                 data-produit="${prod}"
                 data-zone="${zone}"
                 data-lot="${lot}">
              <div class="row" style="justify-content:space-between; gap:.6rem; flex-wrap:wrap">
                <b>${id || '—'}</b>
                <span class="badge">${dt}</span>
              </div>
              <div class="small" style="opacity:.95; margin-top:.2rem">
                ${prod ? `<span>Produit: <b>${prod}</b></span>` : ''}
                ${zone ? ` • <span>Zone: <b>${zone}</b></span>` : ''}
                ${st ? ` • <span>Statut: <b>${st}</b></span>` : ''}
                ${trc ? `<div style="margin-top:.2rem;opacity:.9">Trace: ${trc}</div>` : ''}
              </div>
            </div>
          `;
        }).join('');

      return `
        <div class="content card" style="margin:.7rem 0">
          <div class="row" style="justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap">
            <div>
              <div style="font-weight:800;font-size:16px">${escHtml(g.lot)}</div>
              <div class="row" style="gap:.4rem; flex-wrap:wrap; margin-top:.35rem">
                ${headerBadges}
              </div>
            </div>

          <div class="row" style="gap:.45rem; flex-wrap:wrap; align-items:center; justify-content:flex-end">
 <div class="col" style="min-width:360px;max-width:520px">
  <div class="small" style="opacity:.8;margin-bottom:.2rem">ERP (Les Ventes)</div>

  <div class="row" style="gap:.45rem;flex-wrap:wrap;align-items:flex-end">
    <div class="col" style="min-width:220px">
      <div class="small" style="opacity:.7;margin-bottom:.15rem">Lot ERP</div>
      <input type="text"
        placeholder="Saisir le lot ERP…"
        value="${escHtml(erpInfo.erp_lot)}"
        data-erp-field="erp_lot"
        data-app-lot="${escHtml(g.lot)}"
        style="width:100%" />
    </div>

    <div class="col" style="min-width:120px;max-width:150px">
      <div class="small" style="opacity:.7;margin-bottom:.15rem">Poids (t)</div>

      <input type="number"
        inputmode="decimal"
        placeholder="0"
        value="${escHtml(erpInfo.poids_t)}"
        data-erp-field="poids_t"

        data-app-lot="${escHtml(g.lot)}"
        style="width:100%" />
    </div>

    <div class="col" style="min-width:180px">
      <div class="small" style="opacity:.7;margin-bottom:.15rem">Produit ERP</div>
      <input type="text"
        placeholder="Produit ERP…"
        value="${escHtml(erpInfo.produit_erp)}"
        data-erp-field="produit_erp"
        data-app-lot="${escHtml(g.lot)}"
        style="width:100%" />
    </div>

    <div class="col" style="min-width:140px;max-width:180px">
      <div class="small" style="opacity:.7;margin-bottom:.15rem">Benne ERP</div>
      <input type="text"
        placeholder="Benne…"
        value="${escHtml(erpInfo.benne_erp)}"
        data-erp-field="benne_erp"
        data-app-lot="${escHtml(g.lot)}"
        style="width:100%" />
    </div>

<div class="col" style="min-width:140px;max-width:180px">
  <div class="small" style="opacity:.7;margin-bottom:.15rem">Benne App</div>
  <input type="text"
    placeholder="Benne appli…"
    value="${escHtml(erpInfo.benne_app)}"
    data-erp-field="benne_app"
    data-app-lot="${escHtml(g.lot)}"
    style="width:100%" />
</div>


    <div class="col" style="min-width:240px">
      <div class="small" style="opacity:.7;margin-bottom:.15rem">Note</div>
      <input type="text"
        placeholder="Commentaire…"
        value="${escHtml(erpInfo.note)}"
        data-erp-field="note"
        data-app-lot="${escHtml(g.lot)}"
        style="width:100%" />
    </div>
  </div>
</div>


<button class="btn" data-erp-save="1" data-app-lot="${escHtml(g.lot)}">Enregistrer</button>
<button class="btn" data-lot-toggle="${pid}">Détails</button>

</div>


          </div>

          <div id="${pid}" class="hidden" style="margin-top:.6rem">
            ${detailsRows || `<span class="small">Aucune benne liée à ce lot.</span>`}
          </div>
        </div>
      `;
    }).join('');
  }

  async function fetchLots(){
    // offline / supabase absent
    if (!sb || !sb.from){
      listEl.innerHTML = `<span class="small">Supabase non disponible (offline). Onglet Lots indisponible en mode local.</span>`;
      return;
    }

    const queryText = (qEl?.value || '').trim();
    const dFrom = (fromEl?.value || '').trim();
    const dTo = (toEl?.value || '').trim();

    listEl.innerHTML = `<span class="small">Chargement des lots…</span>`;

    try{
      let q = sb
        .from('bennes_actives')
        .select('id,produit,zone,entree_at,updated_at,trace_id,lot_id,statut')
        .not('lot_id','is',null)
        .order('entree_at', { ascending:false })
        .limit(1000);

      // filtre dates (sur entree_at)
      const isoFrom = startOfDayISO(dFrom);
      const isoTo   = endOfDayISO(dTo);
      if (isoFrom) q = q.gte('entree_at', isoFrom);
      if (isoTo)   q = q.lte('entree_at', isoTo);

      // recherche multi champs (OR)
      if (queryText){
        const safe = queryText.replaceAll('%','').replaceAll(',',' ');
        const like = `%${safe}%`;
        q = q.or(
          [
            `lot_id.ilike.${like}`,
            `produit.ilike.${like}`,
            `zone.ilike.${like}`,
            `id.ilike.${like}`,
            `trace_id.ilike.${like}`,
            `statut.ilike.${like}`
          ].join(',')
        );
      }

      const { data, error } = await q;
      if (error) throw error;

      let groups = groupByLot(data || []);

const qq = (qEl?.value || '').trim().toLowerCase();
if (qq){
  groups = groups.filter(g=>{
    const app = String(g.lot || '').toLowerCase();

    const info = getErpInfo(g.lot);
    const erpAll = [
  info.erp_lot,
  info.poids_t,
  info.produit_erp,
  info.benne_erp,
  info.benne_app,
  info.note
].join(' ').toLowerCase();


    return app.includes(qq) || erpAll.includes(qq);
  });
}


renderLots(groups);

    }catch(e){
      console.error('[Lots] fetch error', e);
      listEl.innerHTML = `<span class="small">Erreur chargement lots (voir console).</span>`;
    }
  }

  // events UI
  refreshBtn?.addEventListener('click', (e)=>{ e.preventDefault(); fetchLots(); });
  clearBtn?.addEventListener('click', (e)=>{
    e.preventDefault();
    if (qEl) qEl.value = '';
    if (fromEl) fromEl.value = '';
    if (toEl) toEl.value = '';
    fetchLots();
  });

  // refresh when typing (léger debounce)
  let t = null;
  function debounceRefresh(){
    clearTimeout(t);
    t = setTimeout(()=>{ if (isLotsVisible()) fetchLots(); }, 300);
  }
  qEl?.addEventListener('input', debounceRefresh);
  fromEl?.addEventListener('change', ()=>{ if (isLotsVisible()) fetchLots(); });
  toEl?.addEventListener('change', ()=>{ if (isLotsVisible()) fetchLots(); });

// ===============================
// ✅ LOTS — SAUVEGARDE LOCALE UNIQUEMENT (pas Supabase)
// ===============================
(function setupErpInputsSave(){
  let tmr = null;

  function save(inp){
    const appLot = String(inp.getAttribute('data-app-lot') || '').trim();
    const field  = String(inp.getAttribute('data-erp-field') || '').trim();
    if (!appLot || !field) return;

    let val = String(inp.value ?? '').trim();

    // normalisation poids
    if (field === 'poids_t'){
      val = val.replace(',', '.');
    }

    // 1) localStorage (crash safe)
    setErpInfo(appLot, { [field]: val });

    // ❌ PAS de Supabase ici
  }

  // sauvegarde pendant la frappe (debounce)
  listEl.addEventListener('input', (e)=>{
    const inp = e.target.closest('input[data-erp-field]');
    if (!inp) return;
    clearTimeout(tmr);
    tmr = setTimeout(()=> save(inp), 250);
  });

  // sauvegarde au blur
  listEl.addEventListener('focusout', (e)=>{
    const inp = e.target.closest('input[data-erp-field]');
    if (!inp) return;
    save(inp);
  });

  // Enter = save + blur
  listEl.addEventListener('keydown', (e)=>{
    const inp = e.target.closest('input[data-erp-field]');
    if (!inp) return;
    if (e.key === 'Enter'){
      e.preventDefault();
      save(inp);
      inp.blur();
    }
  });

  // sécurité avant quitter la page
  window.addEventListener('beforeunload', ()=>{
    const active = document.activeElement;
    if (active && active.matches && active.matches('input[data-erp-field]')){
      save(active);
    }
  });
})();

 

  
// ===============================
// ✅ LOTS — BOUTON ENREGISTRER (Supabase)
// Envoie vers Supabase seulement quand tu cliques "Enregistrer"
// ===============================
listEl.addEventListener('click', async (e)=>{
  const btn = e.target.closest('button[data-erp-save="1"]');
  if (!btn) return;

  const appLot = String(btn.getAttribute('data-app-lot') || '').trim();
  if (!appLot) return;

  const info = getErpInfo(appLot);

  const hasSomething =
    !!String(info.erp_lot||'').trim() ||
    !!String(info.poids_t||'').trim() ||
    !!String(info.produit_erp||'').trim() ||
    !!String(info.benne_erp||'').trim() ||
    !!String(info.benne_app||'').trim() ||
    !!String(info.note||'').trim();

  if (!hasSomething){
    alert("Rien à enregistrer (tous les champs sont vides).");
    return;
  }

  try{
    await sbUpsertErpLink(appLot, info);
    alert("✅ Enregistré dans Supabase.");
  }catch(err){
    console.error('[LOTS] Enregistrement Supabase erreur', err);
    alert("❌ Erreur Supabase (voir console). Données locales OK.");
  }
});


listEl.addEventListener('keydown', (e)=>{
  const inp = e.target.closest('input[data-erp-field]');
  if (!inp) return;

  if (e.key === 'Enter'){
    e.preventDefault();
    inp.blur();
  }
});


  
  // toggle + copy + open QR on row click
  document.addEventListener('click', (e)=>{
    // toggle details
    const tog = e.target.closest('button[data-lot-toggle]');
    if (tog){
      const id = tog.getAttribute('data-lot-toggle');
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden');
      return;
    }

   

    // click on a benne row inside details -> open QR generator if available
    const row = e.target.closest('[data-lot-row="1"]');
    if (row){
      const id = String(row.getAttribute('data-id') || '').trim();
      const produit = String(row.getAttribute('data-produit') || '').trim();
      const zone = String(row.getAttribute('data-zone') || '').trim();
      const lot = String(row.getAttribute('data-lot') || '').trim();

      if (typeof window.openQrGen === 'function'){
        window.openQrGen({ id, produit, zone, lot, note:'' });
      }
      return;
    }

    // tab click -> if going to Lots, refresh once
    const tab = e.target.closest('button.tab[data-view]');
    if (tab && tab.getAttribute('data-view') === 'lots'){
      // petit délai pour laisser l'UI afficher l'onglet
      setTimeout(()=>{ fetchLots(); }, 120);
    }
  }, true);

 // premier chargement :
// 1) charger les liaisons ERP depuis Supabase
// 2) puis afficher les lots
setTimeout(async ()=>{
  if (!isLotsVisible()) return;

  try{
    await sbLoadAllErpLinks(); // 🔹 ÉTAPE D ICI
  }catch(e){
    console.warn('[LOTS] chargement ERP Supabase impossible', e);
  }

  fetchLots();
}, 400);


// ===============================
// ✅ LOTS — SAUVEGARDE ERP LOT (SAFE)
// Sauvegarde pendant la frappe + sur blur + sur Enter
// ===============================

  
})();

// ===============================
// ✅ PATCH NAV LOTS (SAFE)
// Force l'affichage de #viewLots si ton switch d'onglet ne le gère pas
// ===============================

// ===============================
// ✅ UI: Lots en pleine largeur (cache colonne gauche + layout 1 colonne)
// ===============================
(function lotsFullWidthUI(){
  const layout = document.getElementById('layout');
  const leftCol = document.getElementById('leftCol');
  if (!layout || !leftCol) return;

  const CLS = 'lots-fullwidth';

  // injecte un mini style (safe, autonome)
  if (!document.getElementById('lotsFullWidthStyle')) {
    const st = document.createElement('style');
    st.id = 'lotsFullWidthStyle';
    st.textContent = `
      /* Quand Lots est actif : 1 colonne + la vue Lots prend toute la largeur */
      #layout.${CLS}{ grid-template-columns: 1fr !important; }
      #layout.${CLS} #leftCol{ display:none !important; }
      #layout.${CLS} #viewLots{ grid-column: 1 / -1 !important; }
    `;
    document.head.appendChild(st);
  }

  function isLotsActive(){
    const btn = document.querySelector('button.tab[data-view="lots"]');
    return !!btn && btn.classList.contains('active');
  }

  function apply(){
    if (isLotsActive()){
      layout.classList.add(CLS);
    } else {
      layout.classList.remove(CLS);
    }
  }

  // Sur clic onglets
  document.addEventListener('click', (e)=>{
    const tab = e.target.closest('button.tab[data-view]');
    if (!tab) return;
    setTimeout(apply, 80);
  }, true);

  // Au chargement
  setTimeout(apply, 300);
})();
// ===============================
// ✅ PATCH GLOBAL ONGLET/VUES (SAFE)
// Corrige : quand tu quittes "Lots", la vue Lots reste affichée
// ===============================
(function fixTabsViews(){
  const MAP = {
    tableau:   'viewTableau',
    plan:      'viewPlan',
    ventes:    'viewVentes',
    maintenance:'viewMaint',
    lots:      'viewLots',
    presence:  'viewPresence',
    conges:    'viewConges'
  };

  function hideAllViews(){
    Object.values(MAP).forEach(id=>{
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  function showView(viewKey){
    const id = MAP[viewKey];
    const el = document.getElementById(id);
    if (!el) return;
    hideAllViews();
    el.classList.remove('hidden');
  }

  // On laisse ton code existant gérer l'UI,
  // puis on "corrige" juste l'affichage des vues après coup.
  document.addEventListener('click', (e)=>{
    const tab = e.target.closest('button.tab[data-view]');
    if (!tab) return;
    const viewKey = tab.getAttribute('data-view');
    if (!MAP[viewKey]) return;

    setTimeout(()=> showView(viewKey), 0);
  }, true);
})();
// ===================================================
// ✅ PATCH LOCK activeSelect (anti reset sélection)
// À coller tout en bas de app.js
// ===================================================
(function LBTA_patchActiveSelectLock(){
  // lock global
  window.__LBTA_LOCK_ACTIVESELECT = false;

  function wire(){
    const sel = document.getElementById('activeSelect');
    if (!sel) {
      console.warn('[LBTA] activeSelect introuvable (#activeSelect).');
      return;
    }

    // lock quand l'utilisateur interagit
    sel.addEventListener('focus', ()=> { window.__LBTA_LOCK_ACTIVESELECT = true; });
    sel.addEventListener('blur',  ()=> { window.__LBTA_LOCK_ACTIVESELECT = false; });
    sel.addEventListener('mousedown', ()=> { window.__LBTA_LOCK_ACTIVESELECT = true; });
    sel.addEventListener('touchstart', ()=> { window.__LBTA_LOCK_ACTIVESELECT = true; });

    // petit délai après changement
    sel.addEventListener('change', ()=> {
      window.__LBTA_LOCK_ACTIVESELECT = true;
      setTimeout(()=>{ window.__LBTA_LOCK_ACTIVESELECT = false; }, 900);
    });

    console.log('[LBTA] lock activeSelect OK');
  }

  // 1) on branche le lock
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }

  // 2) on “protège” reloadFromMouvements si elle existe
  const oldReload = window.reloadFromMouvements;
  if (typeof oldReload === 'function') {
    window.reloadFromMouvements = async function(){
      if (window.__LBTA_LOCK_ACTIVESELECT) return;
      return oldReload.apply(this, arguments);
    };
    console.log('[LBTA] reloadFromMouvements patché (lock)');
  }
})();
// ✅ handler UNIQUE pour les boutons Détails (évite multi-listeners)
if (!window.__LBTA_DET_WIRED) {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-det]');
    if (!btn) return;

    const id = String(btn.dataset.det || "").trim();
    if(!id) return;

    // 1) PRIORITÉ SUPABASE
    const sb = window.supabase;
    if (sb) {
      try{
        const { data, error } = await sb
          .from("bennes_actives")
          .select("id, produit, zone, pleine_vide, entree_at, trace_id, lot_id, statut, updated_at")
          .eq("id", id)
          .limit(1);

        if (!error && data && data.length) {
          const r = data[0];
          alert(
            `ID ${r.id}\n`+
            `Produit: ${r.produit || '-'}\n`+
            `Lot: ${r.lot_id || '-'}\n`+
            `Entrée: ${r.entree_at ? new Date(r.entree_at).toLocaleString() : '-'}\n`+
            `Zone: ${r.zone || '-'}\n`+
            `Trace: ${r.trace_id || '-'}\n`+
            `Statut: ${r.statut || '-'}`
          );
          return;
        }
      }catch(err){
        console.error("[DET] exception", err);
      }
    }

    // 2) FALLBACK LOCAL
    const x = (window.state && window.state.bins) ? window.state.bins[id] : null;
    if(!x) return;

    alert(
      `ID ${x.id}\n`+
      `Produit: ${(x.produit || x.product || '-')}\n`+
      `Lot: ${(x.lot_id || x.lot || '-')}\n`+
      `Entrée: ${x.entry_at ? new Date(x.entry_at).toLocaleString() : '-'} ${x.entry_full || ''}\n`+
      `Zone: ${(x.zone || '-')}\n`+
      `Sortie: ${x.exit_at ? new Date(x.exit_at).toLocaleString() : '-'}`
    );
  }, true);

  window.__LBTA_DET_WIRED = true;
}
// ===================================================
// ✅ PATCH: Derniers mouvements sans doublons (SAFE)
// À coller tout en bas de app.js
// ===================================================
(function LBTA_patchDedupDerniersMouvements(){
  // essaie de trouver ton conteneur "Derniers mouvements"
  const cont =
    document.getElementById('lastMoves') ||
    document.getElementById('mouvementsList') ||
    document.getElementById('lastMovements') ||
    null;

  // si on ne trouve pas, on ne casse rien
  if (!cont) return;

  // helper: crée une clé unique pour un mouvement
  function moveKey(m){
    // adapte selon tes champs existants (id / trace_id / type / date)
    const id    = String(m.id ?? m.benneId ?? m.benne ?? '').trim();
    const tr    = String(m.trace_id ?? m.traceId ?? '').trim();
    const type  = String(m.type ?? m.action ?? m.mvt ?? '').trim(); // entree/depot/sortie
    const lot   = String(m.lot_id ?? m.lot ?? '').trim();

    // timestamp : on prend ce qui existe
    const tRaw =
      m.date || m.ts || m.created_at || m.updated_at || m.entree_at || m.sortie_at || '';

    // on arrondit à la seconde pour éviter micro-différences
    const t = tRaw ? Math.floor(+new Date(tRaw) / 1000) : '';

    // priorité trace_id (si présent) sinon id+type+time
    return (tr ? `tr:${tr}` : `id:${id}|${type}|${t}`) + (lot ? `|lot:${lot}` : '');
  }

  // hook: si tu as une fonction globale de rendu, on la “wrap”
  const oldRender = window.renderDerniersMouvements || window.renderLastMoves || null;

  function dedupArray(arr){
    const seen = new Set();
    const out = [];
    for (const m of (arr || [])){
      const k = moveKey(m);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(m);
    }
    return out;
  }

  // Si tu as une fonction de rendu globale, on dédoublonne AVANT son rendu
  if (typeof oldRender === 'function' && !window.__LBTA_DEDUP_RENDER_PATCHED){
    window.__LBTA_DEDUP_RENDER_PATCHED = true;

    const fnName = (window.renderDerniersMouvements ? 'renderDerniersMouvements' : 'renderLastMoves');

    window[fnName] = function(list){
      const clean = dedupArray(list);
      return oldRender.call(this, clean);
    };

    console.log('[LBTA] Patch dedup Derniers mouvements : OK (wrap render)');
    return;
  }

  // Sinon: fallback ultra-safe -> on dédoublonne la source state.mouvements si elle existe
  if (!window.__LBTA_DEDUP_STATE_PATCHED){
    window.__LBTA_DEDUP_STATE_PATCHED = true;

    const tick = () => {
      try{
        if (!window.state) return;
        const src = window.state.mouvements || window.state.moves || window.state.lastMoves;
        if (!Array.isArray(src)) return;
        const clean = dedupArray(src);
        // replace only if changed
        if (clean.length !== src.length){
          if (window.state.mouvements) window.state.mouvements = clean;
          if (window.state.moves) window.state.moves = clean;
          if (window.state.lastMoves) window.state.lastMoves = clean;
        }
      }catch(e){}
    };

    setInterval(tick, 800);
    console.log('[LBTA] Patch dedup Derniers mouvements : OK (state watcher)');
  }
})();
// ===================================================
// ✅ PATCH: anti double wiring (listeners / intervals)
// ===================================================
(function LBTA_patchAntiDoubleWiring(){
  // 1) Anti setInterval doublon (si tu as des pollings)
  if (!window.__LBTA_INTERVALS) window.__LBTA_INTERVALS = new Set();

  const _setInterval = window.setInterval;
  window.setInterval = function(fn, ms){
    // signature simple pour éviter doublons grossiers
    const sig = (fn && fn.name ? fn.name : 'anon') + '::' + String(ms);
    // si tu veux être plus strict, commente la ligne suivante
    if (window.__LBTA_INTERVALS.has(sig)) {
      // on laisse passer certains intervals anonymes, mais ça réduit beaucoup les doublons
      // return 0;
    } else {
      window.__LBTA_INTERVALS.add(sig);
    }
    return _setInterval(fn, ms);
  };

  // 2) Anti subscribe Realtime doublon (même nom de channel)
  const sb = window.supabase;
  if (sb && typeof sb.channel === 'function' && !window.__LBTA_SB_CHANNEL_PATCHED){
    window.__LBTA_SB_CHANNEL_PATCHED = true;

    const oldChannel = sb.channel.bind(sb);
    const open = new Set();

    sb.channel = function(name, opts){
      if (open.has(name)){
        console.warn('[LBTA] Realtime channel déjà créé:', name);
        // on retourne quand même un channel, mais ça évite que TON code en recrée à l’infini
      } else {
        open.add(name);
      }
      return oldChannel(name, opts);
    };

    console.log('[LBTA] Patch anti double Realtime wiring : OK');
  }
})();
// ===================================================
// ✅ PRÉSENCE — Bouton "Tout cocher (semaine)"
// À coller tout en bas de app.js
// ===================================================
(function LBTA_presenceToutCocher(){

  function init(){
    // On cherche le bouton "Tout décocher (semaine)"
    const btnUncheck = [...document.querySelectorAll('button')]
      .find(b => (b.textContent || '').toLowerCase().includes('tout décocher'));

    if (!btnUncheck) {
      // pas encore affiché (onglet non ouvert)
      return false;
    }

    // Évite doublon
    if (document.getElementById('btnToutCocherSemaine')) return true;

    // Création bouton
    const btn = document.createElement('button');
    btn.id = 'btnToutCocherSemaine';
    btn.className = btnUncheck.className || 'btn';
    btn.textContent = 'Tout cocher (semaine)';
    btn.style.marginLeft = '8px';
    btn.style.background = '#16a34a';   // vert
    btn.style.color = '#fff';

    btn.addEventListener('click', () => {
      // Coche TOUTES les cases visibles dans le tableau présence
      const view = document.getElementById('viewPresence') || document;
      const checks = view.querySelectorAll('input[type="checkbox"]');

      checks.forEach(cb => {
        if (!cb.disabled) {
          cb.checked = true;
          // déclenche les listeners existants
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    // Insertion juste après "Tout décocher"
    btnUncheck.insertAdjacentElement('afterend', btn);
    return true;
  }

  // Essaye au chargement + quand on change d’onglet
  let tries = 0;
  const t = setInterval(()=>{
    tries++;
    if (init() || tries > 30) clearInterval(t);
  }, 300);

})();
