const cv=document.getElementById('kt-papel'),pasos=document.getElementById('kt-pasos'),L=lee();
const VEL=95,HUECO=26,PAUSA=1700; /* unidades por segundo, unidades entre trazos, ms al acabar */
let col=colores(),k=0,t0=0,ancho=0;
/* viñetas: cada paso añade un trazo, el nuevo en rojo */
const mini=[];
for(const x of L){const fila=document.createElement('div');fila.className='kt-fila';
  x.s.forEach((_,n)=>{const c=document.createElement('canvas');c.setAttribute('aria-label',x.c+', trazo '+(n+1));fila.append(c);mini.push({c,x,n})});pasos.append(fila)}
function vinetas(){for(const m of mini){const cx=lienzo(m.c,col);if(cx)for(let j=0;j<=m.n;j++)pincel(cx,m.x.s[j].pts,m.x.s[j].w,j===m.n?col.red:col.ink)}}
// Calcula cuánta tinta toca según el tiempo transcurrido y la reparte entre los trazos, en orden.
function cuadro(ahora){
  if(!cv.isConnected)return;requestAnimationFrame(cuadro);
  if(cv.clientWidth!==ancho){ancho=cv.clientWidth;vinetas()}
  if(!t0)t0=ahora+250;
  const cx=lienzo(cv,col);if(!cx)return;
  const T=L[k].s;let t=quieto?1e9:Math.max(0,(ahora-t0)/1000*VEL);
  const total=T.reduce((a,s)=>a+s.L+HUECO,0);
  for(const s of T){if(t<=0)break;const q=Math.min(1,t/s.L);pincel(cx,s.pts,s.w,q<1||t<s.L+HUECO*.6?col.red:col.ink,q);t-=s.L+HUECO}
  // Al terminar pasa al siguiente carácter de la palabra, o vuelve al primero.
  if(ahora-t0>total/VEL*1000+(k<L.length-1?600:PAUSA)&&!(quieto&&L.length===1)){k=(k+1)%L.length;t0=ahora+250}}
// Un toque en el recuadro reinicia la animación.
cv.addEventListener('click',()=>{k=0;t0=0});
new MutationObserver(()=>{col=colores();vinetas()}).observe(document.body,{attributes:true,attributeFilter:['class']});
requestAnimationFrame(cuadro);
