#!/usr/bin/env node
/*
 * Portal del alumno: genera una página cifrada (AES-256-GCM, clave derivada
 * con PBKDF2) en /alumnos/<token>/index.html.
 *
 *  - El contenido NUNCA se guarda en claro en el repositorio (que es público).
 *  - Solo entra quien tenga el enlace (token) Y la contraseña.
 *
 * Uso:
 *   node scripts/build-alumnos.js crear   <contenido.html> --nombre "Ana" --password "xxx" [--token abc123]
 *   node scripts/build-alumnos.js extraer <token> --password "xxx" [> contenido.html]
 *
 * "crear" con un --token existente actualiza esa página (mismo enlace).
 * Para editar: "extraer", cambia el HTML, y "crear" otra vez con el mismo --token.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'alumnos');
const ITER = 250000;

function arg(name) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 ? process.argv[i + 1] : undefined;
}
function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(password, salt, ITER, 32, 'sha256');
}
function encrypt(plain, password) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', deriveKey(password, salt), iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  // Web Crypto espera el tag de autenticación al final del texto cifrado
  return {
    s: salt.toString('base64'),
    i: iv.toString('base64'),
    d: Buffer.concat([ct, c.getAuthTag()]).toString('base64'),
    n: ITER,
  };
}
function decrypt(p, password) {
  const salt = Buffer.from(p.s, 'base64');
  const iv = Buffer.from(p.i, 'base64');
  const all = Buffer.from(p.d, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', deriveKey(password, salt), iv);
  d.setAuthTag(all.subarray(all.length - 16));
  return Buffer.concat([d.update(all.subarray(0, all.length - 16)), d.final()]).toString('utf8');
}
const MD_FORO = fs.readFileSync(path.join(__dirname, 'foro-rico.js'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function shell(nombre, payload) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow, noarchive">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32">
<title>Portal del alumno — EntenderTuNomina</title>
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
  :root{--ink:#182B3A;--ink-soft:#3E5164;--paper:#E9E7DE;--paper-deep:#DFDCCF;--card:#FBFAF6;--ledger:#2F5D50;--ledger-deep:#20463B;--gold:#C79A45;--brick:#AE4A30;--line:rgba(24,43,58,0.14);--shadow:0 18px 40px -20px rgba(24,43,58,0.35);}
  *{box-sizing:border-box;}
  body{margin:0;background:var(--paper);color:var(--ink);font-family:'IBM Plex Sans',sans-serif;line-height:1.6;-webkit-font-smoothing:antialiased;min-height:100vh;}
  h1,h2,h3{font-family:'Fraunces',serif;margin:0 0 .4em;letter-spacing:-0.01em;}
  .mono{font-family:'IBM Plex Mono',monospace;}
  header{background:rgba(31,54,77,0.96);border-bottom:1px solid rgba(255,255,255,.12);}
  .nav{display:flex;align-items:center;justify-content:space-between;padding:16px 28px;max-width:960px;margin:0 auto;}
  .brand{font-family:'Fraunces',serif;font-weight:600;font-size:1.1rem;color:#F3F1E8;text-decoration:none;display:flex;align-items:baseline;gap:.5em;}
  .tag{font-family:'IBM Plex Mono',monospace;font-size:.62rem;color:var(--gold);letter-spacing:.14em;font-weight:600;border:1px solid var(--gold);padding:2px 6px;border-radius:3px;}
  main{max-width:960px;margin:0 auto;padding:48px 28px 80px;}
  .btn{font-family:inherit;font-weight:600;font-size:.9rem;padding:11px 22px;border-radius:3px;border:1px solid transparent;background:var(--ledger);color:#fff;cursor:pointer;text-decoration:none;display:inline-block;}
  .btn:hover{background:var(--ledger-deep);}
  .btn-ghost{background:transparent;border-color:var(--ink);color:var(--ink);}
  .btn-ghost:hover{background:var(--ink);color:var(--paper);}
  /* Acceso */
  #gate{max-width:420px;margin:56px auto 0;background:var(--card);border:1px solid var(--line);border-radius:6px;box-shadow:var(--shadow);padding:32px;}
  #gate h1{font-size:1.6rem;} #gate p{color:var(--ink-soft);font-size:.94rem;margin:0 0 18px;}
  #gate input{width:100%;padding:11px 12px;font:inherit;border:1px solid var(--line);border-radius:3px;background:#fff;margin-bottom:14px;}
  #gate input:focus{outline:2px solid var(--ledger);border-color:transparent;}
  #err{color:var(--brick);font-size:.88rem;min-height:1.3em;margin:-4px 0 10px;}
  /* Contenido del alumno */
  #content{display:none;}
  #content .hello{margin-bottom:32px;} #content .hello h1{font-size:clamp(1.8rem,4vw,2.5rem);}
  #content .hello p{color:var(--ink-soft);max-width:60ch;}
  #content h2{font-size:1.5rem;margin-top:44px;padding-bottom:8px;border-bottom:1px solid var(--line);}
  #content h3{font-size:1.1rem;margin-top:22px;}
  #content a{color:var(--ledger);}
  #content a.btn{color:#fff;} #content a.btn-ghost{color:var(--ink);}
  #content .card{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:20px 24px;margin:14px 0;box-shadow:0 8px 24px -18px rgba(24,43,58,.3);}
  #content .card h3{margin-top:0;}
  #content .eyebrow{font-family:'IBM Plex Mono',monospace;font-size:.7rem;letter-spacing:.16em;text-transform:uppercase;color:var(--ledger);font-weight:600;}
  #content ul,#content ol{padding-left:1.2em;} #content li{margin:.3em 0;}
  #content .done{color:var(--ledger);} #content .pending{color:var(--ink-soft);}
  #content table{width:100%;border-collapse:collapse;font-size:.92rem;background:var(--card);border:1px solid var(--line);}
  #content th,#content td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);}
  #content th{background:var(--paper-deep);font-family:'IBM Plex Mono',monospace;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;}
  #content fieldset{border:1px solid var(--line);border-radius:4px;margin:0 0 14px;padding:12px 16px;background:#fff;}
  #content legend{font-family:'Fraunces',serif;font-weight:600;padding:0 6px;}
  #content fieldset label{display:block;padding:5px 0;cursor:pointer;font-size:.95rem;}
  #content fieldset input[type=checkbox]{margin-right:8px;accent-color:var(--ledger);}
  #content .campo{display:block;margin:16px 0;font-weight:600;font-size:.92rem;}
  #content .campo input,#content .campo textarea{display:block;width:100%;margin-top:6px;padding:10px 12px;font:inherit;font-weight:400;border:1px solid var(--line);border-radius:3px;background:#fff;}
  #content .msg{min-height:1.3em;margin:12px 0 0;font-size:.92rem;} #content .msg.ok{color:var(--ledger);} #content .msg.ko{color:var(--brick);}
  /* Pestañas */
  .tabs{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--line);margin:0 0 28px;-webkit-overflow-scrolling:touch;}
  .tabs button{flex:0 0 auto;font:inherit;font-size:.92rem;font-weight:600;color:var(--ink-soft);background:none;border:none;border-bottom:3px solid transparent;padding:12px 16px;cursor:pointer;white-space:nowrap;}
  .tabs button:hover{color:var(--ink);} .tabs button.on{color:var(--ledger);border-bottom-color:var(--ledger);}
  /* Calendario */
  .cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}
  .cal-head h3{margin:0;text-transform:capitalize;font-size:1.3rem;}
  .cal-nav button{font:inherit;font-size:1.1rem;background:var(--card);border:1px solid var(--line);border-radius:3px;width:38px;height:36px;cursor:pointer;margin-left:6px;}
  .cal-nav button:hover{background:var(--paper-deep);}
  .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;}
  .cal-dow{font-family:'IBM Plex Mono',monospace;font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft);text-align:center;padding:4px 0;}
  .cal-day{min-height:62px;background:var(--card);border:1px solid var(--line);border-radius:4px;padding:6px;font-size:.85rem;text-align:left;font-family:inherit;color:var(--ink);}
  .cal-day.out{background:transparent;border-color:transparent;color:rgba(24,43,58,.3);}
  .cal-day.hoy{outline:2px solid var(--gold);outline-offset:-2px;}
  .cal-day.has{cursor:pointer;background:#fff;border-color:var(--ledger);} .cal-day.has:hover{background:#f1f6f3;}
  .cal-dot{display:block;margin-top:4px;font-size:.68rem;line-height:1.2;border-radius:3px;padding:2px 4px;background:var(--ledger);color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .cal-dot.hecha{background:#8aa39b;} .cal-dot.provisional{background:var(--gold);color:var(--ink);}
  #cal-detalle .card{margin-top:18px;}
  .leyenda{display:flex;gap:16px;flex-wrap:wrap;font-size:.8rem;color:var(--ink-soft);margin-top:12px;}
  .leyenda i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:baseline;}
  @media(max-width:560px){.cal-day{min-height:48px;padding:4px;font-size:.78rem;}.cal-dot{font-size:0;padding:0;height:6px;}}
  /* Elegir temas */
  .temas{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:14px 0 6px;}
  .tema{position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-height:68px;padding:10px 12px;background:#fff;border:1px solid var(--line);border-radius:6px;font-size:.9rem;font-weight:600;cursor:pointer;line-height:1.25;transition:background .12s,border-color .12s;}
  .tema input{position:absolute;opacity:0;pointer-events:none;}
  .tema:hover{border-color:var(--ledger);} .tema.on{background:var(--ledger);border-color:var(--ledger);color:#fff;}
  .tema.off{opacity:.45;cursor:not-allowed;}
  .contador{font-size:.84rem;color:var(--ink-soft);margin:0 0 18px;}
  #content form.solicitud{max-width:640px;}
  /* Preguntas y respuestas */
  #content details.qa{background:var(--card);border:1px solid var(--line);border-radius:6px;margin:10px 0;}
  #content details.qa summary{cursor:pointer;list-style:none;padding:14px 18px;font-weight:600;display:flex;gap:12px;align-items:flex-start;justify-content:space-between;}
  #content details.qa summary::-webkit-details-marker{display:none;}
  #content details.qa summary::after{content:'+';font-size:1.3rem;line-height:1;color:var(--ledger);}
  #content details.qa[open] summary::after{content:'–';}
  #content details.qa .resp{padding:0 18px 16px;color:var(--ink);} #content details.qa .resp p{margin:.5em 0;}
  #content details.qa .meta{font-family:'IBM Plex Mono',monospace;font-size:.7rem;letter-spacing:.06em;color:var(--ink-soft);}
  #content .md blockquote{background:#F6EEDD;border-left:3px solid var(--gold);padding:8px 12px;margin:.7em 0;border-radius:3px;} #content .md h4{font-family:'Fraunces',serif;font-size:1.05rem;margin:1.1em 0 .3em;color:var(--ledger-deep);}
  #content .md p{margin:.5em 0;} #content .md ul,#content .md ol{margin:.4em 0 .6em;padding-left:1.4em;} #content .md li{margin:.2em 0;}
  #content .md .nota{background:#F6EEDD;border-left:3px solid var(--gold);padding:8px 12px;margin:.7em 0;border-radius:3px;}
  #content .md .tabla{overflow-x:auto;margin:.6em 0;} #content .md table{font-size:.9rem;} #content .md th{background:var(--paper-deep);}
  #content .md a{color:var(--ledger);word-break:break-all;}
  #content .qa-vacio{color:var(--ink-soft);font-style:italic;}
  #content .qa-tag{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;background:var(--gold);color:var(--ink);border-radius:3px;padding:2px 6px;margin-right:8px;vertical-align:middle;}
  .foot{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);font-size:.84rem;color:var(--ink-soft);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;}
  /* Diseño "Cuaderno": claro, redondeado, barra azul y saludo compacto */
  :root{--ink:#1F2A33;--ink-soft:#56636E;--paper:#F6F3EC;--paper-deep:#ECE7DA;--card:#FFFFFF;--ledger:#2F5D50;--ledger-deep:#20463B;--gold:#C79A45;--line:rgba(31,42,51,.10);}
  header{background:rgba(31,54,77,0.96);}
  main{padding-top:24px;}
  #content .hello{background:linear-gradient(135deg,#20463B,#2F5D50);color:#fff;margin:0 0 22px;padding:22px 28px 24px;border-radius:6px;}
  #content .hello h1{color:#fff;font-size:clamp(1.6rem,4vw,2.1rem);margin-bottom:.15em;} #content .hello p{color:#D8EFE6;margin:.3em 0 0;font-size:.95rem;} #content .hello .eyebrow{color:#F0C46A;}
  .tabs{border:0;gap:8px;margin-bottom:24px;} .tabs button{background:#fff;border:1px solid var(--line);border-radius:4px;padding:9px 18px;color:var(--ink-soft);}
  .tabs button.on{background:var(--ledger);color:#fff;border-color:var(--ledger);} .tabs button:hover{color:var(--ink);} .tabs button.on:hover{color:#fff;}
  #content h2{border:0;font-size:1.45rem;margin-top:32px;} #content section>h2:first-child{margin-top:8px;}
  #content .card{border-radius:6px;border:1px solid var(--line);box-shadow:0 2px 0 rgba(31,42,51,.04),0 12px 28px -20px rgba(31,42,51,.35);padding:22px 26px;}
  #content .eyebrow{color:var(--ledger);letter-spacing:.08em;}
  .btn{border-radius:4px;} #gate{border-radius:6px;} .cal-day{border-radius:4px;} .cal-day.has{border-color:var(--ledger);background:#E6EFEA;}
  .tema{border-radius:5px;} #content details.qa{border-radius:5px;}
</style>
</head>
<body>
<header><div class="nav"><a class="brand" href="/">EntenderTuNomina <span class="tag">ALUMNOS</span></a></div></header>
<main>
  <form id="gate" autocomplete="off">
    <h1>Portal del alumno</h1>
    <p>${esc(nombre ? 'Hola, ' + nombre + '. ' : '')}Introduce tu contraseña para ver tu plan de formación y materiales.</p>
    <input type="password" id="pw" placeholder="Contraseña" autocomplete="current-password" required autofocus>
    <div id="err" role="alert"></div>
    <button class="btn" type="submit" id="go">Entrar</button>
  </form>
  <div id="content"></div>
</main>
<script>
(function(){
  var P=${JSON.stringify(payload)};
  var key='alumno-pw:'+location.pathname;
  var gate=document.getElementById('gate'),content=document.getElementById('content'),
      err=document.getElementById('err'),pw=document.getElementById('pw'),go=document.getElementById('go');
  function b64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
  async function open(password){
    var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    var k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(P.s),iterations:P.n,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
    var plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(P.i)},k,b64(P.d));
    content.innerHTML=new TextDecoder().decode(plain)+
      '<div class="foot"><span>Contenido privado. Por favor, no compartas este enlace.</span><a href="#" id="salir">Cerrar sesión</a></div>';
    gate.style.display='none';content.style.display='block';
    content.querySelectorAll('form[data-solicitud]').forEach(wireForm);
    content.querySelectorAll('[data-respuestas]').forEach(loadRespuestas);
    initCalendar();initTabs();
    document.getElementById('salir').addEventListener('click',function(e){e.preventDefault();sessionStorage.removeItem(key);location.reload();});
  }
  var ENDPOINT='https://fzyaxwjeolelgyiceado.supabase.co/functions/v1/enviar-solicitud';
  function wireForm(form){
    var msg=form.querySelector('.msg'),btn=form.querySelector('button[type=submit]');
    var boxes=[].slice.call(form.querySelectorAll('input[name=tema]')),cont=form.querySelector('.contador'),MAX=3;
    function refresh(){
      var n=boxes.filter(function(i){return i.checked;}).length;
      boxes.forEach(function(i){var l=i.closest('.tema');l.classList.toggle('on',i.checked);l.classList.toggle('off',!i.checked&&n>=MAX);i.disabled=!i.checked&&n>=MAX;});
      if(cont)cont.textContent=n+' de '+MAX+' temas marcados';
    }
    boxes.forEach(function(i){i.addEventListener('change',refresh);});refresh();
    form.addEventListener('submit',async function(e){
      e.preventDefault();msg.className='msg';msg.textContent='';btn.disabled=true;
      var body={token:form.dataset.token,clave:form.dataset.clave,
        temas:boxes.filter(function(i){return i.checked;}).map(function(i){return i.value;}),
        otro_tema:'',preguntas:form.elements.preguntas.value};
      try{
        var r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        var j=await r.json().catch(function(){return {};});
        if(r.ok){msg.className='msg ok';msg.textContent='¡Enviado! Tu pregunta será respondida en el Foro.';form.reset();refresh();}
        else{msg.className='msg ko';msg.textContent=j.error||'No se pudo enviar. Inténtalo de nuevo.';}
      }catch(err){msg.className='msg ko';msg.textContent='Sin conexión. Inténtalo de nuevo.';}
      btn.disabled=false;
    });
  }
  ${MD_FORO}
  var RESP='https://fzyaxwjeolelgyiceado.supabase.co/functions/v1/respuestas-alumno';
  function qaItem(x){
    var d=document.createElement('details');d.className='qa';
    var sm=document.createElement('summary'),sp=document.createElement('span');
        sp.appendChild(document.createTextNode(x.pregunta));sm.appendChild(sp);d.appendChild(sm);
    var r=document.createElement('div');r.className='resp';
    r.appendChild(foroMostrar(x.publicada));
    if(x.etiqueta||x.published_at){var m=document.createElement('p');m.className='meta';
      var f=x.published_at?new Date(x.published_at):null,M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
      m.textContent=[x.etiqueta,f?'Respondida el '+f.getDate()+' '+M[f.getMonth()]:''].filter(Boolean).join(' · ');r.appendChild(m);}
    d.appendChild(r);return d;
  }
  async function loadRespuestas(box){
    function h3(t){var e=document.createElement('h3');e.textContent=t;return e;}
    function nota(t,c){var p=document.createElement('p');p.className=c||'qa-vacio';p.textContent=t;return p;}
    box.textContent='';box.appendChild(nota('Cargando…'));
    try{
      var r=await fetch(RESP,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:box.dataset.token,clave:box.dataset.clave})});
      var j=await r.json().catch(function(){return {};});
      if(!r.ok)throw new Error();
      var L=j.respuestas||j||[];if(!Array.isArray(L))L=[];
      box.textContent='';
      if(!L.length){box.appendChild(nota('Todavía no hay nada en el foro. Cuando responda a tus dudas, aparecerán aquí.'));return;}
      var todos=L.filter(function(x){return x.para_todos;}),mias=L.filter(function(x){return !x.para_todos;});
      if(todos.length){box.appendChild(h3('Preguntas comunes'));todos.forEach(function(x){box.appendChild(qaItem(x));});}
      if(mias.length){box.appendChild(h3('Mis preguntas'));mias.forEach(function(x){box.appendChild(qaItem(x));});}
    }catch(e){box.textContent='';box.appendChild(nota('No se pudieron cargar las respuestas. Recarga la página en un momento.'));}
  }
  function initTabs(){
    var secs=[].slice.call(content.querySelectorAll('[data-tab]'));if(!secs.length)return;
    var nav=document.createElement('div');nav.className='tabs';nav.setAttribute('role','tablist');
    function show(i){secs.forEach(function(x,k){x.style.display=k===i?'block':'none';});
      [].forEach.call(nav.children,function(b,k){b.classList.toggle('on',k===i);});
      try{history.replaceState(null,'','#'+encodeURIComponent(secs[i].dataset.tab));}catch(e){}window.scrollTo(0,0);}
    secs.forEach(function(x,i){var b=document.createElement('button');b.type='button';b.textContent=x.dataset.tab;b.setAttribute('role','tab');b.addEventListener('click',function(){show(i);});nav.appendChild(b);});
    content.insertBefore(nav,secs[0]);
    var h=decodeURIComponent(location.hash.slice(1)),i0=secs.findIndex(function(x){return x.dataset.tab===h;});
    show(i0>-1?i0:0);
  }
  var MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
  function initCalendar(){
    var box=content.querySelector('[data-calendario]'),js=content.querySelector('script[data-clases]');if(!box||!js)return;
    var clases=[];try{clases=JSON.parse(js.textContent);}catch(e){}
    var hoy=new Date();hoy=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate());
    function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
    var prox=clases.filter(function(c){return c.fecha>=iso(hoy)&&c.estado!=='hecha';}).sort(function(a,b){return a.fecha<b.fecha?-1:1;})[0];
    var ref=prox?new Date(prox.fecha+'T12:00:00'):hoy,y=ref.getFullYear(),m=ref.getMonth();
    box.innerHTML='<div class="cal-head"><h3></h3><div class="cal-nav"><button type="button" aria-label="Mes anterior">‹</button><button type="button" aria-label="Mes siguiente">›</button></div></div><div class="cal-grid"></div><div class="leyenda"><span><i style="background:var(--ledger)"></i>Clase confirmada</span><span><i style="background:var(--gold)"></i>Provisional</span><span><i style="background:#8aa39b"></i>Hecha</span></div><div id="cal-detalle"></div>';
    var title=box.querySelector('h3'),grid=box.querySelector('.cal-grid'),det=box.querySelector('#cal-detalle'),bt=box.querySelectorAll('.cal-nav button');
    function detalle(list){
      det.innerHTML='';
      list.forEach(function(c){var d=new Date(c.fecha+'T12:00:00'),card=document.createElement('div');card.className='card';
        var e=document.createElement('p');e.className='eyebrow';e.textContent=DIAS[(d.getDay()+6)%7]+' '+d.getDate()+' de '+MESES[d.getMonth()]+(c.hora?' · '+c.hora:'');
        var h=document.createElement('h3');h.textContent=c.titulo||'Clase';var t=document.createElement('p');t.textContent=c.detalle||'';
        card.appendChild(e);card.appendChild(h);card.appendChild(t);det.appendChild(card);});
    }
    function draw(){
      title.textContent=MESES[m]+' '+y;grid.innerHTML='';
      DIAS.forEach(function(n){var x=document.createElement('div');x.className='cal-dow';x.textContent=n.slice(0,3);grid.appendChild(x);});
      var first=new Date(y,m,1),off=(first.getDay()+6)%7,start=new Date(y,m,1-off);
      for(var k=0;k<42;k++){
        var d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+k);if(k>=35&&d.getMonth()!==m)break;
        var cs=clases.filter(function(c){return c.fecha===iso(d);});
        var cell=document.createElement(cs.length?'button':'div');if(cs.length)cell.type='button';
        cell.className='cal-day'+(d.getMonth()!==m?' out':'')+(iso(d)===iso(hoy)?' hoy':'')+(cs.length?' has':'');
        cell.appendChild(document.createTextNode(d.getDate()));
        cs.forEach(function(c){var dot=document.createElement('span');dot.className='cal-dot '+(c.estado||'');dot.textContent=(c.hora?c.hora.split('-')[0]+' ':'')+(c.titulo||'Clase');cell.appendChild(dot);});
        if(cs.length)(function(cs){cell.addEventListener('click',function(){detalle(cs);});})(cs);
        grid.appendChild(cell);
      }
    }
    bt[0].addEventListener('click',function(){m--;if(m<0){m=11;y--;}draw();});
    bt[1].addEventListener('click',function(){m++;if(m>11){m=0;y++;}draw();});
    draw();if(prox)detalle([prox]);
  }
  async function attempt(password,silent){
    try{ await open(password); sessionStorage.setItem(key,password); return true; }
    catch(e){ if(!silent) err.textContent='Contraseña incorrecta.'; return false; }
  }
  if(!window.crypto||!crypto.subtle){err.textContent='Tu navegador no es compatible. Prueba con uno actualizado.';}
  gate.addEventListener('submit',async function(e){
    e.preventDefault();err.textContent='';go.disabled=true;go.textContent='Comprobando…';
    await attempt(pw.value,false);go.disabled=false;go.textContent='Entrar';
  });
  var saved=sessionStorage.getItem(key)||localStorage.getItem(key); if(saved) attempt(saved,true);
})();
</script>
</body>
</html>
`;
}

const cmd = process.argv[2];
if (cmd === 'crear') {
  const file = process.argv[3];
  const nombre = arg('nombre') || '';
  const password = arg('password');
  if (!file || !password) { console.error('Uso: crear <contenido.html> --nombre "Ana" --password "xxx" [--token abc]'); process.exit(1); }
  if (password.length < 8) { console.error('La contraseña debe tener al menos 8 caracteres.'); process.exit(1); }
  const token = arg('token') || crypto.randomBytes(12).toString('hex');
  if (!/^[a-f0-9]{16,}$/.test(token)) { console.error('Token no válido (hex, mínimo 16 caracteres).'); process.exit(1); }
  let html = fs.readFileSync(file, 'utf8');
  html = html.split('__TOKEN__').join(token);
  if (html.includes('__CLAVE__')) html = html.split('__CLAVE__').join(crypto.randomBytes(16).toString('hex'));
  const km = html.match(/data-clave="([a-f0-9]{32})"/);
  const dir = path.join(OUT, token);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), shell(nombre, encrypt(html, password)));
  console.log('OK  https://www.entendertunomina.com/alumnos/' + token + '/');
  if (km) {
    const hash = crypto.createHash('sha256').update(km[1]).digest('hex');
    const q = (x) => x.replace(/'/g, "''");
    console.log('ALUMNO_SQL  insert into public.alumnos (token, nombre, clave_hash, password_acceso) values (\'' + token + '\', \'' + q(nombre) + '\', \'' + hash + '\', \'' + q(password) + '\') on conflict (token) do update set nombre = excluded.nombre, clave_hash = excluded.clave_hash, password_acceso = excluded.password_acceso;');
  }
} else if (cmd === 'extraer') {
  const token = process.argv[3];
  const password = arg('password');
  const f = path.join(OUT, token || '', 'index.html');
  if (!token || !password || !fs.existsSync(f)) { console.error('Uso: extraer <token> --password "xxx"'); process.exit(1); }
  const m = fs.readFileSync(f, 'utf8').match(/var P=(\{.*?\});\n/);
  try { process.stdout.write(decrypt(JSON.parse(m[1]), password)); }
  catch (e) { console.error('Contraseña incorrecta.'); process.exit(1); }
} else {
  console.error('Comandos: crear | extraer'); process.exit(1);
}
