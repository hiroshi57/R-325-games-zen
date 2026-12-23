/* Zen i18n engine: JA (default) / EN / ZH-CN / KO / HI
   Usage: ?lang=en | ?lang=zh | ?lang=ko | ?lang=hi | ?lang=pt | ?lang=id | ?lang=es | ?lang=vi | ?lang=th | ?lang=ja  (saved to localStorage zen_lang)
   Dictionaries: i18n-dict-*.js register window.ZEN_I18N = { "日本語": {en:"...", zh:"...", ko:"...", hi:"..."} } */
(function(){
  'use strict';
  var params = new URLSearchParams(location.search);
  var lang = params.get('lang') || localStorage.getItem('zen_lang') || 'ja';
  if(['ja','en','zh','ko','hi','pt','id','es','vi','th'].indexOf(lang)<0) lang='ja';
  if(params.get('lang')) localStorage.setItem('zen_lang', lang);
  window.ZEN_LANG = lang;
  document.documentElement.lang = lang==='zh' ? 'zh-CN' : lang;
  if(lang==='ja'){ addSwitcher(); return; }

  var DICTS = ['i18n-dict-flagship-a.js','i18n-dict-flagship-b.js','i18n-dict-mini-a.js','i18n-dict-mini-b.js','i18n-dict-pages.js','i18n-dict-pages2.js','i18n-dict-common.js','i18n-dict-hi.js','i18n-dict-pt.js','i18n-dict-id.js','i18n-dict-es.js','i18n-dict-vi.js','i18n-dict-th.js'];
  var base = (document.currentScript && document.currentScript.src || '').replace(/i18n\.js.*$/,'');
  var keys = [];
  function rebuildKeys(){
    keys = Object.keys(window.ZEN_I18N||{}).filter(function(k){return k && window.ZEN_I18N[k] && window.ZEN_I18N[k][lang];})
      .sort(function(a,b){return b.length-a.length;});
  }
  function tr(s){
    if(typeof s!=='string' || !s) return s;
    var out = s;
    for(var i=0;i<keys.length;i++){
      var k = keys[i];
      if(out.indexOf(k)>=0) out = out.split(k).join(window.ZEN_I18N[k][lang]);
    }
    return out;
  }
  window.ZEN_TR = tr;

  function translateNode(root){
    if(!root) return;
    if(root.nodeType===3){ var v=tr(root.nodeValue); if(v!==root.nodeValue) root.nodeValue=v; return; }
    if(root.nodeType!==1 && root.nodeType!==9 && root.nodeType!==11) return;
    if(root.nodeType===1){
      ['placeholder','aria-label','title','alt','value'].forEach(function(a){
        if(root.hasAttribute && root.hasAttribute(a)){
          var v=tr(root.getAttribute(a)); if(v!==root.getAttribute(a)) root.setAttribute(a,v);
        }
      });
      if(root.tagName==='SCRIPT'||root.tagName==='STYLE') return;
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode:function(n){
        var p=n.parentNode;
        if(p && (p.tagName==='SCRIPT'||p.tagName==='STYLE')) return NodeFilter.FILTER_REJECT;
        return /[\u3040-\u30ff\u4e00-\u9fff]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }});
    var nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(n){ var v=tr(n.nodeValue); if(v!==n.nodeValue) n.nodeValue=v; });
    if(root.querySelectorAll){
      root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(function(el){
        ['placeholder','aria-label','title','alt'].forEach(function(a){
          if(el.hasAttribute(a)){ var v=tr(el.getAttribute(a)); if(v!==el.getAttribute(a)) el.setAttribute(a,v); }
        });
      });
    }
  }

  // canvas text
  if(window.CanvasRenderingContext2D){
    ['fillText','strokeText'].forEach(function(m){
      var orig = CanvasRenderingContext2D.prototype[m];
      CanvasRenderingContext2D.prototype[m] = function(text){
        var args = Array.prototype.slice.call(arguments);
        args[0] = tr(String(text));
        return orig.apply(this,args);
      };
    });
    var origMeasure = CanvasRenderingContext2D.prototype.measureText;
    CanvasRenderingContext2D.prototype.measureText = function(text){ return origMeasure.call(this, tr(String(text))); };
  }
  ['alert','confirm'].forEach(function(m){
    var orig = window[m];
    window[m] = function(msg){ return orig.call(window, tr(String(msg))); };
  });

  function apply(){
    rebuildKeys();
    document.title = tr(document.title);
    document.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]').forEach(function(m){
      var v=tr(m.getAttribute('content')||''); if(v) m.setAttribute('content',v);
    });
    translateNode(document.body || document.documentElement);
    addSwitcher();
    if(window.MutationObserver && document.body){
      new MutationObserver(function(muts){
        muts.forEach(function(mu){
          mu.addedNodes.forEach(function(n){ translateNode(n); });
          if(mu.type==='characterData') translateNode(mu.target);
        });
      }).observe(document.body,{childList:true,subtree:true,characterData:true});
    }
  }

  function addSwitcher(){
    function mount(){
      if(document.getElementById('zen-lang-switch') || !document.body) return;
      var bar=document.createElement('div');
      bar.id='zen-lang-switch';
      bar.style.cssText='position:fixed;top:8px;right:8px;z-index:99999;display:flex;gap:4px;font:13px sans-serif';
      [['ja','日本語'],['en','EN'],['zh','中文'],['ko','한국어'],['hi','हिन्दी'],['pt','Português'],['id','Bahasa Indonesia'],['es','Español'],['vi','Tiếng Việt'],['th','ภาษาไทย']].forEach(function(pair){
        var b=document.createElement('button');
        b.textContent=pair[1];
        b.style.cssText='padding:4px 10px;border-radius:999px;border:1px solid rgba(0,0,0,.25);cursor:pointer;'+
          (pair[0]===lang?'background:#111;color:#fff':'background:rgba(255,255,255,.9);color:#111');
        b.onclick=function(){
          localStorage.setItem('zen_lang',pair[0]);
          var u=new URL(location.href); u.searchParams.set('lang',pair[0]); location.href=u.toString();
        };
        bar.appendChild(b);
      });
      document.body.appendChild(bar);
    }
    if(document.body) mount(); else document.addEventListener('DOMContentLoaded',mount);
  }

  // Stripe Payment Links: pass checkout language
  document.addEventListener('click',function(e){
    var a=e.target.closest && e.target.closest('a[href*="buy.stripe.com"]');
    if(!a) return;
    try{ var u=new URL(a.href); if(!u.searchParams.get('locale')){ u.searchParams.set('locale',lang); a.href=u.toString(); } }catch(_){}
  },true);

  var pending = DICTS.length;
  if(!pending){ document.addEventListener('DOMContentLoaded',apply); return; }
  DICTS.forEach(function(f){
    var s=document.createElement('script');
    s.src=base+f;
    s.onload=s.onerror=function(){ if(--pending===0){
      if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply); else apply();
    }};
    document.head.appendChild(s);
  });
})();
