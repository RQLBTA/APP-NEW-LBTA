
// Congés opérateurs - external script (CSP safe)
(function(){
  var SHARED = window.LBTA_SHARED || {};
  var KEY=(SHARED.STORAGE_KEYS && SHARED.STORAGE_KEYS.conges) || 'lbta_conges_v3';

  function get(id){ return document.getElementById(id); }
  function getAll(){
    if (typeof SHARED.readJson === 'function') return SHARED.readJson(localStorage, KEY, []);
    try{ return JSON.parse(localStorage.getItem(KEY)||'[]'); }catch(e){ return []; }
  }

  function areSameEntry(a,b){
    if(!a||!b) return false;
    var sameId = (a.nom||'').toUpperCase() === (b.nom||'').toUpperCase()
              && (a.prenom||'').toUpperCase() === (b.prenom||'').toUpperCase()
              && (a.debut||'') === (b.debut||'')
              && (a.fin||'') === (b.fin||'');
    if(!sameId) return false;
    // Photo presence considered equal if both present or both absent
    var pA = !!a.photo, pB = !!b.photo;
    if(pA !== pB) return false;
    // If both have photo, also compare approximate size (length) to avoid tiny diffs
    if(pA && pB){
      var la = a.photo ? a.photo.length : 0;
      var lb = b.photo ? b.photo.length : 0;
      var diff = Math.abs(la - lb);
      if(diff > 64) return false; // allow tiny base64 length jitter
    }
    return true;
  }
  function cleanupDuplicates(list){
    if(!list || !list.length) return list;
    var seen=[]; var out=[];
    outer: for(var i=0;i<list.length;i++){
      var it=list[i];
      for(var j=0;j<seen.length;j++){
        if(areSameEntry(it, seen[j])){ continue outer; }
      }
      seen.push(it); out.push(it);
    }
    return out;
  }

  function setAll(list){
    try{
      if (typeof SHARED.writeJson === 'function') SHARED.writeJson(localStorage, KEY, list);
      else localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    }catch(e){
      console.error('localStorage setItem failed', e);
      var errEl=document.getElementById('cg_err'); if(errEl){ errEl.textContent='Stockage plein : photo trop lourde. Réduisez la taille de la photo et réessayez.'; }
      return false;
    }
  }

  function saveDataUrl(dataUrl, filename){
    try{
      if(dataUrl && dataUrl.startsWith('data:')){
        var parts = dataUrl.split(',');
        var meta = parts[0]; var base64 = parts[1];
        var mime = (meta.match(/data:([^;]+);/)||[])[1] || 'application/octet-stream';
        var bin = atob(base64); var len = bin.length; var arr = new Uint8Array(len);
        for(var i=0;i<len;i++) arr[i] = bin.charCodeAt(i);
        var blob = new Blob([arr], {type: mime});
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a'); a.href=url; a.download=filename||'feuille_conge.jpg';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
        return;
      }
      var a=document.createElement('a'); a.href=dataUrl; a.download=filename||'feuille_conge.jpg'; document.body.appendChild(a); a.click(); a.remove();
    }catch(e){
      console.error('download fail', e);
      alert('Téléchargement impossible dans ce navigateur.');
    }
  }

  function showModalWithImage(dataUrl){
    var modal=document.getElementById('imgModal'); if(!modal) return;
    var img=modal.querySelector('img');
    if(!img){
      img=document.createElement('img');
      img.style.maxWidth='95vw'; img.style.maxHeight='85vh';
      modal.appendChild(img);
    }
    img.src=dataUrl;
    modal.style.display='block';
    modal.classList.remove('hidden');
  }
  function hideModal(){
    var modal=document.getElementById('imgModal'); if(!modal) return;
    modal.style.display='none'; modal.classList.add('hidden');
  }
  (function(){
    var modal=document.getElementById('imgModal');
    if(modal && !modal.dataset.bound){
      modal.dataset.bound='1';
      modal.addEventListener('click', function(e){
        var t=e.target;
        if(t===modal || (t && t.matches && (t.matches('[data-close]') || t.matches('.close')))){ hideModal(); }
      });
      document.addEventListener('keydown', function(e){ if(e.key==='Escape') hideModal(); });
    }
  })();

  
  // Compress image to JPEG with max dimensions to fit localStorage limits
  function loadImageFromDataUrl(dataUrl){
    return new Promise(function(resolve,reject){
      try{
        var img=new Image();
        img.onload=function(){ resolve(img); };
        img.onerror=reject;
        img.src=dataUrl;
      }catch(e){ reject(e); }
    });
  }
  async function compressImageFile(file, maxW, maxH, quality){
    maxW = maxW || 1600; maxH = maxH || 1600; quality = (quality!=null)?quality:0.72;
    // Read as dataURL first
    var original = await fileToDataUrl(file);
    try{
      var img = await loadImageFromDataUrl(original);
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      var scale = Math.min(1, maxW / w, maxH / h);
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, cw, ch);
      // Always encode JPEG to shrink size drastically
      var out = canvas.toDataURL('image/jpeg', quality);
      return out;
    }catch(e){
      console.warn('compress failed, returning original', e);
      return original;
    }
  }
function fileToDataUrl(file){
    return new Promise(function(resolve,reject){
      try{
        var r=new FileReader();
        r.onload=function(){ resolve(r.result); };
        r.onerror=function(e){ reject(e); };
        r.readAsDataURL(file);
      }catch(e){ reject(e); }
    });
  }
  function render(){
    // Deduplicate view by composite key (avoid visual duplicates)
    var wrap=get('cg_archive'); if(!wrap) return;
    var list=getAll();
    if(list && list.length){
      var seen = {};
      var unique = [];
      for(var i=0;i<list.length;i++){
        var it=list[i];
        var hasPhoto = it.photo ? 1 : 0;
        var created = (it.created_at||'').split('.')[0]; // round to second
        var k = (it.nom+'|'+it.prenom+'|'+it.debut+'|'+it.fin+'|'+hasPhoto+'|'+created).toUpperCase();
        if(!seen[k]){ seen[k]=1; unique.push(it); }
      }
      list = unique;
    }
    if(!list.length){ wrap.innerHTML='<span class="small">Aucun congé saisi.</span>'; return; }
    var html=list.map(function(it){
      var sd=new Date(it.debut).toLocaleDateString();
      var ed=new Date(it.fin).toLocaleDateString();
      var img = it.photo ? '<img src="'+it.photo+'" alt="Feuille" style="max-width:180px;border-radius:.6rem;border:1px solid #334155">' : '<span class="small">Pas de photo</span>';
      return '<div class="content card" style="display:grid;grid-template-columns:1fr auto;gap:.6rem;align-items:center">'
           +  '<div><div class="row" style="justify-content:space-between"><strong>'+it.nom.toUpperCase()+' '+it.prenom+'</strong><span class="badge">'+sd+' → '+ed+'</span></div>'
           +  '<div class="small">Saisi le '+ new Date(it.created_at).toLocaleString() +'</div></div>'
           +  '<div class="row" style="gap:.6rem;align-items:center">'+img
           +    '<button class="btn" data-view="'+it.id+'">Voir</button>'
           +    '<button class="btn" data-dl="'+it.id+'">Télécharger</button>'
           +    '<button class="btn danger" data-del="'+it.id+'">Supprimer</button>'
           +  '</div></div>';
    }).join('');
    wrap.innerHTML=html;
    // actions
    var dels=wrap.querySelectorAll('button[data-del]');
    for(var i=0;i<dels.length;i++){ dels[i].onclick=function(){
      var id=this.getAttribute('data-del');
      var list=getAll().filter(function(x){ return x.id!==id; }); setAll(list); render();
    };}
    var views=wrap.querySelectorAll('button[data-view]');
    for(var j=0;j<views.length;j++){ views[j].onclick=function(){
      var id=this.getAttribute('data-view'); var it=getAll().find(function(x){return x.id===id;});
      if(!it || !it.photo){ alert('Aucune photo.'); return; }
      showModalWithImage(it.photo);
    };}
    var dls=wrap.querySelectorAll('button[data-dl]');
    for(var k=0;k<dls.length;k++){ dls[k].onclick=function(){
      var id=this.getAttribute('data-dl'); var it=getAll().find(function(x){return x.id===id;}); if(!it || !it.photo){ alert('Aucune photo.'); return; }
      var name=(it.nom.toUpperCase()+'_'+it.prenom+'_'+it.debut+'_au_'+it.fin+'.jpg').replace(/\s+/g,'_');
      saveDataUrl(it.photo, name);
    };}
  }

  async function add(){
    var err=get('cg_err'); if(err) err.textContent='';
    var nom=(get('cg_nom') && get('cg_nom').value || '').trim();
    var prenom=(get('cg_prenom') && get('cg_prenom').value || '').trim();
    var debut=(get('cg_debut') && get('cg_debut').value || '');
    var fin=(get('cg_fin') && get('cg_fin').value || '');
    if(!nom || !prenom){ if(err) err.textContent='Veuillez renseigner le nom et le prénom.'; return; }
    if(!debut || !fin){ if(err) err.textContent='Veuillez renseigner les dates.'; return; }
    // Robust date parsing
    var d1=null, d2=null;
    var d1El=get('cg_debut'), d2El=get('cg_fin');
    if(d1El && 'valueAsDate' in d1El && d1El.valueAsDate) d1=d1El.valueAsDate; else d1=new Date(debut);
    if(d2El && 'valueAsDate' in d2El && d2El.valueAsDate) d2=d2El.valueAsDate; else d2=new Date(fin);
    if(!d1 || !d2 || isNaN(d1.getTime()) || isNaN(d2.getTime()) || d2.getTime()<d1.getTime()){
      if(err) err.textContent='La date de fin doit être après le début.'; return;
    }
    var photo=null; var f=get('cg_photo');
    if(f && f.files && f.files[0]){
      try{ photo = await compressImageFile(f.files[0], 1600, 1600, 0.72); }
      catch(e){ try{ photo=await fileToDataUrl(f.files[0]); }catch(_e){} }
    }
    var rec={ id: 'id_'+Date.now()+Math.random().toString(16).slice(2), nom:nom, prenom:prenom, debut:debut, fin:fin, photo:photo, created_at:new Date().toISOString() };
    var list=getAll();
    var skipAdd = false;
    for(var i=0;i<list.length;i++){ if(areSameEntry(list[i], rec)){ skipAdd=true; break; } }
    if(!skipAdd){ list.unshift(rec); }
    list = cleanupDuplicates(list);
    if(setAll(list)){
      var ids=['cg_nom','cg_prenom','cg_debut','cg_fin','cg_photo'];
      for(var i=0;i<ids.length;i++){ var el=get(ids[i]); if(el) el.value=''; }
      render();
    } else {
      // On storage failure, remove the last push to keep RAM consistent
      list.shift();
    }
  }

  // Bind safely after DOM ready and also via delegation
  function bind(){
    var btn=get('cg_add'); if(btn && !btn.dataset.bound){ btn.dataset.bound='1'; btn.addEventListener('click', function(ev){ ev.preventDefault(); add(); }); }
  }
  document.addEventListener('DOMContentLoaded', function(){ bind(); render(); });
  document.addEventListener('click', function(e){ if(e.target && e.target.id==='cg_add'){ e.preventDefault(); add(); } });
  setInterval(bind, 800); // re-bind guard in case of DOM updates
})();
