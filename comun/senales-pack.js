/* =====================================================================================
   PAQUETE DE SEÑALES · laboratorio · lista de seguimiento · zona de compra · Montecarlo
   Extraído de InversionesMark (V4 v8, nov-2026). No trae datos, tickers ni claves de nadie.

   Se carga DESPUÉS de portafolio.js:   <script src="comun/senales-pack.js"></script>
   Y se muestra poniendo estos contenedores donde quieras (cualquiera de los dos es opcional):
     <div id="sen-seguimiento"></div>    → lista de seguimiento
     <div id="sen-laboratorio"></div>    → laboratorio de señales
   El panel 📊 (señales + simulación) se abre con  stAbrir('TICKER').
   Los avisos para mostrar en otro lado salen de  SENALES.avisos().
   Detalle completo en LEEME.md.
   ===================================================================================== */
(function(){var req=['getSector','getFinnhubTicker','fetchWithTimeout','_phSerie','_phCat'],faltan=req.filter(function(n){return typeof window[n]!=='function';});
  if(faltan.length)console.warn('[señales] Faltan funciones de la base: '+faltan.join(', ')+'. Este archivo tiene que cargarse después de portafolio.js.');
  if(typeof Chart==='undefined')console.warn('[señales] No está Chart.js: los gráficos del panel 📊 no se van a dibujar (el resto funciona).');})();
// ---- Compatibilidad: solo se definen si la base no los trae
if(typeof PFX==='undefined')var PFX='';
if(typeof V4==='undefined')var V4={};
if(typeof VAL==='undefined')var VAL={};
if(typeof window._nvP!=='function')window._nvP=function(x){return x==null||!isFinite(x)?'—':(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(1).replace('.',',')+'%';};
if(typeof window._nvN!=='function')window._nvN=function(x){return Math.round(x||0).toLocaleString('es-AR');};
if(typeof window._valDe!=='function')window._valDe=function(){return null;};
if(typeof window._valPill!=='function')window._valPill=function(x){return x&&x.est&&x.est!=='sin'?'<span class="nvchip" style="font-size:.66rem;padding:0 6px">'+x.est+'</span>':'<span style="color:var(--text3)">—</span>';};
if(typeof window._vsErn!=='function')window._vsErn=function(){return null;};
if(typeof window.fetchFinnhub!=='function')window.fetchFinnhub=async function(sym){if(typeof FBASE==='undefined'||typeof FKEY==='undefined')throw new Error('sin clave de Finnhub');var r=await fetchWithTimeout(FBASE+'/quote?symbol='+encodeURIComponent(sym)+'&token='+FKEY,{},10000);var q=await r.json();return {price:q&&q.c>0?q.c:null};};
function _senEsc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function _senCalPill(tk){try{if(typeof _estCalPill==='function')return _estCalPill(tk);}catch(e){}return '<span class="mu">—</span>';}
var _senRefT=null;function _senRef(){try{_senLabRender();}catch(e){}try{wlsRender();}catch(e){}try{if(typeof estRender==='function'&&document.getElementById('page-estrategia'))estRender();}catch(e){}}
if(typeof window._v4Soon!=='function'){var _senSoonT=null;window._v4Soon=function(){clearTimeout(_senSoonT);_senSoonT=setTimeout(function(){try{wlsRender();}catch(e){}},200);};}
// Lista de seguimiento propia del paquete (no pisa la "cartera ideal" que tenga la base)
var WLS={d:{items:[]},cargado:false,msg:''};

// ════════ 1) Señales técnicas y laboratorio ════════
// ─── 📊 Señales técnicas (RSI · MM200 · MACD · Koncorde) con prueba hacia atrás ─────────────
// Sin puntaje total: cada indicador se muestra solo, con cuántas veces dio señal en el pasado y qué pasó a las 20 ruedas.
var _stRaw={};
async function _stOhlc(tk,s){
  if(_stRaw[tk])return _stRaw[tk];var cat=_phCat(s),rows=[];
  if(cat){try{var r=await fetchWithTimeout('https://data912.com/historical/'+cat+'/'+encodeURIComponent(tk),{headers:{Accept:'application/json'}},15000);
    if(r.ok){var a=await r.json();(Array.isArray(a)?a:[]).forEach(function(x){var c=parseFloat(x.c);if(x.date&&c>0)rows.push({d:x.date,h:parseFloat(x.h)||c,l:parseFloat(x.l)||c,c:c,v:parseFloat(x.v)||0});});}}catch(e){}}
  rows.sort(function(a,b){return a.d<b.d?-1:1;});if(rows.length)_stRaw[tk]=rows;return rows;
}
function _stEma(a,n){var k=2/(n+1),o=[],p=null;for(var i=0;i<a.length;i++){if(a[i]==null){o.push(null);continue;}p=p==null?a[i]:a[i]*k+p*(1-k);o.push(p);}return o;}
function _stRsi(c,n){n=n||14;var o=[],g=0,l=0;for(var i=0;i<c.length;i++){if(i===0){o.push(null);continue;}var d=c[i]-c[i-1],up=Math.max(d,0),dn=Math.max(-d,0);
  if(i<=n){g+=up;l+=dn;if(i===n){g/=n;l/=n;o.push(l===0?100:100-100/(1+g/l));}else o.push(null);}
  else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;o.push(l===0?100:100-100/(1+g/l));}}return o;}
function _stSma(c,n){var o=[],s=0;for(var i=0;i<c.length;i++){s+=c[i];if(i>=n)s-=c[i-n];o.push(i>=n-1?s/n:null);}return o;}
function _stMacd(c){var e12=_stEma(c,12),e26=_stEma(c,26),m=c.map(function(_,i){return i>=25?e12[i]-e26[i]:null;}),sg=_stEma(m,9);return {m:m,s:sg};}
// Koncorde simplificado (Blai5): "manos fuertes" (azul) y "manos débiles" (verde) a partir de volumen y variación de precio.
function _stKonc(rows){var nvi=[1],pvi=[1];
  for(var i=1;i<rows.length;i++){var r=rows[i].c/rows[i-1].c-1;if(!isFinite(r)||r>0.8||r<-0.45)r=0;
    nvi.push(rows[i].v<rows[i-1].v?nvi[i-1]*(1+r):nvi[i-1]);pvi.push(rows[i].v>rows[i-1].v?pvi[i-1]*(1+r):pvi[i-1]);}
  var osc=function(x){var e=_stEma(x,15);return x.map(function(_,i){if(i<90)return null;var w=x.slice(i-89,i+1),mx=Math.max.apply(null,w),mn=Math.min.apply(null,w);return mx>mn?(x[i]-e[i])*100/(mx-mn):0;});};
  return {azul:osc(nvi),verde:osc(pvi)};}
// eventos: días en que la condición pasa de falsa a verdadera (mínimo 10 ruedas entre eventos)
function _stEv(n,fn){var ev=[],last=-99;for(var i=1;i<n;i++){if(fn(i)&&!fn(i-1)&&i-last>=10){ev.push(i);last=i;}}return ev;}
function _stBack(ev,usd,H){var rs=[];ev.forEach(function(i){if(i+H<usd.length)rs.push(usd[i+H]/usd[i]-1);});
  if(!rs.length)return {n:0};var s=0,w=0;rs.forEach(function(x){s+=x;if(x>0)w++;});return {n:rs.length,avg:s/rs.length*100,win:w/rs.length*100};}
function _stWma(c,n){var o=[],den=n*(n+1)/2;for(var i=0;i<c.length;i++){if(i<n-1){o.push(null);continue;}var a=0;for(var k=0;k<n;k++)a+=c[i-n+1+k]*(k+1);o.push(a/den);}return o;}
// Motor de señales: devuelve, para cada rueda, si ese día ocurrió cada evento. Se usa igual en el panel de cada activo y en el laboratorio.
// Las divergencias se marcan el día en que el pico/valle queda confirmado (5 ruedas después), nunca antes: no usan datos del futuro.
function _stMotor(c,az){
  var n=c.length,rsi=_stRsi(c),ema=_stEma(c,200).map(function(v,i){return i>=199?v:null;}),wma=_stWma(c,21),mc=_stMacd(c),ok=function(v){return v!=null&&isFinite(v);};
  var E={};['rsiBuy','rsiSell','macdUp','macdDn','macdBuyF','macdSellF','konBuy','konSell','wmaUp','wmaDn','emaUp','emaDn','divBull','divBear'].forEach(function(k){E[k]=new Array(n).fill(false);});
  for(var i=1;i<n;i++){
    if(ok(rsi[i])&&ok(rsi[i-1])){E.rsiBuy[i]=rsi[i]<30&&rsi[i-1]>=30;E.rsiSell[i]=rsi[i]>70&&rsi[i-1]<=70;}
    if(ok(mc.s[i])&&ok(mc.s[i-1])){var up=mc.m[i]>mc.s[i]&&mc.m[i-1]<=mc.s[i-1],dn=mc.m[i]<mc.s[i]&&mc.m[i-1]>=mc.s[i-1];E.macdUp[i]=up;E.macdDn[i]=dn;E.macdBuyF[i]=up&&mc.m[i]<0;E.macdSellF[i]=dn&&mc.m[i]>0;}
    if(az&&ok(az[i])&&ok(az[i-1])){E.konBuy[i]=az[i]>0&&az[i-1]<=0;E.konSell[i]=az[i]<0&&az[i-1]>=0;}
    if(ok(wma[i])&&ok(wma[i-1])){E.wmaUp[i]=c[i]>wma[i]&&c[i-1]<=wma[i-1];E.wmaDn[i]=c[i]<wma[i]&&c[i-1]>=wma[i-1];}
    if(ok(ema[i])&&ok(ema[i-1])){E.emaUp[i]=c[i]>ema[i]&&c[i-1]<=ema[i-1];E.emaDn[i]=c[i]<ema[i]&&c[i-1]>=ema[i-1];}
  }
  var W=5,pl=null,ph=null;
  for(var k=W*2;k<n;k++){var j=k-W,lo=true,hi=true;
    for(var q=j-W;q<=j+W;q++){if(q===j)continue;if(c[q]<c[j])lo=false;if(c[q]>c[j])hi=false;}
    if(lo&&ok(rsi[j])){if(pl&&j-pl.j>=5&&j-pl.j<=60&&c[j]<pl.c&&rsi[j]>pl.r&&pl.r<50)E.divBull[k]=true;pl={j:j,c:c[j],r:rsi[j]};}
    if(hi&&ok(rsi[j])){if(ph&&j-ph.j>=5&&j-ph.j<=60&&c[j]>ph.c&&rsi[j]<ph.r&&ph.r>50)E.divBear[k]=true;ph={j:j,c:c[j],r:rsi[j]};}}
  return {E:E,rsi:rsi,ema:ema,wma:wma,m:mc.m,sg:mc.s};
}
async function _stCalc(tk){
  var s=getSector(tk),S=await _phSerie(tk,s),R=await _stOhlc(tk,s);
  if(!S||!S.ser||S.ser.length<30)return {err:'Hay '+(S&&S.ser?S.ser.length:0)+' ruedas de historial y necesito al menos 30 para el RSI y el MACD (para la EMA200 hacen falta ~210). Cuando junte más datos aparece solo.'};
  var d=S.ser.map(function(x){return x[0];}),c=S.ser.map(function(x){return x[1];}),n=c.length,H=20;
  var kz=null,kmap={};
  if(R.length>150&&n>=150){kz=_stKonc(R);R.forEach(function(r,i){kmap[r.d]=kz.azul[i];});}
  var az=d.map(function(x){return kmap[x]!=null?kmap[x]:null;});
  var M=_stMotor(c,kz?az:null),E=M.E,rsi=M.rsi,ema=M.ema,wma=M.wma,ok=function(v){return v!=null&&isFinite(v);};
  var base=[];for(var i=0;i+H<n;i++)base.push(c[i+H]/c[i]-1);var bavg=base.length?base.reduce(function(a,b){return a+b;},0)/base.length*100:0,bwin=base.length?base.filter(function(x){return x>0;}).length/base.length*100:0;
  var last=n-1,rc=function(a){return ok(a[last])?a[last]:null;};
  var rec=function(a){for(var q=Math.max(0,n-5);q<n;q++)if(a[q])return true;return false;};
  var evd=function(t,a,dir){return {t:t,f:function(i){return a[i];},on:rec(a),dir:dir,evArr:a};};
  var def=[
   {k:'rsi',nom:'RSI (14)',hoy:rc(rsi)!=null?rc(rsi).toFixed(0):'—',ev:[evd('Sobreventa (RSI cruza bajo 30)',E.rsiBuy,1),evd('Sobrecompra (RSI cruza sobre 70)',E.rsiSell,-1)]},
   n<210?null:{k:'ema',nom:'EMA200',hoy:ok(ema[last])?(c[last]>ema[last]?'EMA200 ▲ ':'EMA200 ▼ ')+(c[last]>ema[last]?'+':'')+((c[last]/ema[last]-1)*100).toFixed(1).replace('.',',')+'%':'—',ev:[evd('Precio cruza hacia arriba la EMA200',E.emaUp,1),evd('Precio cruza hacia abajo la EMA200',E.emaDn,-1)]},
   {k:'wma',nom:'WMA21',hoy:ok(wma[last])?(c[last]>wma[last]?'Precio sobre la WMA21':'Precio bajo la WMA21'):'—',ev:[evd('Precio cruza hacia arriba la WMA21',E.wmaUp,1),evd('Precio cruza hacia abajo la WMA21',E.wmaDn,-1)]},
   {k:'macd',nom:'MACD (12,26,9)',hoy:ok(M.m[last])&&ok(M.sg[last])?(M.m[last]>M.sg[last]?'MACD sobre su señal':'MACD bajo su señal'):'—',ev:[evd('MACD cruza hacia arriba su señal',E.macdUp,1),evd('MACD cruza hacia abajo su señal',E.macdDn,-1)]}
  ].filter(Boolean);
  if(kz)def.push({k:'konc',nom:'Koncorde (manos fuertes)',hoy:ok(az[last])?(az[last]>0?'Fuertes comprando ('+az[last].toFixed(0)+')':'Fuertes vendiendo ('+az[last].toFixed(0)+')'):'—',ev:[evd('Manos fuertes pasan a comprar (azul cruza sobre 0)',E.konBuy,1),evd('Manos fuertes pasan a vender (azul cruza bajo 0)',E.konSell,-1)]});
  def.push({k:'div',nom:'Divergencias (RSI)',hoy:rec(E.divBull)?'Divergencia alcista reciente':rec(E.divBear)?'Divergencia bajista reciente':'Sin divergencia reciente',ev:[evd('Divergencia alcista (precio hace mínimo más bajo, RSI más alto)',E.divBull,1),evd('Divergencia bajista (precio hace máximo más alto, RSI más bajo)',E.divBear,-1)]});
  def.forEach(function(g){g.ev.forEach(function(e){var iv=_stEv(n,e.f);e.idx=iv;e.bt=_stBack(iv,c,H);});});
  return {E:E,def:def,base:{avg:bavg,win:bwin,n:base.length},desde:d[0],hasta:d[last],H:H,d:d,c:c,ema:ema,wma:wma,hoy:{rsi:rc(rsi),ema:ok(ema[last])?(c[last]/ema[last]-1)*100:null,wma:ok(wma[last])?(c[last]/wma[last]-1)*100:null,mUp:ok(M.sg[last])?M.m[last]>M.sg[last]:null,az:ok(az[last])?az[last]:null,konc:!!kz,dB:rec(E.divBull),dS:rec(E.divBear)}};
}
function stCerrar(){var o=document.getElementById('st-modal');if(o){o.style.display='none';}if(window._mcChart){try{window._mcChart.destroy();}catch(e){}window._mcChart=null;}if(window._stChart){try{window._stChart.destroy();}catch(e){}window._stChart=null;}}
var _stR=null,_stSel='';
var _stAyuda={rsi:'RSI: mide qué tan rápido subió o bajó el precio en las últimas 14 ruedas. Menos de 30 = cayó mucho (sobreventa); más de 70 = subió mucho (sobrecompra).',
 ema:'EMA200: media exponencial de 200 ruedas (da más peso a lo reciente que una media común). Precio por encima = tendencia larga alcista; por debajo, bajista.',
 wma:'WMA21: media ponderada de 21 ruedas (más peso a los últimos días). Cuando el precio la cruza hacia arriba suele marcar una mejora de corto plazo; hacia abajo, un deterioro.',
 macd:'MACD: compara una media rápida con una lenta. Cuando la rápida cruza hacia arriba a su "señal", suele indicar que la suba toma fuerza; hacia abajo, que la pierde.',
 konc:'Koncorde (simplificado): usa el volumen para estimar si los jugadores grandes ("manos fuertes") están comprando o vendiendo. Azul sobre 0 = comprando.',
 div:'Divergencia: el precio hace un nuevo mínimo pero el RSI no (alcista: la caída pierde fuerza), o hace un nuevo máximo pero el RSI no (bajista). Se marca 5 ruedas después del pico, cuando ya está confirmado.'};
function _stVer(e,dir,base){var b=e.bt;if(b.n<10)return {t:'Pocos casos ('+b.n+')',c:'var(--text3)',i:'•'};var dif=b.avg-base.avg;
  if(Math.abs(dif)<1)return {t:'Da igual: no cambia nada frente a un día cualquiera',c:'var(--text3)',i:'–'};
  var ok=dir>0?dif>0:dif<0;return {t:ok?'Funcionó: '+(dir>0?'subió más':'cayó más')+' que un día normal':'No funcionó: '+(dir>0?'rindió peor':'rindió mejor')+' que un día normal',c:ok?'var(--accent)':'var(--red)',i:ok?'✔':'✖'};}
function stSel(k){_stSel=k;stGrafico();var b=document.querySelectorAll('#st-modal [data-sk]');for(var i=0;i<b.length;i++)b[i].style.opacity=b[i].getAttribute('data-sk')===k?'1':'.45';}
function stGrafico(){
  var R=_stR,cv=document.getElementById('st-cv');if(!R||!cv||typeof Chart==='undefined')return;
  if(window._stChart){try{window._stChart.destroy();}catch(e){}}
  var N=Math.min(R.c.length,420),o0=R.c.length-N,lab=R.d.slice(o0),up=lab.map(function(){return null;}),dn=lab.map(function(){return null;});
  var g=R.def.filter(function(x){return x.k===_stSel;})[0];
  if(g)g.ev.forEach(function(e){(e.idx||[]).forEach(function(i){if(i>=o0){(e.dir>0?up:dn)[i-o0]=R.c[i];}});});
  var css=getComputedStyle(document.documentElement),ac=css.getPropertyValue('--accent').trim()||'#00e676',rd=css.getPropertyValue('--red').trim()||'#ff5252';
  var ds=[{label:'Precio (USD)',data:R.c.slice(o0),borderColor:'#7aa2ff',borderWidth:1.5,pointRadius:0,tension:.1},
    {label:'EMA200',data:R.ema.slice(o0),borderColor:'#e3b341',borderWidth:1,borderDash:[4,3],pointRadius:0},{label:'WMA21',data:R.wma.slice(o0),borderColor:'#a78bfa',borderWidth:1,pointRadius:0},
    {label:'Señal de entrada',data:up,showLine:false,pointStyle:'triangle',pointRadius:7,backgroundColor:ac,borderColor:ac},
    {label:'Señal de salida',data:dn,showLine:false,pointStyle:'triangle',pointRadius:7,rotation:180,backgroundColor:rd,borderColor:rd}];
  window._stChart=new Chart(cv,{type:'line',data:{labels:lab,datasets:ds},options:{responsive:true,maintainAspectRatio:false,spanGaps:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{boxWidth:10,font:{size:10}}}},scales:{x:{ticks:{maxTicksLimit:6,font:{size:9}}},y:{ticks:{font:{size:9}}}}}});
}
async function stAbrir(tk){
  var o=document.getElementById('st-modal');
  if(!o){o=document.createElement('div');o.id='st-modal';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px';
    o.onclick=function(e){if(e.target===o)stCerrar();};document.body.appendChild(o);document.addEventListener('keydown',function(e){if(e.key==='Escape')stCerrar();});}
  o.style.display='flex';var box=function(x){return '<div style="background:var(--surface);border:1px solid var(--border);border-radius:14px;width:min(860px,100%);max-height:94vh;overflow:auto;padding:14px 16px;color:var(--text)">'+x+'</div>';};
  var tkS=String(tk).replace(/[<>&"]/g,'');
  o.innerHTML=box('<b>📊 Señales técnicas · '+tkS+'</b><div style="color:var(--text3);margin-top:10px">Calculando con el historial…</div>');
  var R;try{R=await _stCalc(tk);}catch(e){R={err:'No pude calcularlo ('+(e&&e.message||e)+').'};}
  var f1=function(x){return (x>0?'+':'')+x.toFixed(1).replace('.',',')+'%';},mono='font-family:var(--mono)';
  var h='<div style="display:flex;align-items:center;gap:10px"><b style="font-size:1.05rem">📊 Señales técnicas · '+tkS+'</b><button class="btn btn-sm" style="margin-left:auto" onclick="stCerrar()">✕</button></div>';
  if(R.err){o.innerHTML=box(h+'<div style="color:var(--text2);margin-top:12px">'+R.err+'</div>');return;}
  _stR=R;
  // 1) Resumen
  var act=[];R.def.forEach(function(g){g.ev.forEach(function(e){if(e.on)act.push({g:g,e:e});});});
  h+='<div style="margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid '+(act.length?'#e3b341':'var(--border)')+';background:'+(act.length?'rgba(227,179,65,.1)':'transparent')+';font-size:.86rem">'+
    (act.length?'<b>Hoy:</b> '+act.map(function(x){return '<span style="color:'+(x.e.dir>0?'var(--accent)':'var(--red)')+';font-weight:700">'+x.g.nom.split(' (')[0]+(x.e.dir>0?' ↑ ':' ↓ ')+'</span>'+x.e.t.replace(/ \(.*\)/,'').replace(/^(\w)/,function(m){return m.toLowerCase();}).replace(/^(RSI|MACD)/i,function(m){return m.toUpperCase();});}).join(' · ')+'<div style="color:var(--text3);font-size:.72rem;margin-top:3px">Mirá abajo si esa señal funcionó en el pasado con esta acción.</div>':'<b>Hoy:</b> sin señales nuevas. <span style="color:var(--text3)">Nada que llame la atención en este momento.</span>')+'</div>';
  // 2) Estado hoy con indicadores visuales
  var H=R.hoy,cel=function(t,body){return '<div style="flex:1;min-width:150px;padding:8px 10px;border:1px solid var(--border);border-radius:10px"><div style="font-size:.64rem;color:var(--text3);text-transform:uppercase;letter-spacing:.06em">'+t+'</div>'+body+'</div>';};
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">';
  if(H.rsi!=null)h+=cel('RSI (14)','<div style="'+mono+';font-size:1.05rem;font-weight:700">'+H.rsi.toFixed(0)+'</div><div style="position:relative;height:8px;border-radius:4px;margin-top:5px;background:linear-gradient(90deg,rgba(0,230,118,.55) 0 30%,rgba(122,156,197,.25) 30% 70%,rgba(255,82,82,.55) 70% 100%)"><div style="position:absolute;left:calc('+Math.max(0,Math.min(100,H.rsi))+'% - 2px);top:-3px;width:4px;height:14px;background:var(--text);border-radius:2px"></div></div><div style="display:flex;justify-content:space-between;font-size:.58rem;color:var(--text3);margin-top:2px"><span>sobreventa</span><span>sobrecompra</span></div>');
  if(H.ema!=null)h+=cel('EMA200','<div style="'+mono+';font-size:1.05rem;font-weight:700;color:'+(H.ema>=0?'var(--accent)':'var(--red)')+'">EMA200 '+(H.ema>=0?'▲ ':'▼ ')+f1(H.ema)+'</div><div style="font-size:.7rem;color:var(--text2);margin-top:5px">'+(H.ema>=0?'Precio por encima: tendencia larga alcista':'Precio por debajo: tendencia larga bajista')+'</div>');
  if(H.wma!=null)h+=cel('WMA21','<div style="'+mono+';font-size:1.05rem;font-weight:700;color:'+(H.wma>=0?'var(--accent)':'var(--red)')+'">'+(H.wma>=0?'▲ ':'▼ ')+f1(H.wma)+'</div><div style="font-size:.7rem;color:var(--text2);margin-top:5px">'+(H.wma>=0?'Precio sobre su media corta':'Precio bajo su media corta')+'</div>');
  if(H.mUp!=null)h+=cel('MACD','<div style="'+mono+';font-size:1.05rem;font-weight:700;color:'+(H.mUp?'var(--accent)':'var(--red)')+'">'+(H.mUp?'↗ Con fuerza':'↘ Pierde fuerza')+'</div><div style="font-size:.7rem;color:var(--text2);margin-top:5px">'+(H.mUp?'Sobre su línea de señal':'Bajo su línea de señal')+'</div>');
  if(H.az!=null)h+=cel('Koncorde','<div style="'+mono+';font-size:1.05rem;font-weight:700;color:'+(H.az>0?'var(--accent)':'var(--red)')+'">'+(H.az>0?'▲ Fuertes comprando':'▼ Fuertes vendiendo')+'</div><div style="font-size:.7rem;color:var(--text2);margin-top:5px">Azul '+H.az.toFixed(0)+' (0 es el cambio)</div>');
  h+=cel('Divergencia (RSI)','<div style="'+mono+';font-size:.95rem;font-weight:700;color:'+(H.dB?'var(--accent)':H.dS?'var(--red)':'var(--text3)')+'">'+(H.dB?'↗ Alcista reciente':H.dS?'↘ Bajista reciente':'Ninguna reciente')+'</div><div style="font-size:.7rem;color:var(--text2);margin-top:5px">Últimas 5 ruedas</div>');
  h+='</div>';
  try{h+=_mcHtml(tk,R);}catch(e){}
  // 3) Gráfico con selector
  var sel=_stSel&&R.def.some(function(x){return x.k===_stSel;})?_stSel:(act[0]?act[0].g.k:'macd');if(!R.def.some(function(x){return x.k===sel;}))sel=R.def[0].k;_stSel=sel;
  h+='<div style="margin-top:12px;display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="font-size:.72rem;color:var(--text3)">Ver cruces de:</span>'+R.def.map(function(x){return '<button class="btn btn-sm" data-sk="'+x.k+'" style="padding:2px 9px;opacity:'+(x.k===sel?1:.45)+'" onclick="stSel(\''+x.k+'\')">'+x.nom.split(' (')[0]+'</button>';}).join('')+'<span style="font-size:.66rem;color:var(--text3);margin-left:auto">▲ entrada · <span style="display:inline-block;transform:rotate(180deg)">▲</span> salida</span></div>'+
    '<div style="position:relative;height:210px;margin-top:6px"><canvas id="st-cv"></canvas></div>';
  // 4) Tarjetas: entradas / salidas, activas primero
  h+='<div style="font-size:.74rem;color:var(--text3);margin:12px 0 6px">Cada tarjeta dice cuántas veces dio esa señal y qué pasó <b>20 ruedas después</b>. Referencia: un día cualquiera rindió <b>'+f1(R.base.avg)+'</b> y subió el <b>'+Math.round(R.base.win)+'%</b> de las veces. Historial en USD de '+R.desde+' a '+R.hasta+'.</div>';
  [[1,'🟢 Señales de entrada (podrían marcar un buen momento para comprar)'],[-1,'🔴 Señales de salida o cuidado']].forEach(function(gr){
    var L=[];R.def.forEach(function(g){g.ev.forEach(function(e){if(e.dir===gr[0])L.push({g:g,e:e});});});if(!L.length)return;
    L.sort(function(a,b){return (b.e.on?1:0)-(a.e.on?1:0);});
    h+='<div style="font-size:.76rem;font-weight:700;margin:10px 0 5px">'+gr[1]+'</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px">'+L.map(function(x){var e=x.e,b=e.bt,v=_stVer(e,gr[0],R.base);
      return '<div style="border:1px solid '+(e.on?'#e3b341':'var(--border)')+';border-radius:10px;padding:8px 10px;font-size:.76rem"><div style="display:flex;gap:6px;align-items:center"><b>'+x.g.nom.split(' (')[0]+'</b>'+(e.on?'<span style="background:#e3b341;color:#0b1120;border-radius:4px;padding:0 5px;font-weight:800;font-size:.64rem">ACTIVA</span>':'')+'</div><div style="color:var(--text3);font-size:.7rem;margin:2px 0 5px">'+e.t+'</div>'+
        '<div style="color:'+v.c+';font-weight:700">'+v.i+' '+v.t+'</div>'+(b.n>=10?'<div style="'+mono+';font-size:.7rem;color:var(--text2);margin-top:4px">'+b.n+' casos · prom. '+f1(b.avg)+' · subió '+Math.round(b.win)+'%</div>':'')+'</div>';}).join('')+'</div>';
  });
  // 5) Ayuda
  h+='<details style="margin-top:12px;font-size:.74rem;color:var(--text2)"><summary style="cursor:pointer;color:var(--text3)">❓ ¿Qué es cada indicador?</summary><div style="margin-top:6px;line-height:1.5">'+['rsi','ema','wma','macd','konc','div'].map(function(k){return '<div style="margin-bottom:4px">'+_stAyuda[k]+'</div>';}).join('')+'</div></details>'+
    '<div style="color:var(--text3);font-size:.68rem;margin-top:10px">Es historia de este activo, no una predicción: con pocos casos o diferencias chicas (menos de 1 punto) la señal no aporta.</div>';
  o.innerHTML=box(h);stGrafico();try{_mcGrafico();}catch(e){}
}
// Aviso en la fila: SOLO señales combinadas que pasaron el laboratorio (criterio fijo). Sin laboratorio corrido o sin aprobadas, no hay avisos.
var ST_CHIP={},_stDone={},_stRunning=false,ST_ACT={};
function nvSenales(){var cw=document.getElementById('nv-cards');if(!cw)return;var card=document.getElementById('nv-sig'),k=Object.keys(ST_ACT).filter(function(t){return ST_ACT[t]&&ST_ACT[t].length;});
  if(!k.length){if(card)card.style.display='none';return;}
  if(!card){card=document.createElement('div');card.className='card';card.id='nv-sig';}
  var top=document.querySelector('#nv-root .nvdist');if(top&&top.parentNode){top.parentNode.insertBefore(card,top);card.style.cssText='margin:0 0 .8rem;padding:9px 14px;border-left:3px solid #e3b341';}else{cw.insertBefore(card,cw.firstChild);}
  card.style.display='';
  card.innerHTML='<div style="font-size:.78rem;line-height:1.9"><b>🚦 Señales validadas hoy</b> <span style="color:var(--text3);font-size:.66rem">(pasaron la prueba del laboratorio)</span><br>'+k.map(function(t){var a=ST_ACT[t],buy=a.filter(function(x){return x.r.dir>0;}).length,sell=a.length-buy;
    return '<span class="nvchip" style="margin-right:6px;cursor:pointer" onclick="stAbrir(\''+t+'\')">'+(buy&&sell?'⚖':(buy?'🟢':'🔴'))+' <b>'+t+'</b></span>';}).join('')+'</div>';}
async function stChips(){
  if(_stRunning||!NV_ROWS||!NV_ROWS.length||!LAB.res)return;_stRunning=true;var cambio=false;
  try{
    var T=NV_ROWS.filter(function(o){return o.rv&&!_stDone[o.t]&&_phCat(getSector(o.t));});
    for(var i=0;i<T.length;i++){var o=T[i];_stDone[o.t]=1;
      try{var R=await _stCalc(o.t);if(R.err||!R.E)continue;var g=_labGrupo(o.t),n=R.c.length,act=[];
        LAB_REGLAS.forEach(function(r){var x=LAB.res.reglas[r.id]&&LAB.res.reglas[r.id][g];if(!x||x.st!=='ok')return;var ev=_labEventos(R.E,n,r);
          if(ev.length&&ev[ev.length-1]>=n-LAB_P.ventana){var q=ev[ev.length-1];act.push({r:r,x:x});_labLogAgregar(o.t,r.id,R.d[q],R.c[q]);}});
        ST_ACT[o.t]=act;
        if(act.length){var B=act.filter(function(a){return a.r.dir>0;}),V=act.filter(function(a){return a.r.dir<0;});
          var niv=function(L){var o2={fuerte:3,moderada:2,debil:1},m=0,k='debil';L.forEach(function(a){var v=o2[a.x.ev||'debil'];if(v>m){m=v;k=a.x.ev||'debil';}});return k;};
          var tipDe=function(L){return L.map(function(a){return a.r.nom+': '+(a.x.val.m>0?'+':'')+a.x.val.m.toFixed(1).replace('.',',')+' pts vs. lo normal a 3 meses ('+a.x.val.n+' casos, verificación; evidencia '+(LAB_EVN[a.x.ev||'debil'])+')';}).join(' | ').replace(/"/g,'');};
          var mk=function(L,dir){if(!L.length)return '';var nv=niv(L);
            return '<span class="nvchip" style="padding:0 5px;margin-left:4px;font-size:.66rem;color:'+(dir>0?'var(--accent)':'var(--red)')+';'+(nv==='debil'?'opacity:.6;border-style:dashed':nv==='fuerte'?'font-weight:800':'')+'" title="Señal validada, evidencia '+LAB_EVN[nv]+': '+tipDe(L)+'" onclick="event.stopPropagation();stAbrir(\''+o.t+'\')">'+(dir>0?'🟢 Compra':'🔴 Venta')+(L.length>1?' ×'+L.length:'')+' · '+LAB_EVN[nv]+'</span>';};
          ST_CHIP[o.t]=(B.length&&V.length)?'<span class="nvchip" style="padding:0 5px;margin-left:4px;font-size:.66rem;color:var(--text3)" title="Hay una señal validada de compra y otra de venta al mismo tiempo: se contradicen. Mirá el detalle en 📊." onclick="event.stopPropagation();stAbrir(\''+o.t+'\')">⚖ Señales contradictorias</span>':mk(B,1)+mk(V,-1);cambio=true;}
      }catch(e){}
      await new Promise(function(r){setTimeout(r,300);});
    }
  }finally{_stRunning=false;}
  try{nvSenales();}catch(e){}try{_labLogEvaluar();}catch(e){}
  if(cambio){try{nvRender();}catch(e){}}
}

// ─── 🧪 Laboratorio de señales: prueba combinaciones con criterio de aprobación fijado de antemano ─────────────
// Reglas, ventana y umbrales están FIJOS (no se ajustan después de ver resultados). Solo lo que pasa la prueba se muestra como señal.
var LAB_REGLAS=[
  {id:'C1',dir:1,nom:'MACD fuerte + Koncorde',c:['macdBuyF','konBuy']},
  {id:'C2',dir:1,nom:'MACD fuerte + Koncorde + WMA21',c:['macdBuyF','konBuy','wmaUp']},
  {id:'C3',dir:1,nom:'RSI baja de 30',c:['rsiBuy']},
  {id:'C4',dir:1,nom:'Divergencia alcista + MACD',c:['divBull','macdUp']},
  {id:'V1',dir:-1,nom:'MACD fuerte + Koncorde',c:['macdSellF','konSell']},
  {id:'V2',dir:-1,nom:'MACD fuerte + Koncorde + WMA21',c:['macdSellF','konSell','wmaDn']},
  {id:'V3',dir:-1,nom:'Divergencia bajista + MACD',c:['divBear','macdDn']}];
var LAB_P={ventana:5,sep:20,H:60,corte:'2021-12-31',costo:1.8,nMin:100,mitad:0.5,anosMin:3,anoEv:5,pctAnos:0.6};
var LAB_AR=['GGAL','YPFD','PAMP','BMA','TXAR','ALUA','CEPU','TGSU2','LOMA','SUPV','COME','EDN','CRES','TECO2','VALO','BYMA','TRAN','MIRG','BBAR','CVH'];
var LAB_CED=['AAPL','MSFT','GOOGL','AMZN','META','NVDA','TSLA','KO','MCD','NFLX','MELI','AMD','BABA','XOM','CVX','WMT','COST','V','MA','JPM','HD','SPY','QQQ','EWZ','IWM','PFE','MRK','JNJ','ORCL','INTC','CSCO','QCOM','BA','VIST','PLTR','DIS'];
var LAB={res:null,busy:false,msg:'',log:[]};
function _labLeer(){try{LAB.res=JSON.parse(localStorage.getItem(PFX+'lab_v1')||'null');}catch(e){LAB.res=null;}try{LAB.log=JSON.parse(localStorage.getItem(PFX+'lab_log')||'[]')||[];}catch(e){LAB.log=[];}}
_labLeer();
setTimeout(function(){try{if(!LAB.res)sbGetConfig('lab_senales').then(function(v){if(v&&v.reglas&&!LAB.res){LAB.res=v;try{localStorage.setItem(PFX+'lab_v1',JSON.stringify(v));}catch(e){}}});if(!LAB.log.length)sbGetConfig('lab_log').then(function(v){if(Array.isArray(v)&&v.length&&!LAB.log.length){LAB.log=v;try{localStorage.setItem(PFX+'lab_log',JSON.stringify(v));}catch(e){}}});}catch(e){}},5000);
function _labGrupo(tk){return getSector(tk)==='argentina'?'ar':'ced';}
// Eventos de una regla: el día en que todas sus señales ocurrieron dentro de una ventana de 5 ruedas (una vez por episodio, separados 20 ruedas).
function _labEventos(E,n,r){var W=LAB_P.ventana,cond=function(i){for(var k=0;k<r.c.length;k++){var a=E[r.c[k]],ok=false;for(var q=Math.max(0,i-W+1);q<=i;q++)if(a[q]){ok=true;break;}if(!ok)return false;}return true;},out=[],last=-99,prev=false;
  for(var i=0;i<n;i++){var c=cond(i);if(c&&!prev&&i-last>=LAB_P.sep){out.push(i);last=i;}prev=c;}return out;}
function _labAnalizarActivo(d,c,az){
  var M=_stMotor(c,az),n=c.length,H=LAB_P.H,res={};
  var fwd=function(i){return i+H<n?c[i+H]/c[i]-1:null;};
  var sc={cal:[0,0],val:[0,0]};for(var i=0;i+H<n;i++){var p=d[i]<=LAB_P.corte?'cal':'val';sc[p][0]+=fwd(i);sc[p][1]++;}
  var bm={cal:sc.cal[1]?sc.cal[0]/sc.cal[1]:null,val:sc.val[1]?sc.val[0]/sc.val[1]:null};
  LAB_REGLAS.forEach(function(r){var ev=_labEventos(M.E,n,r),L=[];ev.forEach(function(i){var f=fwd(i);if(f==null)return;var p=d[i]<=LAB_P.corte?'cal':'val';if(bm[p]==null)return;L.push({p:p,y:d[i].slice(0,4),mo:d[i].slice(0,7),x:(f-bm[p])*100*r.dir});});res[r.id]=L;});
  return res;
}
function _labStats(L){var n=L.length;if(!n)return {n:0};var m=L.reduce(function(s,v){return s+v.x;},0)/n,w=L.filter(function(v){return v.x>0;}).length/n*100;return {n:n,m:m,w:w};}
function _labVeredicto(cal,val,anos){
  if(cal.n<LAB_P.nMin||val.n<LAB_P.nMin)return {st:'pocos',txt:'Datos insuficientes (hacen falta '+LAB_P.nMin+' casos en cada tramo)'};
  var f=[];if(!(cal.m>0&&val.m>0))f.push('no mantuvo el signo en el tramo de verificación');
  else if(val.m<cal.m*LAB_P.mitad)f.push('el efecto cayó a menos de la mitad');
  if(val.m-LAB_P.costo<=0)f.push('no supera las comisiones');
  var ys=Object.keys(anos).filter(function(y){return anos[y].n>=LAB_P.anoEv;}),pos=ys.filter(function(y){return anos[y].m>0;}).length;
  if(ys.length<LAB_P.anosMin)f.push('pocos años con datos ('+ys.length+')');else if(pos/ys.length<LAB_P.pctAnos)f.push('solo fue positiva en '+pos+' de '+ys.length+' años');
  return f.length?{st:'no',txt:'No pasó: '+f.join('; ')}:{st:'ok',txt:'Aprobada'};
}
// Robustez: los casos que caen en el mismo mes cuentan como uno (los activos se mueven juntos). Informativo: no cambia las aprobaciones.
function _labCluster(L){var by={};L.forEach(function(e){(by[e.mo]=by[e.mo]||[]).push(e.x);});var ms=Object.keys(by).map(function(k){return by[k].reduce(function(s,v){return s+v;},0)/by[k].length;}),k=ms.length;
  if(k<6)return {k:k,m:null,t:null,pos:null};var m=ms.reduce(function(s,v){return s+v;},0)/k,sd=Math.sqrt(ms.reduce(function(s,v){return s+(v-m)*(v-m);},0)/(k-1));
  return {k:k,m:m,t:sd>0?m/(sd/Math.sqrt(k)):null,pos:ms.filter(function(v){return v>0;}).length/k*100};}
// Nivel de evidencia (regla fija): fuerte = t>=2 por meses y acertó >=55%; moderada = t>=1,5; el resto de las aprobadas es débil.
function _labEvidencia(val,cl){if(cl&&cl.t!=null){if(cl.t>=2&&val.w>=55)return 'fuerte';if(cl.t>=1.5)return 'moderada';}return 'debil';}
var LAB_EVN={fuerte:'fuerte',moderada:'moderada',debil:'débil'};
// Universo de Cedears ampliado con regla fija: los 150 más operados de la lista en vivo de data912, además de la lista base.
async function _labCedLive(){try{var r=await fetchWithTimeout('https://data912.com/live/arg_cedears',{headers:{Accept:'application/json'}},12000);if(!r.ok)return [];var a=await r.json();if(!Array.isArray(a))return [];
  return a.map(function(x){return {t:String(x.symbol||x.ticker||'').toUpperCase(),v:parseFloat(x.v||x.volume||x.q_op||x.vol||0)||0};}).filter(function(x){return /^[A-Z]{1,5}$/.test(x.t);}).sort(function(a,b){return b.v-a.v;}).slice(0,150).map(function(x){return x.t;});}catch(e){return [];}}
function _labUniverso(){var m={};
  try{estPos().L.forEach(function(o){var s=getSector(o.tk);if(['bonos','on','fci'].indexOf(s)<0)m[o.tk]=s;});}catch(e){}
  try{wlsTickers().forEach(function(t){var s=getSector(t);if(['bonos','on','fci'].indexOf(s)<0)m[t]=s;});}catch(e){}
  LAB_AR.forEach(function(t){if(!m[t])m[t]='argentina';});LAB_CED.forEach(function(t){if(!m[t])m[t]=getSector(t);});
  return m;}
async function labCorrer(){
  if(LAB.busy)return;LAB.busy=true;LAB.msg='Preparando…';try{_senRef();}catch(e){}
  try{var U=_labUniverso();LAB.msg='Buscando la lista de Cedears más operados…';try{_senRef();}catch(e){}var live=await _labCedLive();live.forEach(function(t){if(!U[t])U[t]=getSector(t);});var T=Object.keys(U),acc={},cob={ar:{act:0,kon:0},ced:{act:0,kon:0}},hechos=0;
    LAB_REGLAS.forEach(function(r){acc[r.id]={ar:[],ced:[]};});
    var sig=0,hecho=0;
    var worker=async function(){while(sig<T.length){var tk=T[sig++],g=U[tk]==='argentina'?'ar':'ced';
      try{var S=await _phSerie(tk,U[tk]);if(S&&S.ser&&S.ser.length>=400){
        var R=await _stOhlc(tk,U[tk]),d=S.ser.map(function(x){return x[0];}),c=S.ser.map(function(x){return x[1];}),az=null,kmap={};
        if(R.length>150){var kz=_stKonc(R);R.forEach(function(r,i){kmap[r.d]=kz.azul[i];});az=d.map(function(x){return kmap[x]!=null?kmap[x]:null;});}
        var rs=_labAnalizarActivo(d,c,az);LAB_REGLAS.forEach(function(r){rs[r.id].forEach(function(e){acc[r.id][g].push(e);});});cob[g].act++;if(az)cob[g].kon++;hechos++;}
      }catch(e){}
      hecho++;LAB.msg='Analizando '+hecho+' de '+T.length+' · '+tk;try{_senRef();}catch(e){}
      await new Promise(function(r){setTimeout(r,200);});}};
    await Promise.all([worker(),worker()]);
    var out={ts:Date.now(),n:hechos,cob:cob,reglas:{}};
    LAB_REGLAS.forEach(function(r){out.reglas[r.id]={};['ar','ced'].forEach(function(g){var L=acc[r.id][g],cal=_labStats(L.filter(function(e){return e.p==='cal';})),val=_labStats(L.filter(function(e){return e.p==='val';})),anos={};
      L.filter(function(e){return e.p==='val';}).forEach(function(e){(anos[e.y]=anos[e.y]||[]).push(e.x);});var A={};Object.keys(anos).forEach(function(y){A[y]={n:anos[y].length,m:anos[y].reduce(function(s,v){return s+v;},0)/anos[y].length};});
      var v=_labVeredicto(cal,val,A),cl=_labCluster(L.filter(function(e){return e.p==='val';}));out.reglas[r.id][g]={cal:cal,val:val,anos:A,st:v.st,txt:v.txt,cl:cl,ev:v.st==='ok'?_labEvidencia(val,cl):null};});});
    LAB.res=out;try{localStorage.setItem(PFX+'lab_v1',JSON.stringify(out));}catch(e){}try{sbSetConfig('lab_senales',out);}catch(e){}
    LAB.msg='';
    _stDone={};ST_CHIP={};
  }catch(e){LAB.msg='No se pudo completar: '+(e&&e.message||e);}
  LAB.busy=false;try{_senRef();}catch(e){}try{nvRender();}catch(e){}}
function _labHtml(th,td,btn){
  var f1=function(x,d){return x==null||!isFinite(x)?'—':(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(d==null?1:d).replace('.',',')+'%';},R=LAB.res;
  var h=(LAB.busy?'<button class="btn btn-sm" disabled>…</button>':'<button class="btn btn-sm" onclick="labCorrer()">'+(R?'Volver a correr':'Correr laboratorio')+'</button>')+' <span style="font-size:.7rem;color:var(--text3)">'+(LAB.msg||'Prueba 7 combinaciones fijas con las argentinas más operadas y hasta 150 Cedears. Tarda bastantes minutos.')+'</span>';
  h+='<div style="font-size:.68rem;color:var(--text3);margin:.5rem 0;line-height:1.55"><b>Reglas fijas:</b> una señal combinada cuenta cuando sus componentes aparecen dentro de '+LAB_P.ventana+' ruedas; un caso por episodio (mínimo '+LAB_P.sep+' ruedas entre casos del mismo activo); se mide el retorno a '+LAB_P.H+' ruedas contra el promedio del propio activo. Se calibra hasta 2021 y se verifica de 2022 en adelante. <b>Aprobada</b> si en la verificación: ≥'+LAB_P.nMin+' casos, mismo signo y al menos la mitad del efecto, supera '+LAB_P.costo.toString().replace('.',',')+'% de comisiones, y fue positiva en ≥'+Math.round(LAB_P.pctAnos*100)+'% de los años (mínimo '+LAB_P.anosMin+' años con ≥'+LAB_P.anoEv+' casos).</div>';
  if(R){var ap=0,tot=0;LAB_REGLAS.forEach(function(r){['ar','ced'].forEach(function(g){tot++;if(R.reglas[r.id][g].st==='ok')ap++;});});
    h+='<div style="font-size:.8rem;margin:.4rem 0"><b>'+ap+' de '+tot+'</b> pruebas aprobadas · '+R.n+' activos analizados · '+new Date(R.ts).toLocaleString('es-AR')+(R.cob?' · con datos de Koncorde: argentinas '+R.cob.ar.kon+'/'+R.cob.ar.act+', Cedears '+R.cob.ced.kon+'/'+R.cob.ced.act:'')+'</div>';
    h+='<div class="tw"><table style="width:100%;border-collapse:collapse"><thead><tr><th '+th+'>Señal</th><th '+th+'>Grupo</th><th '+th+'>Calibración (hasta 2021)</th><th '+th+'>Verificación (2022 en adelante)</th><th '+th+'>Veredicto</th></tr></thead><tbody>'+
    LAB_REGLAS.map(function(r){return ['ar','ced'].map(function(g){var x=R.reglas[r.id][g],ok=x.st==='ok';
      var cel=function(s){return s.n?s.n+' casos · '+f1(s.m)+' · acertó '+Math.round(s.w)+'%':'sin casos';};
      return '<tr><td '+td+'><b>'+(r.dir>0?'🟢 ':'🔴 ')+r.nom+'</b></td><td '+td+'>'+(g==='ar'?'Argentinas':'Cedears')+'</td><td '+td+'>'+cel(x.cal)+'</td><td '+td+'>'+cel(x.val)+(x.val.n?'<div style="font-size:.64rem;color:var(--text3)">neto de comisiones '+f1(x.val.m-LAB_P.costo)+'</div>':'')+'</td>'+
        '<td '+td+'><span style="color:'+(ok?'var(--accent)':x.st==='pocos'?'var(--text3)':'var(--red)')+';font-weight:700">'+(ok?'✔ ':x.st==='pocos'?'• ':'✖ ')+x.txt+'</span>'+(ok?'<div style="font-size:.66rem;margin-top:2px;color:'+(x.ev==='fuerte'?'var(--accent)':x.ev==='moderada'?'#e3b341':'var(--text3)')+'">Evidencia '+(LAB_EVN[x.ev]||'débil')+(x.cl&&x.cl.t!=null?' · por mes '+f1(x.cl.m)+' (t='+x.cl.t.toFixed(1).replace('.',',')+', '+x.cl.k+' meses, positivo en '+Math.round(x.cl.pos)+'%)':' · sin datos de robustez (volvé a correr)')+'</div>':'')+'</td></tr>';}).join('');}).join('')+'</tbody></table></div>';
    h+='<div style="font-size:.66rem;color:var(--text3);margin-top:.4rem">Los efectos son puntos de retorno por encima (compra) o por debajo (venta) de lo normal del propio activo a '+LAB_P.H+' ruedas. Solo las señales aprobadas aparecen como aviso en la fila de tus acciones. <b>Evidencia:</b> los casos del mismo mes cuentan como uno (los activos se mueven juntos); <i>fuerte</i> si t ≥ 2 y acertó ≥ 55%, <i>moderada</i> si t ≥ 1,5, <i>débil</i> el resto. Es informativo: no cambia lo aprobado.</div>';}
  // registro hacia adelante
  var lg=LAB.log.slice().reverse().slice(0,12);
  h+='<div style="margin-top:.9rem;font-size:.78rem"><b>📓 Registro hacia adelante</b> <span style="color:var(--text3);font-size:.68rem">cada señal aprobada que aparece se anota con su fecha; a las '+LAB_P.H+' ruedas se anota qué pasó. Las reglas no se tocan.</span></div>'+
    (lg.length?'<div class="tw" style="margin-top:.4rem"><table style="width:100%;border-collapse:collapse"><thead><tr><th '+th+'>Fecha</th><th '+th+'>Activo</th><th '+th+'>Señal</th><th '+th+'>Resultado a '+LAB_P.H+' ruedas</th></tr></thead><tbody>'+lg.map(function(e){var r=LAB_REGLAS.filter(function(x){return x.id===e.id;})[0];return '<tr><td '+td+'>'+e.f+'</td><td '+td+'><b>'+e.tk+'</b></td><td '+td+'>'+(r?(r.dir>0?'🟢 ':'🔴 ')+r.nom:e.id)+'</td><td '+td+'>'+(e.r60!=null?'<span style="color:'+((e.r60*(r?r.dir:1))>0?'var(--accent)':'var(--red)')+'">'+f1(e.r60*100)+'</span>':'<span style="color:var(--text3)">pendiente</span>')+'</td></tr>';}).join('')+'</tbody></table></div>':'<div style="font-size:.7rem;color:var(--text3);margin-top:.3rem">Todavía no hay señales registradas.</div>');
  return h;}
function _labLogAgregar(tk,id,fecha,px){if(LAB.log.some(function(e){return e.tk===tk&&e.id===id&&e.f===fecha;}))return false;LAB.log.push({tk:tk,id:id,f:fecha,px:px,r60:null});try{localStorage.setItem(PFX+'lab_log',JSON.stringify(LAB.log));}catch(e){}try{sbSetConfig('lab_log',LAB.log);}catch(e){}return true;}
async function _labLogEvaluar(){var cam=false;for(var i=0;i<LAB.log.length;i++){var e=LAB.log[i];if(e.r60!=null)continue;if((Date.now()-new Date(e.f+'T12:00:00'))/864e5<90)continue;
  try{var S=await _phSerie(e.tk,getSector(e.tk));if(!S||!S.ser)continue;var k=-1;for(var q=0;q<S.ser.length;q++){if(S.ser[q][0]>=e.f){k=q;break;}}if(k<0||k+LAB_P.H>=S.ser.length)continue;e.r60=S.ser[k+LAB_P.H][1]/S.ser[k][1]-1;cam=true;}catch(x){}}
  if(cam){try{localStorage.setItem(PFX+'lab_log',JSON.stringify(LAB.log));}catch(x){}try{sbSetConfig('lab_log',LAB.log);}catch(x){}}}


// ════════ 2) Precio de aviso y señal de compra por ticker ════════
function _v4Px(tk){try{var c=V4.px&&V4.px[tk];if(c&&c.p>0)return c.p;var v=VAL[tk];return v&&v.px>0?v.px:null;}catch(e){return null;}}
function _v4Aviso(it){if(!it||!(it.pa>0))return null;var px=_v4Px(it.tk);if(!(px>0))return null;var s=it.pd==='s',hit=s?px>=it.pa:px<=it.pa,cerca=s?px>=it.pa*0.98:px<=it.pa*1.02;return {ok:hit||cerca,hit:hit,px:px,dist:Math.abs(px-it.pa)/it.pa*100,sube:s};}
async function v4Precios(){if(V4.pBusy)return;V4.pBusy=true;try{if(!WLS.cargado)await wlsCargar();V4.px=V4.px||{};
  var L=(WLS.d.items||[]).filter(function(i){return i.pa>0;});
  for(var k=0;k<L.length;k++){var tk=L[k].tk,c=V4.px[tk];if(c&&Date.now()-c.ts<10*60000)continue;try{var q=await fetchFinnhub(getFinnhubTicker(tk));if(q&&q.price>0)V4.px[tk]={p:q.price,ts:Date.now()};}catch(e){}await new Promise(function(r){setTimeout(r,250);});}
  _v4Soon();try{var pe=document.getElementById('page-estrategia');if(pe&&pe.classList.contains('active')&&L.length&&typeof estRender==='function'&&!(document.activeElement&&pe.contains(document.activeElement)&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)))wlsRender();}catch(e){}
 }catch(e){console.warn('v4Precios',e);}V4.pBusy=false;}
async function _v4Buy(tk){try{if(typeof LAB==='undefined'||!LAB.res||!LAB.res.reglas)return null;if(!_phCat(getSector(tk)))return null;return _v4BuyR(tk,await _stCalc(tk));}catch(e){return null;}}
function _v4BuyR(tk,R){try{if(typeof LAB==='undefined'||!LAB.res||!LAB.res.reglas)return null;if(!R||R.err||!R.E)return null;
  var g=_labGrupo(tk),n=R.c.length,act=[];LAB_REGLAS.forEach(function(r){if(!(r.dir>0))return;var x=LAB.res.reglas[r.id]&&LAB.res.reglas[r.id][g];if(!x||x.st!=='ok')return;var ev=_labEventos(R.E,n,r);if(ev.length&&ev[ev.length-1]>=n-LAB_P.ventana)act.push({r:r,x:x});});
  if(!act.length)return null;var o={fuerte:3,moderada:2,debil:1},m=0,k='debil';act.forEach(function(a){var v=o[a.x.ev||'debil']||1;if(v>m){m=v;k=a.x.ev||'debil';}});return {n:act.length,ev:k};}catch(e){return null;}}
function _v4Chip(tk){try{var b=V4.wMap&&V4.wMap[tk];if(!b)return '';return ' <span class="nvchip" title="Señal de compra validada por el laboratorio (evidencia '+(LAB_EVN[b.ev]||b.ev)+'). Es para ir a mirar, no una orden de compra." style="padding:0 6px;font-size:.66rem;color:var(--accent);cursor:pointer" onclick="stAbrir(\''+tk+'\')">🟢 Compra · '+(LAB_EVN[b.ev]||b.ev)+'</span>';}catch(e){return '';}}

// ════════ 3) Lista de seguimiento, zona de compra y Montecarlo ════════
// ===================== Lista de seguimiento: vigilancia por ticker + simulación de Montecarlo =====================
var WL={},_wlBusy=false;
function _mcRng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function _mcHash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
// Remuestrea los movimientos diarios reales de los últimos ~2 años, SIN tendencia (media cero): muestra cuánto se puede mover, no hacia dónde.
function _mcSim(c,p0,o){o=o||{};var D=o.dias||63,N=o.n||2000,L=o.nivel>0?o.nivel:null;
  var c2=c.slice(-505),r=[];for(var i=1;i<c2.length;i++){if(c2[i]>0&&c2[i-1]>0){var x=Math.log(c2[i]/c2[i-1]);if(isFinite(x)&&Math.abs(x)<0.5)r.push(x);}}
  if(r.length<120||!(p0>0))return null;
  var mu=r.reduce(function(a,b){return a+b;},0)/r.length;r=r.map(function(x){return x-mu;});
  var rnd=_mcRng(o.seed||1),M=r.length,band=[],d;for(d=0;d<D;d++)band.push(new Float64Array(N));
  var hit=0,up=L&&L>p0;
  for(var s=0;s<N;s++){var lp=0,toc=false;for(d=0;d<D;d++){lp+=r[Math.floor(rnd()*M)];var p=p0*Math.exp(lp);band[d][s]=p;if(L&&!toc&&(up?p>=L:p<=L))toc=true;}if(toc)hit++;}
  var B=band.map(function(a){a.sort();var g=function(f){return a[Math.min(N-1,Math.floor(f*N))];};return [g(.1),g(.25),g(.5),g(.75),g(.9)];});
  var vol=Math.sqrt(r.reduce(function(a,x){return a+x*x;},0)/M)*Math.sqrt(252)*100;
  return {B:B,m1:B[Math.min(20,D-1)],m3:B[D-1],pHit:L?hit/N*100:null,vol:vol,n:r.length,p0:p0,nivel:L,dias:D};}
function _wlF2(x){return x==null||!isFinite(x)?'—':(+x).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2});}
function _wlP(x,d){return x==null||!isFinite(x)?'—':Math.abs(x).toFixed(d==null?1:d).replace('.',',')+'%';}
function _wlSnz(it){try{var v=it&&it.vis;if(!v||!(v.p>0))return false;if(Date.now()-(v.ts||0)>45*864e5)return false;var px=_v4Px(it.tk);if(!(px>0))return true;return Math.abs(px/v.p-1)<0.05;}catch(e){return false;}}
// Zona de compra sugerida: soportes (mínimos donde rebotó), EMA200 y precio por valuación. Busca dónde coinciden.
function _wlZona(tk,R,px,vd){try{var c=R.c,n=c.length,cl=c[n-1];if(!(cl>0))return null;var k=px>0?px/cl:1,P=cl*k,C=[];
  var a0=Math.max(5,n-252),piv=[];for(var j=a0;j<n-5;j++){var lo=true;for(var q=j-5;q<=j+5;q++){if(q!==j&&c[q]<c[j]){lo=false;break;}}if(lo)piv.push(c[j]*k);}
  piv.sort(function(a,b){return a-b;});var G=[];piv.forEach(function(v){var g=G[G.length-1];if(g&&Math.abs(v/g.m-1)<=0.025){g.v.push(v);g.m=g.v.reduce(function(a,b){return a+b;},0)/g.v.length;}else G.push({v:[v],m:v});});
  G.filter(function(g){return g.v.length>=2&&g.m<P*0.995;}).forEach(function(g){C.push({k:'sop',l:g.m,t:'soporte con '+g.v.length+' rebotes'});});
  var e=R.ema&&R.ema[n-1];if(e>0&&cl>e)C.push({k:'ema',l:e*k,t:'media de 200 días'});
  var vl=[];if(vd&&vd.votos&&px>0)vd.votos.forEach(function(x){if((x.n==='P/E'||x.n==='P/FCF')&&x.x>0&&x.m>0)vl.push(px*0.85*x.m/x.x);});
  var vb=null;if(vl.length){vb=vl.reduce(function(a,b){return a+b;},0)/vl.length;if(vb<P*0.995)C.push({k:'val',l:vb,t:'precio barato por valuación'});}
  if(!C.length)return {nada:true,yaBarata:vb!=null&&vb>=P*0.995};
  var best=null;C.forEach(function(x){var m=C.filter(function(y){return Math.abs(y.l/x.l-1)<=0.04;}),kinds={};m.forEach(function(y){kinds[y.k]=1;});var nk=Object.keys(kinds).length,top=Math.max.apply(null,m.map(function(y){return y.l;}));
    if(!best||nk>best.nk||(nk===best.nk&&top>best.top))best={m:m,nk:nk,top:top};});
  var ls=best.m.map(function(y){return y.l;}),lo2=Math.min.apply(null,ls),hi2=Math.max.apply(null,ls);if(hi2/lo2-1<0.02){lo2=lo2*0.99;hi2=hi2*1.01;}
  var sop=best.m.filter(function(y){return y.k==='sop';}).sort(function(a,b){return b.l-a.l;});var tx=best.m.filter(function(y){return y.k!=='sop';}).map(function(y){return y.t;});if(sop.length)tx.unshift(sop[0].t);
  var z={lo:lo2,hi:hi2,nk:best.nk,t:tx,dist:(P-hi2)/P*100,yaBarata:vb!=null&&vb>=P*0.995};
  try{var mc=_mcSim(c,P,{n:800,nivel:hi2,seed:_mcHash(tk+'z')});z.pz=mc?mc.pHit:null;}catch(e){}
  return z;}catch(e){return null;}}
async function wlUsarZona(i){var it=WLS.d.items[i],w=it&&WL[it.tk];if(!w||!w.zona||!w.zona.hi)return;it.pa=Math.round(w.zona.hi*100)/100;it.pd='b';delete it.vis;await wlsGuardar();wlsRender();try{wlRun(it.tk);}catch(e){}}
async function _wlEval(it){var tk=it.tk,o={tk:tk,mot:[],cuid:[],tec:[],ts:Date.now()};
  var px=_v4Px(tk),v=(typeof VAL!=='undefined'&&VAL[tk])||{},vd=null;try{vd=_valDe(tk);}catch(e){}
  o.px=px;o.est=vd?vd.est:'sin';if(px>0&&v.hi>0)o.dd=(px/v.hi-1)*100;
  try{o.ern=_vsErn(tk);}catch(e){o.ern=null;}
  var R=null;try{if(_phCat(getSector(tk)))R=await _stCalc(tk);}catch(e){R={err:'x'};}
  if(R&&!R.err){o.h=R.hoy;R.def.forEach(function(g){g.ev.forEach(function(e){if(e.on)o.tec.push({n:g.nom.split(' (')[0],dir:e.dir});});});
    o.buy=_v4BuyR(tk,R);o.zona=_wlZona(tk,R,px,vd);var base=px>0?px:R.c[R.c.length-1];o.mc=_mcSim(R.c,base,{n:1000,nivel:px>0&&it.pa>0?it.pa:null,seed:_mcHash(tk)});}
  else o.sinHist=true;
  o.cb=o.dd!=null&&o.dd<=-15&&o.est==='barata';
  return o;}
// Lectura combinada (precio de aviso en vivo + lo calculado)
function _wlLeer(it){var w=WL[it.tk]||{},av=_v4Aviso(it),mot=[],cuid=[],soft=[];
  if(av&&av.hit)mot.push('Llegó a tu precio de aviso ('+(av.sube?'subió a':'bajó a')+' USD '+_wlF2(it.pa)+')');else if(av&&av.ok)mot.push('A '+_wlP(av.dist)+' de tu precio de aviso');
  if(w.cb)mot.push('Cayó '+_wlP(w.dd,0)+' desde su máximo de 52 semanas y está barata');
  if(w.buy)mot.push('Señal de compra validada por el laboratorio (evidencia '+(LAB_EVN[w.buy.ev]||w.buy.ev)+')');
  var tb=(w.tec||[]).filter(function(x){return x.dir>0;}),ts=(w.tec||[]).filter(function(x){return x.dir<0;});
  if(tb.length&&!w.buy)soft.push('Cruce de compra sin validar: '+tb.map(function(x){return x.n;}).join(', '));
  if(!w.cb&&w.dd!=null&&w.dd<=-15)soft.push('Cayó '+_wlP(w.dd,0)+' desde su máximo'+(w.est==='sin'?' (sin dato de valuación)':w.est==='normal'?' (valuación normal)':''));
  if(!(av&&av.ok)&&av&&av.dist<=5)soft.push('A '+_wlP(av.dist)+' de tu precio de aviso');
  if(w.est==='cara')cuid.push('Está cara frente a su historia');
  if(w.ern!=null&&w.ern<=7)cuid.push('Presenta balance '+(w.ern===0?'hoy':w.ern===1?'mañana':'en '+w.ern+' días'));
  if(ts.length)cuid.push('Señales de venta activas: '+ts.map(function(x){return x.n;}).join(', '));
  var al=mot.length>0,sem=al?(cuid.length?'y':'g'):(soft.length?'y':'w');
  return {w:w,av:av,mot:mot,soft:soft,cuid:cuid,al:al,sem:sem,snz:_wlSnz(it)};}
async function wlRun(solo){if(_wlBusy&&!solo)return;if(!solo)_wlBusy=true;try{
  if(!WLS.cargado)await wlsCargar();
  var L=(WLS.d.items||[]).filter(function(it){return it&&it.tk&&(!solo||it.tk===solo);}).slice(0,40);
  try{if(typeof v4Precios==='function')await v4Precios();}catch(e){}
  for(var i=0;i<L.length;i++){try{WL[L[i].tk]=await _wlEval(L[i]);}catch(e){}if(!solo)await new Promise(function(r){setTimeout(r,150);});}
  var held={};((typeof NV_ROWS!=='undefined'&&NV_ROWS)||[]).forEach(function(o){held[o.t]=1;});
  V4.wMap={};Object.keys(WL).forEach(function(t){if(WL[t]&&WL[t].buy&&!held[t])V4.wMap[t]=WL[t].buy;});
  _v4Soon();_wlRefrescar();
 }catch(e){console.warn('wlRun',e);}if(!solo)_wlBusy=false;}
async function wlVisto(i){var it=WLS.d.items[i];if(!it)return;var px=_v4Px(it.tk);it.vis={p:px>0?px:1,ts:Date.now()};await wlsGuardar();wlsRender();_v4Soon();}
async function wlReactivar(i){var it=WLS.d.items[i];if(!it)return;delete it.vis;await wlsGuardar();wlsRender();_v4Soon();}
// Tabla de la tarjeta (la llama estRender)
function _wlZonaHtml(it,i,w){var z=w&&w.zona;if(!z)return '';var box=function(x){return '<div style="margin-top:6px;padding:5px 7px;border:1px dashed var(--border2,#2F4266);border-radius:8px;font-size:.64rem;line-height:1.45;min-width:170px">'+x+'</div>';};
  if(z.nada)return box('<span class="mu">'+(z.yaBarata?'Por valuación ya está en zona barata; no hay soporte claro debajo.':'Sin zona de compra clara: no hay soportes repetidos debajo del precio ni otra referencia.')+'</span>');
  var usando=it.pa>0&&Math.abs(it.pa/z.hi-1)<0.005;
  return box('<b style="color:var(--blue,#6FA8FF)">Zona sugerida: USD '+_wlF2(z.lo)+'–'+_wlF2(z.hi)+'</b>'+(z.nk>=2?' <span style="color:var(--accent)">· más sólida</span>':'')+
    '<div class="mu">'+z.t.map(_senEsc).join(' + ')+' · a '+_wlP(z.dist)+' del precio'+(z.pz!=null?' · ≈'+Math.round(z.pz)+'% de llegar en 3 meses':'')+(z.yaBarata?' · por valuación ya está barata':'')+'</div>'+
    (usando?'<div style="color:var(--accent);margin-top:2px">✓ Es tu precio de aviso</div>':'<button class="btn btn-sm" style="margin-top:4px;padding:1px 8px;font-size:.64rem" onclick="wlUsarZona('+i+')" title="Poner el borde de arriba de la zona como precio de aviso (avisa cuando baje hasta ahí)">Usar como aviso</button>'));}
function _wlTabla(td,th,inp,map,pc){
  if(!_wlBusy&&!Object.keys(WL).length&&!V4.wlIni){V4.wlIni=true;setTimeout(wlRun,200);}
  var col={g:'var(--accent)',y:'var(--amber)',w:'var(--text3)'},lab={g:'Para mirar',y:'Atenta',w:'Esperando'};
  var F=WLS.d.items.map(function(it,i){var lc=_wlLeer(it),av=lc.av;var ord=lc.snz?3:lc.al?0:lc.sem==='y'?1:2;return {it:it,i:i,lc:lc,ord:ord,dist:av?av.dist:999};}).sort(function(a,b){return a.ord-b.ord||a.dist-b.dist;});
  var rows=F.map(function(f){var it=f.it,i=f.i,lc=f.lc,w=lc.w,o=map[it.tk],px=_v4Px(it.tk),vv=(typeof VAL!=='undefined'&&VAL[it.tk])||{},av=lc.av,falta=(it.pa>0&&px>0)?(px-it.pa)/px*100:null,v='—';try{v=_valPill(_valDe(it.tk));}catch(e){}
    var sem=lc.snz?'w':lc.sem,cargando=!WL[it.tk];
    var c1='<div style="display:flex;align-items:center;gap:6px"><span title="'+lab[sem]+'" style="width:10px;height:10px;border-radius:50%;flex:none;background:'+col[sem]+'"></span><b style="font-family:var(--mono)">'+_senEsc(it.tk)+'</b></div>'+
      '<div class="mu" style="font-size:.62rem;margin-top:2px">'+(o?'la tenés ('+pc(o.w)+')':'no la tenés')+'</div>'+(typeof _gfBadge==='function'?_gfBadge(it.tk):'');
    var c2='<span style="font-family:var(--mono)">'+(px>0?'USD '+_wlF2(px):'—')+'</span>'+((vv.hi||vv.lo)?'<div class="mu" style="font-size:.62rem;white-space:nowrap">'+(vv.lo?'<span style="cursor:pointer;text-decoration:underline dotted" title="Usar el mínimo de 52 semanas como precio de aviso" onclick="wlsSet('+i+',\'pa\','+vv.lo+')">mín '+_wlF2(vv.lo)+'</span>':'')+(vv.hi&&vv.lo?' · ':'')+(vv.hi?'<span style="cursor:pointer;text-decoration:underline dotted" title="Usar el máximo de 52 semanas como precio de aviso" onclick="wlsSet('+i+',\'pa\','+vv.hi+')">máx '+_wlF2(vv.hi)+'</span>':'')+'</div>':'')+
      (w.dd!=null?'<div style="font-size:.64rem;color:'+(w.dd<=-15?'var(--amber)':'var(--text3)')+'">'+(w.dd<=-0.5?'−'+_wlP(w.dd,0)+' desde el máx.':'en máximos')+'</div>':'');
    var c3='<span style="white-space:nowrap">'+(it.pa>0?'<span class="nvchip" style="cursor:pointer;font-size:.66rem;padding:1px 7px" title="Tocá para cambiar: avisar cuando baje hasta ese precio (soporte) o cuando suba hasta ese precio (máximo anterior)" onclick="wlsSet('+i+',\'pd\')">'+(it.pd==='s'?'▲ sube a':'▼ baja a')+'</span> ':'')+'<input type="number" min="0" step="0.01" value="'+(it.pa||'')+'" placeholder="USD" onchange="wlsSet('+i+',\'pa\',this.value)" '+inp.replace(/"$/,';width:84px"')+'></span>'+
      '<div style="font-size:.66rem;margin-top:3px">'+(falta==null?'':av&&av.ok?'<b style="color:var(--accent)">'+(av.hit?'🔔 llegó':'🔔 a '+_wlP(av.dist))+'</b>':'<span style="color:var(--text2)">'+(it.pd==='s'?'falta subir ':'falta bajar ')+_wlP(falta)+'</span>')+
      (w.mc&&w.mc.pHit!=null&&!(av&&av.hit)?'<div class="mu" title="Simulación de Montecarlo con los movimientos diarios de los últimos 2 años, sin tendencia. Es una idea de si el nivel es alcanzable, no una predicción.">≈'+Math.round(w.mc.pHit)+'% de tocarlo en 3 meses</div>':'')+'</div>'+_wlZonaHtml(it,i,w);
    var hh=w.h||{},tg=function(t,ok){return '<span style="color:'+(ok==null?'var(--text3)':ok?'var(--accent)':'var(--red)')+'">'+t+'</span>';};
    var c4=cargando?'<span class="mu" style="font-size:.7rem">Analizando…</span>':w.sinHist?'<span class="mu" style="font-size:.7rem">Sin historial suficiente</span>':
      '<div style="font-family:var(--mono);font-size:.68rem;white-space:nowrap">'+(hh.rsi!=null?tg('RSI '+hh.rsi.toFixed(0),hh.rsi<30?true:hh.rsi>70?false:null)+' · ':'')+(hh.ema!=null?tg('EMA200 '+(hh.ema>=0?'▲':'▼'),hh.ema>=0)+' · ':'')+(hh.mUp!=null?tg('MACD '+(hh.mUp?'↗':'↘'),hh.mUp):'')+(hh.az!=null?' · '+tg('Konc '+(hh.az>0?'▲':'▼'),hh.az>0):'')+'</div>'+
      ((w.tec||[]).length?'<div style="font-size:.64rem;margin-top:2px">'+w.tec.map(function(x){return '<span style="color:'+(x.dir>0?'var(--accent)':'var(--red)')+'">'+(x.dir>0?'↑ ':'↓ ')+x.n+'</span>';}).join(' · ')+'<span class="mu"> (últ. 5 ruedas'+(w.buy?'':', sin validar')+')</span></div>':'')+(typeof _v4Chip==='function'?_v4Chip(it.tk):'');
    var lines=lc.mot.map(function(t){return '<div style="color:var(--accent)">● '+_senEsc(t)+'</div>';}).concat(lc.soft.map(function(t){return '<div style="color:var(--text2)">○ '+_senEsc(t)+'</div>';})).concat(lc.cuid.map(function(t){return '<div style="color:var(--amber)">⚠ '+_senEsc(t)+'</div>';}));
    var c5='<div style="font-weight:700;font-size:.72rem;color:'+col[sem]+'">'+(lc.snz?'Vista · en pausa':lab[sem])+'</div><div style="font-size:.66rem;line-height:1.45;margin-top:2px;min-width:170px">'+(lines.length?lines.join(''):'<span class="mu">Nada por ahora</span>')+'</div>';
    var c6=v+'<div style="margin-top:4px">'+_senCalPill(it.tk)+'</div>';
    var c7='<input type="text" value="'+_senEsc(it.nota)+'" maxlength="200" placeholder="Tesis: por qué la mirás" onchange="wlsSet('+i+',\'nota\',this.value)" '+inp+' style="width:100%;min-width:140px">';
    var c8='<div style="display:flex;gap:4px;flex-wrap:wrap;min-width:120px"><button class="btn btn-sm" onclick="wlComprar(\''+it.tk+'\')" title="Abrir el formulario de compra con este ticker">Comprar</button>'+
      (lc.snz?'<button class="btn btn-sm" onclick="wlReactivar('+i+')" title="Volver a avisarme">🔔</button>':'<button class="btn btn-sm" onclick="wlVisto('+i+')" title="Ya lo miré: no avisar en el Inicio hasta que el precio se mueva 5% más (o pasen 45 días)">👁 Visto</button>')+
      '<button class="btn btn-sm" onclick="stAbrir(\''+it.tk+'\')" title="Señales técnicas y simulación">📊</button><button class="btn btn-sm" onclick="wlsQuitar('+i+')" title="Quitar de la lista">✕</button></div>';
    return '<tr style="'+(lc.al&&!lc.snz?'background:rgba(46,229,138,.06);':'')+(lc.snz?'opacity:.6;':'')+'vertical-align:top"><td '+td+'>'+c1+'</td><td '+td+'>'+c2+'</td><td '+td+'>'+c3+'</td><td '+td+'>'+c4+'</td><td '+td+'>'+c5+'</td><td '+td+'>'+c6+'</td><td '+td+'>'+c7+'</td><td '+td+'>'+c8+'</td></tr>';}).join('');
  return (rows?'<div class="tw"><table style="width:100%;border-collapse:collapse"><thead><tr><th '+th+'>Activo</th><th '+th+'>Precio hoy</th><th '+th+'>Avisarme en</th><th '+th+'>Técnico hoy</th><th '+th+'>Lectura</th><th '+th+'>Valuación · calidad</th><th '+th+'>Tesis</th><th '+th+'></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="mu" style="padding:.4rem 0;font-size:.76rem">Todavía no tenés tickers en seguimiento. Sumá una acción que te gustaría tener y, si querés, el precio al que te interesa mirarla.</div>')+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:.7rem"><input id="wls-tk" placeholder="Ticker (ej.: MSFT)" '+inp+' style="width:120px"><input id="wls-pa" type="number" min="0" step="0.01" placeholder="Avisarme en USD (opc.)" '+inp.replace(/"$/,';width:170px"')+'><input id="wls-nota" placeholder="Tesis: por qué (opcional)" maxlength="200" '+inp+' style="flex:1;min-width:180px"><button class="btn btn-a btn-sm" onclick="wlsAgregar()">+ Agregar</button><button class="btn btn-sm" onclick="V4.wlIni=true;WL={};wlsRender();wlRun()" title="Volver a analizar todos">↻ Analizar</button></div>'+
    '<div class="mu" style="font-size:.68rem;margin-top:.6rem;line-height:1.6">Te avisa en "Qué hacer hoy" del Inicio cuando: <b>llega a tu precio de aviso</b> (o está a 2%), <b>cayó 15% o más desde su máximo y la valuación la marca barata</b>, o tiene <b>una señal de compra que pasó la prueba del laboratorio</b>. Los cruces técnicos sin validar se ven acá pero no generan aviso. La <b>zona sugerida</b> combina soportes donde rebotó (mínimos del último año que se repiten), la media de 200 días y el precio al que estaría barata por valuación (15% bajo su mediana histórica); cuando dos o más coinciden se marca más sólida. Es un punto de partida, no un piso garantizado. Precios en USD de la acción en Nueva York, no del Cedear. "👁 Visto" pausa el aviso hasta que el precio se mueva 5% más.</div>';}
// Simulación en el panel 📊
function _mcHtml(tk,R){try{var px=_v4Px(tk),p0=px>0?px:R.c[R.c.length-1],it=(WLS.d&&WLS.d.items||[]).filter(function(x){return x.tk===tk;})[0];
  var MC=_mcSim(R.c,p0,{n:2000,nivel:px>0&&it&&it.pa>0?it.pa:null,seed:_mcHash(tk)});window._stMC=MC;
  var h='<div style="margin-top:12px;padding:10px 12px;border:1px solid var(--border);border-radius:10px"><div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-size:.86rem">🎲 Cuánto se puede mover</b><span style="font-size:.68rem;color:var(--text3)">simulación de Montecarlo · 2.000 escenarios</span></div>';
  if(!MC)return h+'<div style="font-size:.74rem;color:var(--text3);margin-top:6px">Hace falta al menos medio año de historial para simular.</div></div>';
  var pct=function(x){var d=(x/MC.p0-1)*100;return (d>=0?'+':'−')+Math.abs(d).toFixed(0)+'%';},rg=function(b){return 'entre <b>USD '+_wlF2(b[0])+'</b> ('+pct(b[0])+') y <b>USD '+_wlF2(b[4])+'</b> ('+pct(b[4])+')';};
  h+='<div style="font-size:.76rem;line-height:1.6;margin-top:6px">Partiendo de USD '+_wlF2(MC.p0)+(px>0?' (precio en Nueva York)':' (en dólares del historial)')+', en 8 de cada 10 escenarios:<br>• en <b>1 mes</b> termina '+rg(MC.m1)+'<br>• en <b>3 meses</b> termina '+rg(MC.m3)+
    (MC.pHit!=null?'<br>• probabilidad de <b>tocar tu precio de aviso</b> (USD '+_wlF2(MC.nivel)+') en los próximos 3 meses: <b style="color:var(--accent)">'+Math.round(MC.pHit)+'%</b>':'')+
    '<br><span style="color:var(--text3)">Volatilidad anual: '+MC.vol.toFixed(0)+'%</span></div>'+
    '<div style="position:relative;height:170px;margin-top:6px"><canvas id="st-mc"></canvas></div>'+
    '<div style="font-size:.66rem;color:var(--text3);margin-top:6px;line-height:1.5">Remezcla los movimientos diarios reales de los últimos 2 años ('+MC.n+' ruedas) sin tendencia: muestra <b>cuánto</b> se puede mover, no <b>hacia dónde</b> va. Supone que la volatilidad reciente se repite, así que no anticipa una crisis o un balance malo.'+(px>0&&getSector(tk)!=='argentina'?' Para Cedears usa el historial del Cedear en dólares, que suma algo del movimiento del CCL.':'')+'</div></div>';
  return h;}catch(e){return '';}}
function _mcGrafico(){var MC=window._stMC,cv=document.getElementById('st-mc');if(!MC||!cv||typeof Chart==='undefined')return;if(window._mcChart){try{window._mcChart.destroy();}catch(e){}}
  var lab=[],col=function(k){return [MC.p0].concat(MC.B.map(function(b){return b[k];}));};for(var i=0;i<=MC.dias;i++)lab.push(i===0?'Hoy':i===21?'1 mes':i===42?'2 meses':i===63?'3 meses':'');
  var ds=[{label:'10%',data:col(0),borderWidth:0,pointRadius:0,fill:false},{label:'80% de los escenarios',data:col(4),borderWidth:0,pointRadius:0,fill:'-1',backgroundColor:'rgba(111,168,255,.16)'},
    {label:'25%',data:col(1),borderWidth:0,pointRadius:0,fill:false},{label:'50% de los escenarios',data:col(3),borderWidth:0,pointRadius:0,fill:'-1',backgroundColor:'rgba(111,168,255,.3)'},
    {label:'Mediana',data:col(2),borderColor:'#6FA8FF',borderWidth:1.5,pointRadius:0,fill:false}];
  if(MC.nivel)ds.push({label:'Tu precio de aviso',data:lab.map(function(){return MC.nivel;}),borderColor:'#FFC24B',borderDash:[5,4],borderWidth:1.2,pointRadius:0,fill:false});
  window._mcChart=new Chart(cv,{type:'line',data:{labels:lab,datasets:ds},options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{boxWidth:10,font:{size:10},filter:function(l){return l.datasetIndex!==0&&l.datasetIndex!==2;}}},tooltip:{filter:function(t){return [0,1,4,5].indexOf(t.datasetIndex)>=0;},callbacks:{label:function(t){var m={0:'Piso (8 de 10)',1:'Techo (8 de 10)',4:'Mediana',5:'Tu precio de aviso'};return (m[t.datasetIndex]||'')+': USD '+_wlF2(t.parsed.y);}}}},
    scales:{x:{ticks:{autoSkip:false,maxRotation:0,font:{size:9},callback:function(v,i){return lab[i];}},grid:{display:false}},y:{ticks:{font:{size:9}}}}}});}


// ════════ 4) Guardado de la lista, valuación, montaje en pantalla y avisos ════════
var SEN_CLAVE='seguimiento';   // nombre con el que se guarda en la nube (config) si la base tiene sbGetConfig/sbSetConfig
async function wlsCargar(){if(WLS.cargado)return;var d=null;try{if(typeof sbGetConfig==='function')d=await sbGetConfig(SEN_CLAVE);}catch(e){}
  if(!d){try{d=JSON.parse(localStorage.getItem(PFX+'sen_seguimiento')||'null');}catch(e){}}
  WLS.d=(d&&Array.isArray(d.items))?d:{items:[]};WLS.cargado=true;}
async function wlsGuardar(){try{localStorage.setItem(PFX+'sen_seguimiento',JSON.stringify(WLS.d));}catch(e){}var ok=true;try{if(typeof sbSetConfig==='function')ok=await sbSetConfig(SEN_CLAVE,WLS.d);}catch(e){ok=false;}
  if(ok===false)WLS.msg='Quedó guardado en este dispositivo; no se pudo subir a la nube.';return ok;}
function wlsTickers(){return (WLS.d.items||[]).map(function(i){return i.tk;});}
async function wlsSet(i,k,v){var it=WLS.d.items[i];if(!it)return;
  if(k==='pa'){v=parseFloat(String(v).replace(',','.'));it.pa=v>0?v:0;delete it.vis;var px0=_v4Px(it.tk);if(it.pa>0&&px0>0)it.pd=it.pa<=px0?'b':'s';else if(it.pa>0&&!it.pd)it.pd='b';var _tk=it.tk;setTimeout(function(){wlRun(_tk);},900);}
  else if(k==='pd'){it.pd=it.pd==='s'?'b':'s';}else it[k]=String(v||'').trim();
  await wlsGuardar();wlsRender();}
async function wlsAgregar(){var g=function(id){return (document.getElementById(id)||{}).value||'';};
  var tk=g('wls-tk').trim().toUpperCase(),nota=g('wls-nota').trim(),pa=parseFloat(g('wls-pa').replace(',','.'));
  if(!tk){WLS.msg='Escribí el ticker.';wlsRender();return;}if(WLS.d.items.some(function(i){return i.tk===tk;})){WLS.msg=tk+' ya está en la lista.';wlsRender();return;}
  WLS.d.items.push({tk:tk,nota:nota,pa:pa>0?pa:0,pd:'b'});WLS.msg='';await wlsGuardar();wlsRender();
  try{await v4Precios();var it=WLS.d.items.filter(function(x){return x.tk===tk;})[0],px=_v4Px(tk);if(it&&it.pa>0&&px>0){it.pd=it.pa<=px?'b':'s';await wlsGuardar();}}catch(e){}
  try{await _senVal([tk]);}catch(e){}try{wlRun(tk);}catch(e){}}
async function wlsQuitar(i){WLS.d.items.splice(i,1);await wlsGuardar();wlsRender();}
function _wlRefrescar(){wlsRender();}
function wlComprar(tk){try{if(typeof v4Ir==='function')v4Ir('compra');else{if(typeof showPage==='function')showPage('portafolio');if(typeof nvModo==='function')nvModo('c');}}catch(e){}
  setTimeout(function(){try{var t=document.getElementById('vbuy-ticker');if(t){t.value=tk;['input','change','blur'].forEach(function(ev){t.dispatchEvent(new Event(ev,{bubbles:true}));});var q=document.getElementById('vbuy-qty');if(q)q.focus();t.scrollIntoView({behavior:'smooth',block:'center'});}}catch(e){}},350);}
// Valuación y rango de 52 semanas de los tickers de la lista (Finnhub, con la clave de la base: FBASE/FKEY)
var _senValBusy=false;
var _senValPend=false;
async function _senVal(solo){if(typeof FBASE==='undefined'||typeof FKEY==='undefined')return;if(_senValBusy){_senValPend=true;return;}_senValBusy=true;
  try{var med=function(a){a=(a||[]).filter(function(x){return x>0&&isFinite(x);}).sort(function(x,y){return x-y;});if(!a.length)return null;var m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
    var T=(solo||wlsTickers()).filter(function(t){var v=VAL[t];return !v||!v.ts||Date.now()-v.ts>20*3600e3||v.hi==null;});
    for(var i=0;i<T.length;i++){var t=T[i],s=getFinnhubTicker(t);
      try{var m=await (await fetchWithTimeout(FBASE+'/stock/metric?symbol='+encodeURIComponent(s)+'&metric=all&token='+FKEY,{},10000)).json(),q=await (await fetchWithTimeout(FBASE+'/quote?symbol='+encodeURIComponent(s)+'&token='+FKEY,{},10000)).json();
        var M=(m&&m.metric)||{},A=(m&&m.series&&m.series.annual)||{},old=VAL[t]||{};
        VAL[t]=Object.assign({},old,{v:2,q:1,ts:Date.now(),s:s,pe:M.peTTM||M.peBasicExclExtraTTM||null,med:med((A.pe||[]).slice(0,5).map(function(x){return x.v;})),pfcf:M.pfcfShareTTM||null,medf:med((A.pfcf||[]).slice(0,5).map(function(x){return x.v;})),g5:M.epsGrowth5Y||null,fpe:M.forwardPE||null,hi:M['52WeekHigh']||null,lo:M['52WeekLow']||null,px:q&&q.c>0?q.c:(old.px||null),dy:M.currentDividendYieldTTM||null});
      }catch(e){}
      await new Promise(function(r){setTimeout(r,2500);});}
    try{localStorage.setItem('val_v1',JSON.stringify(VAL));}catch(e){}
  }finally{_senValBusy=false;}wlsRender();if(_senValPend){_senValPend=false;setTimeout(function(){_senVal().then(function(){wlRun();});},500);}}
// Montaje
var _senTh='style="text-align:left;padding:6px 8px;font-size:.62rem;color:var(--text3);font-weight:600;border-bottom:1px solid var(--border)"',
    _senTd='style="padding:7px 8px;border-bottom:1px solid var(--border);font-size:.76rem"',
    _senInp='style="background:var(--surface2);border:1px solid var(--border2);border-radius:6px;color:var(--text);padding:4px 7px;font-size:.76rem"';
function _senCard(t,sub,body){return '<div class="card" style="margin-bottom:1rem"><div class="card-header"><span class="card-title">'+t+'</span></div><div style="padding:.2rem .8rem .8rem">'+(sub?'<div style="font-size:.7rem;color:var(--text3);padding:.2rem 0 .5rem;line-height:1.5">'+sub+'</div>':'')+body+'</div></div>';}
function _senTenencia(){var m={},tot=0,R=(typeof NV_ROWS!=='undefined'&&NV_ROWS)||[];R.forEach(function(o){if(o.rv&&o.usd>0){m[o.t]=(m[o.t]||0)+o.usd;tot+=o.usd;}});var out={};Object.keys(m).forEach(function(t){out[t]={w:tot>0?m[t]/tot*100:0};});return out;}
function wlsRender(){var el=document.getElementById('sen-seguimiento');if(!el)return;var ae=document.activeElement;if(ae&&el.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  var pc=function(x){return (x||0).toFixed(1).replace('.',',')+'%';};
  el.innerHTML=_senCard('👀 Lista de seguimiento','Acciones que te gustaría tener. Se vigilan por precio, por caída con valuación barata y por señales técnicas validadas.',(WLS.msg?'<div style="font-size:.74rem;color:var(--amber);padding-bottom:.4rem">'+_senEsc(WLS.msg)+'</div>':'')+(WLS.cargado?_wlTabla(_senTd,_senTh,_senInp,_senTenencia(),pc):'<div class="mu" style="font-size:.76rem">Cargando…</div>'));}
function _senLabRender(){var el=document.getElementById('sen-laboratorio');if(!el)return;
  var btn=function(t,f){return '<button class="btn btn-sm" onclick="'+f+'"'+(LAB.busy?' disabled':'')+'>'+t+'</button>';};
  el.innerHTML=_senCard('🧪 Laboratorio de señales','Prueba combinaciones de indicadores con reglas fijas y un criterio de aprobación definido de antemano. Solo lo aprobado genera avisos.',_labHtml(_senTh,_senTd,btn));}
// Avisos de la lista para mostrar donde quieras: [{ticker, titulo, detalle, color, abrir}]
function _senAvisos(){var out=[];try{(WLS.d.items||[]).map(function(it){var lc=_wlLeer(it);return {it:it,lc:lc,k:(lc.av&&lc.av.hit?0:lc.w.buy?1:lc.av&&lc.av.ok?2:3),d:lc.av?lc.av.dist:99};}).filter(function(x){return x.lc.al&&!x.lc.snz;}).sort(function(a,b){return a.k-b.k||a.d-b.d;}).forEach(function(x){var it=x.it,lc=x.lc,av=lc.av,w=lc.w;
    var t=it.tk+(av&&av.hit?' llegó a tu precio de aviso':w.buy?' con señal de compra validada':av&&av.ok?' está a '+_wlP(av.dist)+' de tu precio de aviso':' cayó '+_wlP(w.dd,0)+' y está barata');
    var sub=lc.mot.slice(1).concat(lc.cuid.map(function(c){return '⚠ '+c;}));if(av&&av.ok)sub.unshift('Hoy USD '+_wlF2(av.px)+' · aviso '+(av.sube?'sube a':'baja a')+' USD '+_wlF2(it.pa));if(it.nota)sub.push(it.nota);
    out.push({ticker:it.tk,titulo:t,detalle:sub.join(' · '),color:lc.cuid.length?'amarillo':'verde',abrir:"stAbrir('"+it.tk+"')"});});}catch(e){}return out;}
var SENALES={version:'2026-11 (V4 v8)',
  avisos:_senAvisos,
  abrir:function(tk){return stAbrir(tk);},
  analizar:function(tk){return wlRun(tk);},
  simular:function(serie,precio,nivel,dias){return _mcSim(serie,precio,{nivel:nivel,dias:dias||63,n:2000,seed:1});},
  laboratorio:function(){return labCorrer();},
  refrescar:_senRef};
// Arranque
function _senInit(){wlsCargar().then(function(){_senRef();setTimeout(function(){_senVal().then(function(){wlRun();});},3000);});
  setInterval(function(){try{v4Precios();}catch(e){}},10*60000);setInterval(function(){try{wlRun();}catch(e){}},20*60000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(_senInit,1500);});else setTimeout(_senInit,1500);
