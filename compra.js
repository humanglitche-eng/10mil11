'use strict';
// ── La lámpara: ventana de producto (expositor de fotos) y compra directa ──
// La foto o el nombre de una tarjeta abren la ventana; «Comprar» va derecho al
// formulario: nombre, WhatsApp, mail, entrega, total o seña. El total se paga con Mercado Pago,
// GoCuotas (3 cuotas sin interés con débito), tarjeta en 1 pago (Payway) o transferencia; la seña, solo por transferencia
// (regla del owner, 07/11). Se ofrece lo que el comercio tenga
// prendido en su panel. La página nunca manda precios: pide la variante (`total` o
// `sena`) y la API calcula lo que se cobra. Mercado Pago devuelve al cliente a
// gracias.html (`volver`, que la API solo acepta hacia un origen de la marca).
// En la vitrina se muestra todo igual, pero comprar lleva al sitio de la marca.
(()=>{
const API=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'http://127.0.0.1:3939':'https://api.hg-vl.com';
const SITIO='https://www.10mil11.com/';
const RES={listo:false,formas:[],trf:null,precios:{}};
// Las formas que cobra un proveedor: `id` es el de la API. La transferencia no pasa por acá.
const ONLINE={mp:{id:'mercadopago',nom:'Mercado Pago',chip:'Mercado Pago'},
              go:{id:'gocuotas',nom:'GoCuotas',chip:'GoCuotas · 3 cuotas sin interés'},
              pw:{id:'payway',nom:'tarjeta',chip:'Tarjeta · 1 pago'}};
// Promo de Banco Provincia por Payway: del 19 al 23/12/2026 (hora argentina), 1 a 6 cuotas sin interés para todos, y la tarjeta se
// carga en pagar.html de este sitio. Se apaga sola: después vuelve a 1 pago en la página de la plataforma.
const PROMO_BP=['2026-12-19','2026-12-23'];
const cuotasBP=()=>{ const h=new Date().toLocaleDateString('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}); return !MUESTRA&&h>=PROMO_BP[0]&&h<=PROMO_BP[1]; };
window.cuotasBP=cuotasBP;   // lo usa también el asistente, más abajo
// La vuelta a gracias.html: el `via` dice quién cobró (sin `via`, Mercado Pago).
const vueltaDe=f=>new URL('gracias.html'+(f==='mp'?'':'?via='+f),location.href).href;
// Cuotas sin interés de GoCuotas: las que tiene la sucursal. Si cambian, cambiar también la franja de arriba.
const CUOTAS_GO=3, cuota=v=>fmt(Math.round(v/CUOTAS_GO));
const $=id=>document.getElementById(id);
const dlg=$('pv'), fz=$('pvFoto');
let id=null, foto=0, modo='total', forma='', entrega='', idem='', enCurso=false;
let medidoForm='';   // analítica: «comprar» una vez por ficha abierta (desdeHash puede volver a pasar)

// Qué se puede cobrar. Si la API no contesta, la ventana igual se abre y ofrece WhatsApp.
Promise.all(['cobro','catalogo'].map(s=>fetch(`${API}/v1/10mil11/${s}`).then(r=>r.ok?r.json():null).catch(()=>null)))
  .then(([cobro,cat])=>{
    if(!cobro||!cat||!Array.isArray(cat.items)) return;
    // Un proveedor «en prueba» no se le ofrece a un cliente de verdad: sus pagos no son
    // reales y el pedido quedaría como pagado. Para probarlo: www.10mil11.com/?probar
    const probando=new URLSearchParams(location.search).has('probar');
    const on=(cobro.online||[]).filter(o=>o.entorno==='produccion'||probando).map(o=>o.proveedor);
    Object.keys(ONLINE).forEach(f=>{ if(on.includes(ONLINE[f].id)) RES.formas.push(f); });
    if(cobro.transferencia){ RES.formas.push('trf'); RES.trf=cobro.transferencia; }
    cat.items.forEach(it=>{
      const v=Object.fromEntries((it.variantes||[]).map(x=>[x.slug,x.precio/100]));
      if(v.total||v.sena) RES.precios[it.slug]={total:v.total||0,sena:v.sena||0,saldo:v.saldo||0};
    });
    if(!RES.formas.length||!Object.keys(RES.precios).length) return;
    RES.listo=true; window.RESERVA=RES;
    forma=RES.formas[0];                       // Mercado Pago primero si está: un paso menos
    const noms=RES.formas.map(f=>ONLINE[f]?ONLINE[f].nom:'transferencia');
    $('pasoFormas').textContent=noms.length>1?noms.slice(0,-1).join(', ')+' o '+noms[noms.length-1]:noms[0];
    document.querySelectorAll('[data-si-reserva]').forEach(e=>e.hidden=false);
    if(RES.formas.includes('go')) $('cuotasGo').hidden=false;
    renderGrid();
    if(id){ pintar(); if(dlg.open) Vista.mostrar(); }
    desdeHash();
  });

// El catálogo abre la ventana.
gridEl.addEventListener('click',e=>{
  const c=e.target.closest('a[data-comprar]');
  if(c){ e.preventDefault(); abrir(c.dataset.comprar,true); return; }
  if(e.target.closest('a')) return;
  const art=e.target.closest('.prod');
  if(art&&e.target.closest('.ph,h3')) abrir(art.dataset.id,false);
});
window.abrirLampara=p=>abrir(p,false);
gridEl.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.matches('.prod')) abrir(e.target.dataset.id,false); });

function abrir(pid,comprar){
  if(!C.p[pid]) return;
  if(pid!==id){ idem=''; foto=0; $('pvMsg').textContent=''; }
  if(pid!==id||!dlg.open) medir('producto',{modelo:C.p[pid].full});
  id=pid; Vista.abrir(pid); pintar(); paso(comprar&&RES.listo?'form':'ficha');
  if(!dlg.open){ dlg.showModal(); document.body.classList.add('con-pv'); }
  Vista.mostrar();
  // Si se pidió comprar y la API todavía no contestó, el hash lo recuerda: cuando conteste, va al formulario.
  history.replaceState(null,'',`#${comprar?'comprar':'producto'}=${encodeURIComponent(pid)}`);
}
function cerrar(){ if(dlg.open) dlg.close(); }
dlg.addEventListener('close',()=>{
  document.body.classList.remove('con-pv'); Vista.cerrar(); fz.classList.remove('zoom'); medidoForm='';
  if(/^#(producto|comprar)=/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search);
});
$('pvX').addEventListener('click',cerrar);
dlg.addEventListener('click',e=>{ if(e.target===dlg) cerrar(); });
// #producto=<id> abre la lámpara, #comprar=<id> el formulario: links para compartir y la salida de la vitrina.
function desdeHash(){
  const m=/^#(producto|comprar)=([^&]+)/.exec(location.hash);
  if(m) abrir(decodeURIComponent(m[2]),m[1]==='comprar');
}

// ── el expositor ──
const fotos=()=>{ const d=C.p[id]; return d.g&&d.g.length?d.g:[d.img]; };
function verFoto(){
  const fs=fotos(), d=C.p[id];
  $('pvImg').src=fs[foto]; $('pvImg').alt=`${d.full}${fs.length>1?` — foto ${foto+1} de ${fs.length}`:''}`;
  fz.classList.remove('zoom');
  $('pvMini').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(i===foto)));
}
function mover(k){ const n=fotos().length; if(n<2) return; foto=(foto+k+n)%n; verFoto(); }
dlg.querySelector('.pv-flecha.ant').addEventListener('click',e=>{ e.stopPropagation(); mover(-1); });
dlg.querySelector('.pv-flecha.sig').addEventListener('click',e=>{ e.stopPropagation(); mover(1); });
$('pvMini').addEventListener('click',e=>{ const b=e.target.closest('button[data-i]'); if(b){ foto=+b.dataset.i; verFoto(); } });
dlg.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')) return;
  const k=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0; if(!k) return;
  if(Vista.cual==='foto') mover(k); else if(Vista.cual==='3d') Vista.girar(k*2.2);
});
// Tocar amplía justo donde tocaste; con el zoom puesto, el cursor (o el dedo apoyado) recorre la foto.
const origen=e=>{ const r=fz.getBoundingClientRect();
  fz.style.setProperty('--ox',Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100))+'%');
  fz.style.setProperty('--oy',Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))+'%'); };
fz.addEventListener('click',e=>{ if(e.target.closest('.pv-flecha')) return; origen(e); fz.classList.toggle('zoom'); });
fz.addEventListener('pointermove',e=>{ if(fz.classList.contains('zoom')&&(e.pointerType==='mouse'||e.buttons)) origen(e); });
let x0=null;   // sin zoom, deslizar cambia de foto
fz.addEventListener('touchstart',e=>{ x0=fz.classList.contains('zoom')?null:e.touches[0].clientX; },{passive:true});
fz.addEventListener('touchend',e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>50) mover(dx<0?1:-1); },{passive:true});

// ── la ficha ──
function pintar(){
  const d=C.p[id], pr=RES.listo&&RES.precios[d.a];
  const cat=(C.tabs.find(([n,ids])=>n!=='Destacadas'&&n!=='Todos'&&ids.includes(id))||[''])[0];
  $('pvCat').textContent=cat||'Lámparas';
  $('pvN').textContent=d.n; $('pvS').textContent=d.s;
  $('pvP').innerHTML=fmt(d.p)+(pr&&pr.total&&RES.formas.includes('go')?`<small>o ${CUOTAS_GO} cuotas sin interés de ${cuota(pr.total)} con débito</small>`:'')
    +(pr&&pr.sena&&RES.formas.includes('trf')?`<small>o reservala con ${fmt(pr.sena)} (el 50%) por transferencia</small>`:'');
  $('pvWa').href=WA+encodeURIComponent(`Hola 10Mil11! Vi la ${d.full} (${fmt(d.p)}) en la web y quiero saber más.`);
  $('pvComprar').hidden=!pr;
  const fs=fotos(); foto=Math.min(foto,fs.length-1);
  $('pvMini').innerHTML=fs.length>1?fs.map((f,i)=>`<button type="button" data-i="${i}" aria-label="Foto ${i+1} de ${fs.length}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join(''):'';
  $('pvMini').hidden=fs.length<2||Vista.cual!=='foto'; $('nFotos').textContent=fs.length>1?`Fotos reales (${fs.length})`:'Foto real';
  dlg.querySelectorAll('.pv-flecha').forEach(b=>b.hidden=fs.length<2);
  verFoto();
  $('pvResImg').src=window.FICHAS3D[id]?img3d(id):d.img; $('pvResN').textContent=d.n; $('pvResS').textContent=d.s;
  form();
}
function paso(p){
  $('pvFicha').hidden=p!=='ficha'; $('pvForm').hidden=p!=='form';
  if(p==='form'&&C.p[id]&&medidoForm!==id){ medidoForm=id; medir('comprar',{modelo:C.p[id].full}); }
  if(p==='form'&&!matchMedia('(pointer:coarse)').matches) setTimeout(()=>$('fNom').focus({preventScroll:true}),60);
  if(p==='form'&&matchMedia('(max-width:860px)').matches) setTimeout(()=>$('pvForm').scrollIntoView({block:'start'}),60);
}
$('pvComprar').addEventListener('click',()=>paso('form'));
$('pvVolver').addEventListener('click',()=>paso('ficha'));

// ── el formulario ──
function chips(el,opts,val,set){
  el.innerHTML=opts.map(([v,t])=>`<button type="button" class="chip txt" data-v="${v}" aria-pressed="${v===val}">${t}</button>`).join('');
  el.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{ set(b.dataset.v); $('pvMsg').textContent=''; form(); }));
}
function form(){
  const d=C.p[id], pr=RES.listo&&RES.precios[d.a];
  if(!pr) return;
  // La seña va solo por transferencia; Mercado Pago, GoCuotas y Payway cobran el total.
  const modos=[pr.total&&'total',pr.sena&&RES.formas.includes('trf')&&'sena'].filter(Boolean);
  if(!modos.includes(modo)) modo=modos[0];
  const formas=modo==='sena'?['trf']:RES.formas;
  if(!formas.includes(forma)) forma=formas[0];
  chips($('pvModo'),modos.map(m=>[m,m==='total'?`Pago total · ${fmt(pr.total)}`:`Seña 50% · ${fmt(pr.sena)} · por transferencia`]),modo,v=>{ if(v==='total'&&modo==='sena') forma=RES.formas[0]; modo=v; });
  chips($('pvEnt'),[['envio','Envío a domicilio'],['retiro','Retiro en el taller']],entrega,v=>entrega=v);
  chips($('pvForma'),formas.map(f=>[f,f==='pw'&&cuotasBP()?'Tarjeta · 1 a 6 cuotas':ONLINE[f]?ONLINE[f].chip:'Transferencia']),forma,v=>forma=v);
  $('pvGo').hidden=forma!=='go'; $('pvPw').hidden=forma!=='pw'; $('pvPwBP').hidden=!cuotasBP(); $('pvPw1').hidden=cuotasBP();
  $('fDirL').hidden=entrega!=='envio';
  const monto=modo==='total'?pr.total:pr.sena;
  $('pvTot').innerHTML=(modo==='total'?`Total: <b>${fmt(pr.total)}</b>`:`Seña: <b>${fmt(pr.sena)}</b> · el resto (${fmt(pr.saldo)}) cuando esté lista`)
    +(forma==='go'?`<br>En ${CUOTAS_GO} cuotas sin interés de <b>${cuota(monto)}</b>`:'');
  $('pvPagar').textContent=MUESTRA?'Comprar en www.10mil11.com'
    :ONLINE[forma]?`Pagar ${fmt(monto)} con ${ONLINE[forma].nom}`:forma==='trf'?'Confirmar y ver los datos para transferir':'Elegí cómo pagar';
  $('pvPagar').disabled=enCurso;
  $('pvFecha').innerHTML=entrega==='envio'?'Sale del taller por Vía Cargo; el viaje depende de tu localidad.'
    :entrega==='retiro'?'La retirás en el taller, en La Plata.':'';
}
$('pvForm').addEventListener('input',()=>{ $('pvMsg').textContent=''; });
$('pvForm').addEventListener('submit',async e=>{
  e.preventDefault(); if(enCurso) return;
  // Vitrina: el formulario se muestra entero, pero la compra se toma en el sitio de la marca.
  if(MUESTRA){ location.href=SITIO+'#comprar='+encodeURIComponent(id); return; }
  const d=C.p[id], msg=t=>{ $('pvMsg').textContent=t; };
  const nom=$('fNom').value.trim(), tel=$('fTel').value.trim(), mail=$('fMail').value.trim(), dir=$('fDir').value.trim();
  if(nom.length<2){ msg('Contanos tu nombre.'); return $('fNom').focus(); }
  if(!/^[+0-9 ()-]{8,40}$/.test(tel)){ msg('Dejanos un WhatsApp para avisarte (solo números).'); return $('fTel').focus(); }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ msg('Revisá el mail: ahí te mandamos el comprobante.'); return $('fMail').focus(); }
  if(!entrega){ msg('Elegí envío a domicilio o retiro en el taller.'); return; }
  if(entrega==='envio'&&dir.length<6){ msg('Para el envío, dejanos dirección, localidad y código postal.'); return $('fDir').focus(); }
  if(!forma){ msg('Elegí cómo pagar.'); return; }
  if(modo==='sena'&&forma!=='trf'){ msg('La seña va por transferencia: elegí «Transferencia» o pagá el total.'); return; }
  enCurso=true; form(); msg(modo==='total'?'Tomando tu compra…':'Reservando…');
  idem=idem||(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2));
  const cuerpo={items:[{item:d.a,variante:modo,cantidad:1}],
    cliente:{nombre:nom.slice(0,120),telefono:tel,email:mail.slice(0,254),...(entrega==='envio'?{direccion:dir.slice(0,300)}:{})},
    nota:`${modo==='total'?'Compra web (pago total)':'Reserva web con seña'} · ${d.full} · ${entrega==='envio'?'Envío a '+dir:'Retira en el taller'}`.slice(0,500),
    idem,canal:'web',pago:ONLINE[forma]?'online':'transferencia',entrega};
  const gracias=new URL('gracias.html',location.href);
  try{
    const r=await fetch(`${API}/v1/10mil11/pedidos`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(cuerpo)});
    const p=await r.json().catch(()=>({}));
    if(!r.ok||!p.codigo) throw new Error(p.error||'no pudimos tomar el pedido');
    try{ sessionStorage.setItem('10mil11:'+p.codigo,JSON.stringify({n:d.full,img:d.img,modo,forma,entrega})); }catch(_){}
    medir('pedido',{modelo:d.full,modo,pago:forma,entrega});
    gracias.searchParams.set('p',p.codigo);
    if(ONLINE[forma]){
      msg(forma==='pw'?'Abriendo el pago con tarjeta…':`Abriendo ${ONLINE[forma].nom}…`);
      // GoCuotas y Payway vuelven con r=ok|no igual que Mercado Pago. La tarjeta se carga en la página de pago
      // de la plataforma, que necesita la vuelta en el link (solo acepta www.10mil11.com).
      const q=await fetch(`${API}/v1/10mil11/pedidos/${encodeURIComponent(p.codigo)}/pagar`,{method:'POST',
        headers:{'content-type':'application/json'},body:JSON.stringify({proveedor:ONLINE[forma].id,volver:vueltaDe(forma)})});
      const j=await q.json().catch(()=>({}));
      if(q.ok&&j.url&&forma==='pw'&&cuotasBP()){ location.href='pagar.html?p='+encodeURIComponent(p.codigo)+'&cuotas=6'; return; }
      if(q.ok&&j.url){ location.href=forma==='pw'?j.url+'&volver='+encodeURIComponent(vueltaDe('pw')):j.url; return; }
      gracias.searchParams.set('via',forma); gracias.searchParams.set('r','no');
    } else gracias.searchParams.set('via','trf');
    location.href=gracias.href;
  }catch(err){
    medir('pedido-error',{modelo:d.full});
    msg(`No se pudo completar (${err.message}). Probá de nuevo o escribinos por WhatsApp.`);
  }finally{ enCurso=false; form(); }
});

desdeHash();   // al final: abrir usa todo lo de arriba
})();
