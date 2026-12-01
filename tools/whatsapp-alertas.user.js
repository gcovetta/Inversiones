// ==UserScript==
// @name         Inversiones · Alertas de WhatsApp
// @namespace    https://gcovetta.github.io/Inversiones/
// @version      1.0
// @description  Toma los mensajes de los chats de alertas de WhatsApp Web y los manda a la app (GDC → Arbitraje → 📲 Alertas).
// @match        https://web.whatsapp.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      wstnseufzyavgdovrehu.supabase.co
// @run-at       document-idle
// @downloadURL  https://gcovetta.github.io/Inversiones/tools/whatsapp-alertas.user.js
// @updateURL    https://gcovetta.github.io/Inversiones/tools/whatsapp-alertas.user.js
// ==/UserScript==
(function(){
  'use strict';
  // Chats que se leen (se comparan sin emojis ni espacios). Solo estos: el resto de WhatsApp no se toca.
  var CHATS=['🚨Alertas Renta Fija Full','🚨Alertas Renta Variable SD'];
  var URL='https://wstnseufzyavgdovrehu.supabase.co/functions/v1/alertas_in';
  var ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzdG5zZXVmenlhdmdkb3ZyZWh1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3NzU0MTYsImV4cCI6MjA5MTM1MTQxNn0.0mmKvfCM_HoBJjbIhFzM5TeKEc-LphQwEXNjHqV_CfU';
  var VERSION='1.0';

  var norm=function(s){ return String(s||'').normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase(); };
  var OBJ=CHATS.map(norm);
  var cual=function(nombre){ var n=norm(nombre); if(!n) return null; for(var i=0;i<OBJ.length;i++){ if(n===OBJ[i]||n.indexOf(OBJ[i])>=0) return CHATS[i]; } return null; };

  var token=GM_getValue('token','');
  function pedirToken(){ var t=prompt('Inversiones · Alertas de WhatsApp\n\nPegá el token (el mismo que pusiste en Supabase como ALERTAS_TOKEN):',token||''); if(t!=null){ token=t.trim(); GM_setValue('token',token); badge(); } }
  GM_registerMenuCommand('🔑 Cambiar token',pedirToken);
  GM_registerMenuCommand('📤 Mandar el chat abierto',function(){ leerAbierto(true); enviar(true); });

  var enviados=JSON.parse(GM_getValue('enviados','[]')||'[]'), envSet=new Set(enviados);
  var cola=[], estado={ok:null,ult:GM_getValue('ult',0),err:''};
  var id=function(m){ var s=m.chat+'|'+m.pre+'|'+m.txt, h=0; for(var i=0;i<s.length;i++) h=((h<<5)-h+s.charCodeAt(i))|0; return (h>>>0).toString(36); };
  function encolar(m){ var k=id(m); if(envSet.has(k)||cola.some(function(x){return x.k===k;})) return; m.k=k; cola.push(m); }

  // 1) Chat abierto: cada mensaje trae "[12:05 p. m., 27/11/2026] Nombre: " en data-pre-plain-text
  function nombreAbierto(){ var h=document.querySelector('#main header'); if(!h) return ''; var t=h.querySelector('span[title]'); return t?t.getAttribute('title'):(h.querySelector('span[dir="auto"]')||{}).textContent||''; }
  function leerAbierto(){
    var chat=cual(nombreAbierto()); if(!chat) return;
    document.querySelectorAll('#main [data-pre-plain-text]').forEach(function(el){
      var pre=el.getAttribute('data-pre-plain-text')||'';
      var s=el.querySelector('span.selectable-text, .selectable-text'); var txt=(s?s.innerText:el.innerText||'').trim();
      if(txt) encolar({chat:chat,pre:pre,txt:txt,via:'chat'});
    });
  }
  // 2) Lista de chats: cuando llega un mensaje nuevo a uno de estos chats, cambia la vista previa del último mensaje
  var previas=JSON.parse(GM_getValue('previas','{}')||'{}');
  function ahoraPre(){ var d=new Date(), h=d.getHours(), ap=h<12?'a. m.':'p. m.', h12=h%12||12;
    return '['+h12+':'+String(d.getMinutes()).padStart(2,'0')+' '+ap+', '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()+'] '; }
  function leerLista(){
    var filas=document.querySelectorAll('#pane-side [role="listitem"], #pane-side [role="row"]');
    filas.forEach(function(f){
      var spans=[].slice.call(f.querySelectorAll('span[title]')); if(!spans.length) return;
      var chat=cual(spans[0].getAttribute('title')); if(!chat) return;
      var prev=spans.slice(1).map(function(s){return s.getAttribute('title')||'';}).sort(function(a,b){return b.length-a.length;})[0]||'';
      prev=prev.replace(/^\s+|\s+$/g,'');
      if(!prev||previas[chat]===prev) return;
      var primera=previas[chat]==null; previas[chat]=prev; GM_setValue('previas',JSON.stringify(previas));
      if(primera) return;   // la primera vez solo se toma de referencia
      encolar({chat:chat,pre:ahoraPre()+chat+': ',txt:prev,via:'lista'});
    });
  }
  function enviar(forzar){
    if(!token){ estado.err='falta el token'; badge(); return; }
    var lote=cola.slice(0,50), ping=forzar||Date.now()-estado.ult>15*60000;
    if(!lote.length&&!ping) return;
    GM_xmlhttpRequest({method:'POST',url:URL,headers:{'Content-Type':'application/json','apikey':ANON,'Authorization':'Bearer '+ANON},
      data:JSON.stringify({token:token,version:VERSION,msgs:lote.map(function(m){return {chat:m.chat,pre:m.pre,txt:m.txt,via:m.via};})}),
      onload:function(r){
        if(r.status===200){ lote.forEach(function(m){ envSet.add(m.k); enviados.push(m.k); }); enviados=enviados.slice(-800); GM_setValue('enviados',JSON.stringify(enviados));
          cola=cola.filter(function(m){return !envSet.has(m.k);}); estado.ok=true; estado.err=''; estado.ult=Date.now(); GM_setValue('ult',estado.ult); }
        else { estado.ok=false; estado.err=r.status===401?'token incorrecto':'error '+r.status; }
        badge();
      },
      onerror:function(){ estado.ok=false; estado.err='sin conexión'; badge(); }});
  }
  // Cartelito chico abajo a la izquierda: verde = conectado
  function badge(){
    var b=document.getElementById('inv-wa-badge');
    if(!b){ b=document.createElement('div'); b.id='inv-wa-badge'; b.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99999;font:11px/1.3 system-ui,sans-serif;padding:3px 8px;border-radius:999px;background:#111b21;color:#e9edef;border:1px solid #2a3942;opacity:.85;cursor:pointer'; b.title='Inversiones · Alertas de WhatsApp (clic: mandar ahora)'; b.onclick=function(){ leerAbierto(); enviar(true); }; document.body.appendChild(b); }
    var col=!token||estado.ok===false?'#f15c6d':estado.ok?'#00a884':'#8696a0';
    var h=estado.ult?new Date(estado.ult).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}):'—';
    b.innerHTML='<span style="color:'+col+'">●</span> 📲 Alertas '+(estado.err?'· '+estado.err:'· '+h)+(cola.length?' · '+cola.length+' en cola':'');
  }
  setInterval(function(){ try{ leerLista(); leerAbierto(); }catch(e){} },4000);
  setInterval(function(){ try{ enviar(false); }catch(e){} },8000);
  setTimeout(function(){ if(!token) pedirToken(); badge(); enviar(true); },6000);
})();
