/* Común a anverso y reverso. Coordenadas en el cuadro de 109x109 de KanjiVG.
   Ojo: aquí no pueden aparecer dos llaves de apertura seguidas (Anki las toma por un campo). */
// N: puntos con los que se compara cada trazo. d: distancia entre dos puntos.
const N=32,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const largo=p=>{let s=0;for(let i=1;i<p.length;i++)s+=d(p[i-1],p[i]);return s};
// Reparte n puntos a la misma distancia a lo largo del trazo, para que no influya la velocidad al dibujar.
function remuestrea(p,n){
  const L=largo(p);if(p.length<2||L===0)return Array.from({length:n},()=>[...p[0]]);
  const out=[[...p[0]]],paso=L/(n-1);let ac=0,meta=paso;
  for(let i=1;i<p.length;i++){const s=d(p[i-1],p[i]);
    while(s>0&&ac+s>=meta-1e-9&&out.length<n-1){const t=(meta-ac)/s;
      out.push([p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t]);meta+=paso}
    ac+=s}
  while(out.length<n)out.push([...p[p.length-1]]);
  return out}
// Tipos de trazo de KanjiVG que acaban en punta: barridos y ganchos.
const AFINA='㇒㇏㇀㇙㇁㇂㇃㇆㇇㇈㇉㇌㇟㇠㇡';
// Convierte un trazo SVG en puntos y calcula el grosor del pincel en cada uno.
function prepara(tipo,dd){
  const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',dd);
  const L=e.getTotalLength(),muestra=n=>Array.from({length:n},(_,i)=>{const q=e.getPointAtLength(L*i/(n-1));return[q.x,q.y]});
  const n=Math.max(16,Math.round(L/1.1)),af=!tipo||AFINA.includes(tipo[0]),cola=Math.min(.45,14/L);
  // Arranca un poco más grueso, engorda en ㇏ y ㇔ y se afina al final si el trazo acaba en punta.
  const w=Array.from({length:n},(_,i)=>{const t=i/(n-1);let v=5.6*(.82+.18*Math.min(1,t*L/7));
    if(t<4/L)v*=1.12;
    if(tipo&&tipo[0]==='㇏')v*=.72+.55*Math.min(1,t/.8);
    if(tipo&&tipo[0]==='㇔')v*=.55+.6*t;
    if(af&&t>1-cola)v*=1-.72*((t-1+cola)/cola)**1.4;
    return v});
  return{eje:muestra(N),pts:muestra(n),w,L}}
/* "食=㇒:M..|㇏:M..;べ=..." */
function lee(){return document.getElementById('kt-datos').textContent.trim().split(';').filter(Boolean).map(x=>{
  const k=x.indexOf('=');return{c:x.slice(0,k),s:x.slice(k+1).split('|').map(t=>{const j=t.indexOf(':');return prepara(t.slice(0,j),t.slice(j+1))})}})}
// Pinta por segmentos, cada uno con su grosor. Con hasta (de 0 a 1) se dibuja solo una parte y se puede animar.
function pincel(cx,p,w,c,hasta=1){
  cx.strokeStyle=cx.fillStyle=c;cx.lineCap='round';const n=Math.max(1,Math.floor((p.length-1)*hasta));
  for(let j=1;j<=n;j++){cx.lineWidth=Math.max(.3,(w[j]+w[j-1])/2);cx.beginPath();cx.moveTo(...p[j-1]);cx.lineTo(...p[j]);cx.stroke()}}
// Los colores se leen del CSS, así la tarjeta sigue el tema claro u oscuro de Anki.
const raiz=document.querySelector('.kt');
function colores(){const s=getComputedStyle(raiz),o={};for(const c of['ink','line','ghost','red','hint'])o[c]=s.getPropertyValue('--'+c).trim();return o}
/* deja el lienzo limpio, en unidades de 109; devuelve null si aún no tiene tamaño */
function lienzo(cv,col){
  const lado=Math.round(cv.clientWidth*Math.min(3,window.devicePixelRatio||1));if(!lado)return null;
  if(cv.width!==lado||cv.height!==lado)cv.width=cv.height=lado;
  const cx=cv.getContext('2d');cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,lado,lado);cx.scale(lado/109,lado/109);
  cx.strokeStyle=col.line;cx.lineWidth=.5;cx.setLineDash([2.2,2.2]);cx.beginPath();cx.moveTo(54.5,0);cx.lineTo(54.5,109);cx.moveTo(0,54.5);cx.lineTo(109,54.5);cx.stroke();cx.setLineDash([]);
  return cx}
// Si el sistema tiene activado «reducir movimiento», se muestra todo sin animar.
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
