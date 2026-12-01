// Conexión del paquete de señales (comun/senales-pack.js) con la app — solo GDC.
// El paquete se deja tal cual viene (así se puede reemplazar por una versión nueva sin tocar nada);
// todo lo propio de esta app va acá.
window.SEN_NUEVAS=true;
// 📊 abre el panel con Chart.js ya cargado (la app lo carga recién cuando hace falta)
(function(){
  var _a=window.stAbrir;
  if(typeof _a==='function') window.stAbrir=function(){
    var args=arguments, self=this;
    (typeof chartListo==='function'?chartListo():Promise.resolve()).catch(function(){}).then(function(){ _a.apply(self,args); });
  };
})();
// Chips de señales validadas en la tabla del Portafolio: después de cada dibujo, calcula los que falten
(function(){
  var _r=window.nvRender, _t=null;
  if(typeof _r==='function') window.nvRender=function(){
    var x=_r.apply(this,arguments);
    clearTimeout(_t);
    _t=setTimeout(function(){ try{ if(typeof LAB!=='undefined'&&LAB.res&&typeof stChips==='function') stChips(); }catch(e){} },1500);
    return x;
  };
})();
// Solapas: 📡 Señales técnicas (paquete) y 🗄️ Señales viejas (las de la app hasta v351)
(function(){
  if(typeof showPage!=='function') return;
  var _o=showPage;
  showPage=function(id){
    var r=_o.apply(this,arguments);
    if(id==='senales'){ try{ SENALES.refrescar(); }catch(e){ console.warn('senales',e); } }
    if(id==='senviejas'){ try{ tecRender(); }catch(e){ console.warn('tecRender',e); } }
    return r;
  };
})();
