// La luz, el 3D y el catálogo. La compra vive en compra.js (usa gridEl, renderGrid, img3d y Vista).
'use strict';
const WA='https://wa.me/5492214545088?text=', C=window.CATALOGO, F3=window.FICHAS3D;
const fmt=v=>v?'$\u00a0'+v.toLocaleString('es-AR'):'Consultar';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const raiz=document.documentElement, quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esDia=()=>raiz.classList.contains('dia');
const img3d=(id,l)=>`img/3d/${id}-${l||(esDia()?'dia':'luz')}.webp`;
const gridEl=document.getElementById('grid');

/* ── el interruptor: toda la página es de día (apagada) o de noche (prendida) ── */
const Luz={noche:esDia()?0:1,on:0,anim:0,oyentes:[]};
function moverLuz(noche,on,ms,parpadeo){
  cancelAnimationFrame(Luz.anim); const n0=Luz.noche,o0=Luz.on,t0=performance.now();
  const ley=t=>parpadeo?[[0,0],[.12,.8],[.2,.1],[.34,1],[.44,.35],[.62,.9],[1,1]].reduce((a,q,i,A)=>i&&t>=A[i-1][0]?A[i-1][1]+(q[1]-A[i-1][1])*Math.min(1,(t-A[i-1][0])/(q[0]-A[i-1][0])):a,0):t;
  const paso=t=>{ const k=ms?Math.min(1,Math.max(0,(t-t0)/ms)):1; Luz.noche=n0+(noche-n0)*k; Luz.on=on?Math.max(o0*(1-k),ley(k)):o0*(1-k);
    raiz.style.setProperty('--on',Luz.on.toFixed(3)); if(k<1) Luz.anim=requestAnimationFrame(paso); };
  if(ms) Luz.anim=requestAnimationFrame(paso); else paso(performance.now());
}
function prender(si){ raiz.classList.toggle('dia',!si); try{localStorage.setItem('10mil11:luz',si?'1':'0')}catch(_){}
  document.querySelectorAll('.llave').forEach(b=>{ b.setAttribute('aria-checked',String(si)); });
  const t=document.querySelector('.tirador'); t.setAttribute('aria-label',si?'Apagar la lámpara':'Prender la lámpara'); t.querySelector('span').textContent=si?'Tirá para apagarla':'Tirá para prenderla';
  moverLuz(si?1:0,si?1:0,quieto?0:si?1100:600,si); Luz.oyentes.forEach(f=>f()); }
document.querySelectorAll('.llave').forEach(b=>{ b.setAttribute('aria-checked',String(!esDia())); b.addEventListener('click',()=>prender(esDia())); });
if(esDia()){ const t=document.querySelector('.tirador'); t.setAttribute('aria-label','Prender la lámpara'); t.querySelector('span').textContent='Tirá para prenderla'; }
(()=>{ const t=document.querySelector('.tirador'); let y0=null,dy=0,arrastro=false;
  t.addEventListener('pointerdown',e=>{ y0=e.clientY; dy=0; arrastro=false; t.classList.remove('vuelve'); t.setPointerCapture(e.pointerId); });
  t.addEventListener('pointermove',e=>{ if(y0===null)return; dy=Math.max(0,Math.min(60,(e.clientY-y0)*.7)); if(dy>4)arrastro=true; t.style.setProperty('--tira',dy+'px'); });
  const fin=()=>{ if(y0===null)return; y0=null; t.classList.add('vuelve'); t.style.setProperty('--tira','0px'); if(arrastro&&dy>18) prender(esDia()); };
  t.addEventListener('pointerup',fin); t.addEventListener('pointercancel',fin);
  t.addEventListener('click',()=>{ if(arrastro){arrastro=false;return;} t.classList.remove('vuelve'); t.style.setProperty('--tira','26px'); setTimeout(()=>{t.classList.add('vuelve');t.style.setProperty('--tira','0px');},110); prender(esDia()); });
})();

/* ── una lámpara 3D viva en un lienzo ── */
const motor=import('./3d/lampara3d.js').then(m=>m.Lampara);
function viva(lienzo,{cada,cadena}={}){
  const o={L:null,anda:false,id:null}; let raf=0,t0=0,x0=null,ux=0,ut=0,cola=null;
  const listo=motor.then(K=>{ o.L=new K(lienzo,{dpr:Math.min(devicePixelRatio||1,innerWidth<760?1.6:2),cadena}); medir2(); if(cola) o.poner(cola); if(o.anda) arrancar(); });
  o.listo=listo;
  function medir2(){ const r=lienzo.getBoundingClientRect(); if(r.width&&o.L) o.L.tam(Math.round(r.width),Math.round(r.height)); }
  new ResizeObserver(()=>{ medir2(); if(o.L&&o.L.g&&!raf) cuadro(performance.now(),true); }).observe(lienzo);
  function cuadro(t,uno){ const dt=Math.min(.05,(t-t0)/1000||.016); t0=t; if(!uno) raf=requestAnimationFrame(cuadro);
    if(!o.L.g||!o.L.w)return; o.L.paso(quieto&&x0===null?0:dt,quieto?0:.13); o.L.luz(Luz.noche,Luz.on); o.L.dibujar(); if(cada) cada(o.L); }
  function arrancar(){ if(!raf&&o.L){ t0=performance.now(); raf=requestAnimationFrame(cuadro); } }
  o.andar=si=>{ o.anda=si; if(si) arrancar(); else { cancelAnimationFrame(raf); raf=0; } };
  o.poner=id=>{ o.id=id; if(!o.L){ cola=id; return; } o.L.poner(F3[id].f); o.L.vel=quieto?0:2.4; medir2(); };
  o.girar=v=>{ if(o.L) o.L.vel+=v; };
  lienzo.addEventListener('pointerdown',e=>{ if(!o.L)return; x0=ux=e.clientX; ut=e.timeStamp; o.L.agarrada=true; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove',e=>{ if(x0===null)return; const dt=Math.max(4,e.timeStamp-ut)/1000,dx=e.clientX-ux; ux=e.clientX; ut=e.timeStamp; o.L.vel=o.L.vel*.5+Math.max(-9,Math.min(9,dx*.009/dt))*.5; });
  const suelta=()=>{ if(x0!==null){ x0=null; o.L.agarrada=false; } };
  ['pointerup','pointercancel','lostpointercapture'].forEach(k=>lienzo.addEventListener(k,suelta));
  // apoyada y quieta: no sigue girando sola
  setInterval(()=>{ if(x0!==null&&performance.now()-ut>90) o.L.vel*=.4; },60);
  return o;
}

/* ── portada ── */
const PORTADA=['lampara-condesa-50cm-de-diametro-3-pisos','lampara-alegria-40cm-de-diametro-3-pisos','lampara-duquesa-40cm-de-diametro-2-pisos1','lampara-marina-50cm-de-diametro1','lampara-gala-de-50cm-de-diametro-4-pisos-u673k'].filter(i=>C.p[i]&&F3[i]);
const hero=viva(document.getElementById('heroC'),{cadena:26,cada:L=>raiz.style.setProperty('--ang',(-L.ang).toFixed(3))});
const el=document.getElementById('elegir');
function portada(i){ const id=PORTADA[i],d=C.p[id]; hero.poner(id);
  el.innerHTML=PORTADA.map((k,j)=>`<button type="button" data-j="${j}" aria-pressed="${j===i}">${esc(C.p[k].n)}</button>`).join('')+`<a href="#producto=${esc(id)}" data-abrir="${esc(id)}">Ver la de ${esc(d.s.replace(' · ',', '))}</a>`; }
el.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b){ portada(+b.dataset.j); el.querySelectorAll('button')[+b.dataset.j].focus(); } });
portada(0);
let heroVe=true; const ritmo=()=>hero.andar(heroVe&&!document.hidden&&!document.body.classList.contains('con-pv'));
new IntersectionObserver(([e])=>{ heroVe=e.isIntersecting; ritmo(); }).observe(document.querySelector('.hero'));
document.addEventListener('visibilitychange',ritmo);
hero.listo.then(()=>{ const n=esDia()?0:1; if(n) setTimeout(()=>moverLuz(1,1,quieto?0:1300,true),quieto?0:350); })
  .catch(()=>{ const c=document.getElementById('heroC'),i=new Image(); i.id='heroC'; i.alt=''; i.style.objectFit='contain'; i.style.objectPosition='50% 0'; i.src=img3d(PORTADA[0]); c.replaceWith(i); Luz.oyentes.push(()=>i.src=img3d(hero.id||PORTADA[0])); raiz.style.setProperty('--on',esDia()?0:1); });

/* ── catálogo ── */
const TINTE={Negro:'#17181c',Blanco:'#f4f2ec',Plata:'#c3c5c8',Gris:'#858c92',Dorado:'#c8913c',Champagne:'#c9b08c',Cobre:'#c58560','Óxido':'#8a3f27',Rosa:'#e3a5b8'};
const cats=[['Todas',C.tabs.find(t=>t[0]==='Todos')[1]],...C.tabs.filter(t=>t[0]!=='Todos')]; const TANDA=20;
let cat=0,hierro='',orden='',tope=TANDA;
const lista=()=>{ let l=cats[cat][1].filter(i=>!hierro||F3[i]&&F3[i].hierro===hierro);
  const d=i=>F3[i]?F3[i].f.d:0; if(orden==='barata') l=[...l].sort((a,b)=>C.p[a].p-C.p[b].p); if(orden==='cara') l=[...l].sort((a,b)=>C.p[b].p-C.p[a].p); if(orden==='chica') l=[...l].sort((a,b)=>d(a)-d(b)); if(orden==='grande') l=[...l].sort((a,b)=>d(b)-d(a)); return l; };
function renderFiltros(){
  document.getElementById('tabs').innerHTML=cats.map(([n],i)=>`<button type="button" class="tab" data-i="${i}" aria-pressed="${i===cat}">${esc(n)}</button>`).join('');
  const hay=new Set(cats[cat][1].map(i=>F3[i]&&F3[i].hierro));
  document.getElementById('hierros').innerHTML=Object.keys(TINTE).filter(h=>hay.has(h)).map(h=>`<button type="button" data-h="${h}" aria-pressed="${h===hierro}" style="--c:${TINTE[h]}"><i></i>${h}</button>`).join('');
}
function renderGrid(){
  const l=lista(), R=window.RESERVA;
  document.getElementById('cuantas').textContent=(l.length===1?'1 lámpara':l.length+' lámparas')+(hierro?` con hierro ${hierro.toLowerCase()}`:'');
  gridEl.innerHTML=l.slice(0,tope).map(id=>{ const d=C.p[id],f=F3[id],msg=encodeURIComponent(`Hola 10Mil11! Vi la ${d.full} (${fmt(d.p)}) en la web y quiero saber más.`);
    // más grande la lámpara, más grande el dibujo (raíz cuadrada: una de 1,20 m no se come la fila)
    const vel=f&&f.f.forma==='velador', lado=f?Math.round((vel?29:36)*Math.sqrt(f.cm)):240;
    return `<article class="prod${f&&f.cm>74?' ancha':''}${vel?' apoya':''}" data-id="${esc(id)}">
      <button type="button" class="ph" aria-label="Ver ${esc(d.full)}">${f?`<span class="colgar" style="--lado:${lado};--ar:${f.w}/${f.h}"><img class="dia-i" src="${img3d(id,'dia')}" alt="" loading="lazy"><img class="luz" src="${img3d(id,'luz')}" alt="" loading="lazy"></span>`:`<img src="${esc(d.img)}" alt="" loading="lazy">`}</button>
      <div class="prod-b"><h3>${esc(d.n)}</h3><div class="s">${esc(d.s)}</div><div class="p">${fmt(d.p)}</div>
      <div>${R&&R.precios[d.a]?`<a href="#comprar=${esc(id)}" data-comprar="${esc(id)}">Comprar</a>`:''}<a href="${WA}${msg}" target="_blank" rel="noopener">Consultar</a></div></div></article>`; }).join('');
  document.getElementById('mas').hidden=l.length<=tope;
}
document.getElementById('tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b)return; cat=+b.dataset.i; hierro=''; tope=TANDA; renderFiltros(); renderGrid(); document.querySelectorAll('#tabs button')[cat].focus({preventScroll:true}); });
document.getElementById('hierros').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b)return; hierro=hierro===b.dataset.h?'':b.dataset.h; tope=TANDA; const h=b.dataset.h; renderFiltros(); renderGrid(); const n=document.querySelector(`#hierros [data-h="${h}"]`); if(n)n.focus({preventScroll:true}); });
document.getElementById('orden').addEventListener('change',e=>{ orden=e.target.value; tope=TANDA; renderGrid(); });
document.getElementById('mas').addEventListener('click',()=>{ const n=tope; tope+=TANDA*2; renderGrid(); const p=gridEl.children[n]; if(p)p.querySelector('.ph').focus({preventScroll:true}); });
gridEl.addEventListener('pointerover',e=>{ if(e.pointerType!=='mouse')return; const p=e.target.closest('.prod'); gridEl.querySelectorAll('.prueba').forEach(q=>q!==p&&q.classList.remove('prueba')); if(p)p.classList.add('prueba'); });
gridEl.addEventListener('pointerleave',()=>gridEl.querySelectorAll('.prueba').forEach(q=>q.classList.remove('prueba')));
renderFiltros(); renderGrid();
document.getElementById('relevado').textContent=C.relevado.split('-').reverse().join('/');

/* ── las tres vistas de la ventana: 3D, fotos reales y en tu casa, a escala ── */
const Vista=(()=>{
  const $=i=>document.getElementById(i); let id=null,cual='3d',v3=null,falla=false,techo=260,mesa=160;
  const AY={'3d':'Representación 3D hecha a partir de su foto. Arrastrá para girarla.',foto:'Fotos reales del taller y de clientes. Tocá para ampliar.'};
  function poner(q){ cual=F3[id]?q:'foto'; document.querySelectorAll('.vistas .tab').forEach(b=>{ b.setAttribute('aria-pressed',String(b.dataset.v===cual)); b.hidden=!F3[id]&&b.dataset.v!=='foto'; });
    $('v3').hidden=cual!=='3d'; $('pvFoto').hidden=cual!=='foto'; $('pvMini').hidden=cual!=='foto'||$('pvMini').children.length<2; $('vCasa').hidden=cual!=='casa';
    if(cual!=='casa') $('ayuda').textContent=AY[cual];
    if(cual==='3d'&&!falla){ if(!v3){ v3=viva($('pv3d'),{cadena:22}); v3.listo.catch(()=>{ falla=true; $('pv3d').hidden=true; $('pv3dImg').hidden=false; }); } if(v3.id!==id) v3.poner(id); }
    if(cual==='3d') $('pv3dImg').src=img3d(id); if(cual==='casa') casa(); if(v3) v3.andar(cual==='3d'&&$('pv').open&&!document.hidden); }
  function casa(){ const f=F3[id],vel=f.f.forma==='velador',trio=f.f.forma==='trio',W=Math.max(vel?200:300,f.cm+60,vel?0:mesa+150); $('techo').value=techo; $('mesa').value=mesa; $('lMesa').hidden=vel;
    $('techoV').textContent=(techo/100).toFixed(2).replace('.',',')+' m'; $('mesaV').textContent=(mesa/100).toFixed(2).replace('.',',')+' m';
    const hI=f.cm*f.h/f.w, piso=techo, tapa=vel?55:75, cx=W/2; let top,cad=0,tx;
    if(vel){ top=piso-tapa-hI; tx='El velador, a escala, sobre una mesa de luz de 55 cm de alto.'; }
    else if(trio){ top=0; tx=`Baja ${Math.round(f.alto)} cm desde el techo.`; const libre=techo-tapa-f.alto; tx+=libre>50?` Quedan ${Math.round(libre)} cm libres hasta la mesa.`:' Con este techo hay que acortar las cadenas.'; }
    else { cad=techo-tapa-75-f.alto; const corta=cad<12; if(corta)cad=12; top=cad-f.sube; const libre=Math.round(techo-tapa-f.alto-cad);
      tx=corta?`Con este techo, aun con la cadena corta, quedan ${libre} cm hasta la mesa. ${libre<55?'Conviene un modelo más bajo.':'Entra bien.'}`:`Con ${Math.round(cad)} cm de cadena queda a 75 cm de la mesa.`;
      const p=Math.round(f.cm/mesa*100); if(!corta&&p>85) tx+=' Para esa mesa es grande.'; else if(!corta&&p<25) tx+=' Para esa mesa quedaría chica: mirá una más ancha o poné dos.'; }
    $('ayuda').textContent=tx; const s=(x,d)=>`<path d="M${x} ${piso}v-46h${40*d}v46M${x} ${piso-46}v-46"/>`, m=vel?50:mesa;
    const xs=['oval','rect'].includes(f.f.forma)?[cx-f.f.d*.25,cx+f.f.d*.25]:[cx];
    $('plano').setAttribute('viewBox',`0 -6 ${W} ${techo+12}`);
    $('plano').innerHTML=`<g fill="none" stroke="var(--tinta)" stroke-width="1.6" stroke-linecap="round"><path d="M0 0H${W}M0 ${piso}H${W}"/><g opacity=".75"><path d="M${cx-m/2} ${piso-tapa}h${m}v4h${-m}zM${cx-m/2+8} ${piso-tapa+4}V${piso}M${cx+m/2-8} ${piso-tapa+4}V${piso}"/>${vel?`<path d="M${cx-17} ${piso-36}h34"/>`:s(cx-m/2-26,1)+s(cx+m/2+26,-1)}</g>${!vel&&!trio&&top>0?xs.map(x=>`<path d="M${x} 0V${top+2}"/>`).join(''):''}</g><image href="${img3d(id)}" x="${cx-f.cm/2}" y="${top}" width="${f.cm}" height="${hI}"/>`; }
  $('techo').addEventListener('input',e=>{ techo=+e.target.value; casa(); }); $('mesa').addEventListener('input',e=>{ mesa=+e.target.value; casa(); });
  document.querySelector('.vistas').addEventListener('click',e=>{ const b=e.target.closest('.tab'); if(b) poner(b.dataset.v); });
  Luz.oyentes.push(()=>{ if(id&&$('pv').open) poner(cual); });
  document.addEventListener('visibilitychange',()=>{ if(v3) v3.andar(cual==='3d'&&$('pv').open&&!document.hidden); });
  return {abrir(q){ if(q!==id){ id=q; cual='3d'; } }, mostrar(){ if(id) poner(cual); ritmo(); }, cerrar(){ if(v3) v3.andar(false); ritmo(); }, get cual(){return cual;}, girar:v=>v3&&v3.girar(v)};
})();
document.addEventListener('click',e=>{ const a=e.target.closest('[data-abrir]'); if(a&&window.abrirLampara){ e.preventDefault(); abrirLampara(a.dataset.abrir); } });

/* videos reales: solo a la vista */
if(!quieto){ const vio=new IntersectionObserver(es=>es.forEach(e=>{ const v=e.target; v.dataset.ve=e.isIntersecting?'1':''; e.isIntersecting?v.play().catch(()=>{}):v.pause(); }),{threshold:.2});
  document.querySelectorAll('video').forEach(v=>vio.observe(v));
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) document.querySelectorAll('video[data-ve="1"]').forEach(v=>v.play().catch(()=>{})); }); }
