/* Formato ligero para las respuestas del foro (sin HTML; todo se construye con nodos DOM).
 *  **negrita**  *cursiva*  ## Título  - lista  1. numerada  > nota  | tabla |  https://enlaces
 *  Los saltos de línea simples y las sangrías se respetan.
 *  Este mismo código se copia en alumnos/admin/index.html (scripts/sync-md-foro.js). */
function mdForo(texto){
  var raiz=document.createElement('div');raiz.className='md';
  var L=String(texto==null?'':texto).replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n');
  function el(t,c){var e=document.createElement(t);if(c)e.className=c;return e;}
  function inline(padre,s){
    var re=/(\*\*([^*]+?)\*\*|\*([^*\s][^*]*?)\*|(https?:\/\/[^\s<>"')]+[^\s<>"').,;:!?]))/g,i=0,m;
    while((m=re.exec(s))){
      if(m.index>i)padre.appendChild(document.createTextNode(s.slice(i,m.index)));
      if(m[2]!==undefined){var b=el('strong');inline(b,m[2]);padre.appendChild(b);}
      else if(m[3]!==undefined){var c=el('em');c.textContent=m[3];padre.appendChild(c);}
      else{var a=el('a');a.href=m[4];a.target='_blank';a.rel='noopener noreferrer';a.textContent=m[4];padre.appendChild(a);}
      i=re.lastIndex;
    }
    if(i<s.length)padre.appendChild(document.createTextNode(s.slice(i)));
  }
  function sangria(n){return n>0?'padding-left:'+(n*0.45)+'em':'';}
  var i=0,n=L.length;
  function esLista(s){return /^\s*[-•]\s+\S/.test(s);}
  function esNum(s){return /^\s*\d+[.)]\s+\S/.test(s);}
  function esTabla(s){return /^\s*\|.*\|\s*$/.test(s);}
  function esEspecial(s){return /^\s*##\s+\S/.test(s)||/^\s*>/.test(s)||esLista(s)||esNum(s)||esTabla(s);}
  while(i<n){
    var s=L[i];
    if(!s.trim()){i++;continue;}
    var mh=/^\s*##\s+(.*)$/.exec(s);
    if(mh){var h=el('h4');inline(h,mh[1].trim());raiz.appendChild(h);i++;continue;}
    if(/^\s*>/.test(s)){var q=el('div','nota'),pp=[];
      while(i<n&&/^\s*>/.test(L[i])){pp.push(L[i].replace(/^\s*>\s?/,''));i++;}
      pp.forEach(function(t,k){if(k)q.appendChild(el('br'));inline(q,t);});raiz.appendChild(q);continue;}
    if(esLista(s)||esNum(s)){var ord=esNum(s),ul=el(ord?'ol':'ul');
      while(i<n&&(ord?esNum(L[i]):esLista(L[i]))){
        var li=el('li'),ind=/^\s*/.exec(L[i])[0].length;if(ind>=2)li.style.marginLeft=(ind*0.45)+'em';
        inline(li,L[i].replace(ord?/^\s*\d+[.)]\s+/:/^\s*[-•]\s+/,''));ul.appendChild(li);i++;}
      raiz.appendChild(ul);continue;}
    if(esTabla(s)){var filas=[];
      while(i<n&&esTabla(L[i])){filas.push(L[i].trim().replace(/^\||\|$/g,'').split('|').map(function(c){return c.trim();}));i++;}
      var sep=filas.length>1&&filas[1].every(function(c){return /^:?-{2,}:?$/.test(c);});
      var tb=el('table'),cab=sep?filas.shift():null;if(sep)filas.shift();
      if(cab){var tr0=el('tr');cab.forEach(function(c){var th=el('th');inline(th,c);tr0.appendChild(th);});var th0=el('thead');th0.appendChild(tr0);tb.appendChild(th0);}
      var tbo=el('tbody');filas.forEach(function(f){var tr=el('tr');f.forEach(function(c){var td=el('td');inline(td,c);tr.appendChild(td);});tbo.appendChild(tr);});
      tb.appendChild(tbo);var w=el('div','tabla');w.appendChild(tb);raiz.appendChild(w);continue;}
    var p=el('p'),ind0=/^\s*/.exec(s)[0].length,primera=true;
    while(i<n&&L[i].trim()&&(primera||!esEspecial(L[i]))){
      if(!primera)p.appendChild(el('br'));
      var ind=/^\s*/.exec(L[i])[0].length;
      if(ind>0&&!primera){var sp=el('span');sp.style.cssText=sangria(ind);sp.style.display='inline-block';inline(sp,L[i].trim());p.appendChild(sp);}
      else inline(p,L[i].trim());
      primera=false;i++;}
    if(ind0>0)p.style.cssText=sangria(ind0);
    raiz.appendChild(p);
  }
  return raiz;
}
