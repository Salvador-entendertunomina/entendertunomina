/* Foro: respuestas con formato visual (sin asteriscos). Se guarda como HTML limpio con la marca <!--rico-->.
 * Los textos antiguos (sin marca) se muestran como texto con párrafos.
 * foroLimpiar(html) -> DOM seguro (lista blanca) · foroMostrar(texto) -> nodo · foroEditor(texto) -> {el, valor()} */
function foroLimpiar(html){
  var src=document.createElement('div');src.innerHTML=html;
  var OK={P:'p',BR:'br',STRONG:'strong',B:'strong',EM:'em',I:'em',H1:'h4',H2:'h4',H3:'h4',H4:'h4',UL:'ul',OL:'ol',LI:'li',BLOCKQUOTE:'blockquote',TABLE:'table',THEAD:'thead',TBODY:'tbody',TR:'tr',TH:'th',TD:'td'};
  var DESCARTA={SCRIPT:1,STYLE:1,IFRAME:1,OBJECT:1,EMBED:1,TEMPLATE:1};
  function copia(n,dest){
    for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){dest.appendChild(document.createTextNode(c.nodeValue));continue;}
      if(c.nodeType!==1||DESCARTA[c.tagName])continue;
      var t=c.tagName,tag=OK[t];
      if(t==='DIV'){tag='p';}
      if(t==='A'){var h=c.getAttribute('href')||'';if(/^https?:\/\//i.test(h)){var a=document.createElement('a');a.href=h;a.target='_blank';a.rel='noopener noreferrer';copia(c,a);dest.appendChild(a);}else copia(c,dest);continue;}
      if(!tag){copia(c,dest);continue;}   // etiqueta no permitida: se conserva solo el texto
      var e=document.createElement(tag);
      if((tag==='th'||tag==='td')&&c.getAttribute('colspan')){}
      if(tag!=='br')copia(c,e);
      dest.appendChild(e);
    }
  }
  var out=document.createElement('div');copia(src,out);return out;
}
function foroMostrar(texto){
  var t=String(texto==null?'':texto),raiz=document.createElement('div');raiz.className='md';
  if(t.indexOf('<!--rico-->')===0){var l=foroLimpiar(t.slice(11));while(l.firstChild)raiz.appendChild(l.firstChild);
    raiz.querySelectorAll('table').forEach(function(tb){var w=document.createElement('div');w.className='tabla';tb.parentNode.insertBefore(w,tb);w.appendChild(tb);});
    return raiz;}
  t.replace(/\r\n?/g,'\n').split(/\n\s*\n/).forEach(function(par){if(!par.trim())return;var p=document.createElement('p');p.style.whiteSpace='pre-line';p.textContent=par.trim();raiz.appendChild(p);});
  return raiz;
}
function foroEditor(texto){
  function el(t,a){var e=document.createElement(t);Object.keys(a||{}).forEach(function(k){if(k==='text')e.textContent=a[k];else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),a[k]);else e.setAttribute(k,a[k]);});return e;}
  var wrap=el('div',{class:'ed'}),barra=el('div',{class:'tools'}),zona=el('div',{class:'ed-zona md',contenteditable:'true'});
  var t=String(texto||'');
  if(t.indexOf('<!--rico-->')===0){var l=foroLimpiar(t.slice(11));while(l.firstChild)zona.appendChild(l.firstChild);}
  else{foroMostrar(t).childNodes.forEach(function(n){zona.appendChild(n.cloneNode(true));});}
  if(!zona.firstChild)zona.appendChild(el('p')).appendChild(el('br'));
  function cmd(c,v){zona.focus();document.execCommand(c,false,v||null);}
  function b(txt,tit,fn,st){var x=el('button',{type:'button',title:tit,text:txt,style:st||'',onmousedown:function(e){e.preventDefault();},onclick:fn});barra.appendChild(x);return x;}
  function enBloque(tag){var s=window.getSelection();var n=s.anchorNode;while(n&&n!==zona){if(n.nodeType===1&&n.tagName===tag)return n;n=n.parentNode;}return null;}
  b('N','Negrita',function(){cmd('bold');},'font-weight:700');
  b('C','Cursiva',function(){cmd('italic');},'font-style:italic');
  b('Título','Título de sección (púlsalo otra vez para volver a texto normal)',function(){cmd('formatBlock',enBloque('H4')?'P':'H4');});
  b('• Lista','Lista con viñetas',function(){cmd('insertUnorderedList');});
  b('1. Lista','Lista numerada',function(){cmd('insertOrderedList');});
  b('→ Sangría','Mover a la derecha (dentro de una lista crea un subnivel)',function(){cmd('indent');});
  b('← Quitar','Mover a la izquierda',function(){cmd('outdent');});
  b('Nota','Cuadro destacado (púlsalo otra vez para quitarlo)',function(){cmd('formatBlock',enBloque('BLOCKQUOTE')?'P':'BLOCKQUOTE');});
  b('Tabla','Insertar tabla de 2 columnas',function(){cmd('insertHTML','<table><thead><tr><th>Concepto</th><th>Valor</th></tr></thead><tbody><tr><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p><br></p>');});
  b('+ Fila','Añadir una fila debajo de la que estás',function(){var td=enBloque('TD')||enBloque('TH');if(!td)return;var tr=td.parentNode,n=tr.cloneNode(true);n.querySelectorAll('th,td').forEach(function(c){c.textContent='\u00a0';});tr.parentNode.tagName==='THEAD'?tr.parentNode.nextSibling.insertBefore(n,tr.parentNode.nextSibling.firstChild):tr.parentNode.insertBefore(n,tr.nextSibling);});
  b('Enlace','Convertir el texto seleccionado en enlace',function(){var u=prompt('Dirección web (https://…)');if(u&&/^https?:\/\//i.test(u))cmd('createLink',u);});
  b('Sin formato','Quitar el formato del texto seleccionado',function(){cmd('removeFormat');cmd('formatBlock','P');});
  zona.addEventListener('paste',function(e){e.preventDefault();var h=(e.clipboardData||window.clipboardData).getData('text/html'),p=(e.clipboardData||window.clipboardData).getData('text/plain');
    if(h){var l=foroLimpiar(h),d=document.createElement('div');d.appendChild(l);document.execCommand('insertHTML',false,d.innerHTML);}
    else document.execCommand('insertText',false,p);});
  zona.addEventListener('keydown',function(e){if(e.key==='Tab'){var c=enBloque('LI');if(c){e.preventDefault();cmd(e.shiftKey?'outdent':'indent');}else if(!enBloque('TD')&&!enBloque('TH')){e.preventDefault();cmd(e.shiftKey?'outdent':'indent');}}});
  try{document.execCommand('defaultParagraphSeparator',false,'p');}catch(x){}
  wrap.appendChild(barra);wrap.appendChild(zona);
  return {el:wrap,valor:function(){var l=foroLimpiar(zona.innerHTML);
    l.querySelectorAll('p').forEach(function(p){if(!p.textContent.trim()&&!p.querySelector('br,img'))p.remove();});
    var h=l.innerHTML.trim();return h?'<!--rico-->'+h:'';}};
}
