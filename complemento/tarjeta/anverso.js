/* ---- validación ---- */
const FALLOS_PISTA=3;
// Centra el trazo en el origen y lo escala, para comparar solo su forma.
function centrado(p,esc){let x=0,y=0;for(const q of p){x+=q[0];y+=q[1]}x/=p.length;y/=p.length;return p.map(q=>[(q[0]-x)*esc,(q[1]-y)*esc])}
// Compara el trazo dibujado (u) con el modelo (t):
//   media     distancia media entre puntos equivalentes
//   forma     lo mismo, pero sin contar posición ni tamaño
//   dir       parecido de la dirección, de -1 (al revés) a 1 (igual)
//   razon     longitud dibujada respecto a la del modelo
//   ini, fin  distancia entre los comienzos y entre los finales
function mide(u,t){
  const U=remuestrea(u,N),lu=largo(U),lt=largo(t);
  let media=0;for(let i=0;i<N;i++)media+=d(U[i],t[i])/N;
  const a=centrado(U,lt/Math.max(lu,1)),b=centrado(t,1);
  let forma=0;for(let i=0;i<N;i++)forma+=d(a[i],b[i])/N;
  const A=remuestrea(U,9),B=remuestrea(t,9);let dir=0;
  for(let i=1;i<9;i++){const ax=A[i][0]-A[i-1][0],ay=A[i][1]-A[i-1][1],bx=B[i][0]-B[i-1][0],by=B[i][1]-B[i-1][1];
    dir+=(ax*bx+ay*by)/((Math.hypot(ax,ay)*Math.hypot(bx,by))||1)/8}
  return{media,forma:forma/Math.max(lt,18),dir,razon:lu/lt,ini:d(U[0],t[0]),fin:d(U[N-1],t[N-1]),corto:lt<20}}
// Límites para dar por bueno un trazo, en unidades del cuadro de 109x109.
// Los trazos cortos llevan más margen: en un punto, un pequeño desvío cambia mucho la dirección y la forma.
function vale(m){
  return m.media<=17&&m.ini<=24&&m.fin<=27&&m.razon>=(m.corto?.3:.5)&&m.razon<=(m.corto?3:1.8)
    &&m.dir>=(m.corto?.35:.62)&&m.forma<=(m.corto?.3:.13)}
// No basta con parecerse al trazo que toca: si se parece mucho más a uno posterior, se ha saltado el orden.
function correcto(u,T,i){
  const m=mide(u,T[i].eje);if(!vale(m))return false;
  if(m.media>7)for(let j=i+1;j<T.length;j++){const q=mide(u,T[j].eje);if(vale(q)&&q.media<m.media*.45)return false} /* era otro trazo */
  return true}

/* ---- estado ---- */
const cv=document.getElementById('kt-papel'),cuenta=document.getElementById('kt-cuenta'),hecho=document.getElementById('kt-hecho');
// L: caracteres de la palabra. k: carácter actual. i: trazo que toca. pasa: cuándo saltar al siguiente carácter.
const L=lee();let k=0,i=0,fallos=0,trazo=null,pista=0,morf=[],malos=[],sucio=true,lapiz=0,pasa=0,col=colores();
// Contador de trazos y, si es una palabra, los caracteres ya escritos.
function rotulo(){const T=L[k].s;cuenta.textContent=i+' de '+T.length+(T.length===1?' trazo':' trazos');
  if(L.length>1)hecho.textContent=L.map((x,j)=>j<k||(j===k&&i===T.length)?x.c:j===k?'▣':'□').join(' ');
  sucio=true}

/* ---- dibujo ---- */
// Redondea la línea con curvas entre puntos medios, para quitar los picos del ratón o del dedo.
function suave(p){if(p.length<3)return p;const o=[p[0]];
  for(let j=1;j<p.length-1;j++){const q=p[j],a=[(p[j-1][0]+q[0])/2,(p[j-1][1]+q[1])/2],b=[(q[0]+p[j+1][0])/2,(q[1]+p[j+1][1])/2];
    for(const t of[.25,.5,.75,1])o.push([(1-t)**2*a[0]+2*t*(1-t)*q[0]+t*t*b[0],(1-t)**2*a[1]+2*t*(1-t)*q[1]+t*t*b[1]])}
  o.push(p[p.length-1]);return o}
const vivo=p=>p.map((_,j)=>5.4*(.8+.2*Math.min(1,j/6)));
// Bucle de dibujo. Solo repinta si algo se mueve o ha cambiado el estado.
function cuadro(ahora){
  if(!cv.isConnected)return; /* Anki ya ha cambiado de tarjeta */
  requestAnimationFrame(cuadro);
  if(pasa&&ahora>pasa){pasa=0;k++;i=0;fallos=0;morf=[];rotulo()}
  if(!sucio&&!trazo&&!morf.length&&!malos.length&&!pista)return;
  const cx=lienzo(cv,col);if(!cx)return;sucio=false;
  const T=L[k].s;
  // Pista: el trazo que toca, repasado en azul, con un punto rojo donde empieza.
  if(pista){const s=T[i],q=quieto?1:Math.min(1,((ahora-pista)%1500)/950);
    pincel(cx,s.pts,s.w,col.ghost);pincel(cx,s.pts,s.w,col.hint,q);
    cx.fillStyle=col.red;cx.beginPath();cx.arc(s.pts[0][0],s.pts[0][1],2.3,0,7);cx.fill()}
  for(let j=0;j<i;j++)if(!morf.some(m=>m.j===j))pincel(cx,T[j].pts,T[j].w,col.ink);
  // Trazos recién acertados: pasan de lo dibujado a la forma correcta.
  morf=morf.filter(m=>{const t=quieto?1:Math.min(1,(ahora-m.t0)/170),e=1-(1-t)**3,s=T[m.j];
    pincel(cx,s.pts.map((p,q)=>[m.de[q][0]+(p[0]-m.de[q][0])*e,m.de[q][1]+(p[1]-m.de[q][1])*e]),s.w.map(w=>5.4+(w-5.4)*e),col.ink);
    if(t>=1)sucio=true;return t<1});
  // Trazos fallados: en rojo, adelgazando hasta desaparecer.
  malos=malos.filter(m=>{const t=Math.min(1,(ahora-m.t0)/420);if(t<1)pincel(cx,m.p,m.w.map(w=>w*(1-t*t)),col.red);else sucio=true;return t<1});
  if(trazo){const p=suave(trazo.p);pincel(cx,p,vivo(p),col.ink)}}

/* ---- entrada ---- */
// De píxeles de pantalla a unidades del cuadro.
const punto=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*109/r.width,(e.clientY-r.top)*109/r.height]};
cv.addEventListener('pointerdown',e=>{
  if(e.button>0||trazo||pasa||i>=L[k].s.length)return;
  if(e.pointerType==='pen')lapiz=Date.now();else if(e.pointerType==='touch'&&Date.now()-lapiz<4000)return; /* palma */
  e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
  trazo={id:e.pointerId,p:[punto(e)]}});
cv.addEventListener('pointermove',e=>{if(!trazo||e.pointerId!==trazo.id)return;
  // El navegador agrupa los movimientos rápidos; aquí se recuperan los puntos intermedios.
  const ev=e.getCoalescedEvents?e.getCoalescedEvents():[];
  for(const x of ev.length?ev:[e]){const p=punto(x),u=trazo.p[trazo.p.length-1];if(d(p,u)>.5)trazo.p.push(p)}});
// Al levantar el dedo se valida el trazo: avanza, o cuenta un fallo y saca la pista si toca.
cv.addEventListener('pointerup',e=>{if(!trazo||e.pointerId!==trazo.id)return;
  const p=trazo.p,T=L[k].s,t0=performance.now();trazo=null;sucio=true;
  if(largo(p)<2.5)return; /* toque accidental */
  const s=suave(p);
  if(correcto(p,T,i)){morf.push({j:i,t0,de:remuestrea(s,T[i].pts.length)});i++;fallos=0;pista=0;
    if(i===T.length&&k<L.length-1)pasa=t0+700}
  else{malos.push({p:s,w:vivo(s),t0});if(++fallos>=FALLOS_PISTA&&!pista)pista=t0}
  rotulo()});
cv.addEventListener('pointercancel',e=>{if(trazo&&e.pointerId===trazo.id){trazo=null;sucio=true}});
for(const t of['contextmenu','mousedown'])cv.addEventListener(t,e=>e.preventDefault());
/* que ni la página ni los gestos web se muevan mientras se dibuja */
for(const t of['touchstart','touchmove','touchend'])cv.addEventListener(t,e=>{e.preventDefault();e.stopPropagation()},{passive:false});
if(window.ResizeObserver)new ResizeObserver(()=>{sucio=true}).observe(cv);
new MutationObserver(()=>{col=colores();sucio=true}).observe(document.body,{attributes:true,attributeFilter:['class']});
rotulo();requestAnimationFrame(cuadro);
