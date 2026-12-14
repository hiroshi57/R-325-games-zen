/* Zen Games 共通: ツバサ装備
   最初はマフラーのみ。旗艦5本の物語の章を合計10章開示すると
   「ツバサ」が解放され、全旗艦で装備切替できるようになる。
   localStorage: mg_wings_unlocked / mg_wings_equipped */
(function(){
"use strict";
var SLUGS=['survivor','dungeon','platformer','card-battle','tower-defense'];
var NEED=10;
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function totalChapters(){
  var n=0;
  for(var i=0;i<SLUGS.length;i++){
    var v=parseInt(lsGet('mg_story_'+SLUGS[i])||'0',10)||0;
    if(v>0)n+=v;
  }
  return n;
}
function unlocked(){return lsGet('mg_wings_unlocked')==='1';}
function equipped(){return unlocked()&&lsGet('mg_wings_equipped')!=='0';}
/* 章が進んだ時・開始画面表示時に呼ぶ。新規解放なら true を返し演出を出す */
function check(){
  if(unlocked())return false;
  if(totalChapters()>=NEED){
    lsSet('mg_wings_unlocked','1');
    lsSet('mg_wings_equipped','1');
    showUnlock();
    return true;
  }
  return false;
}
function setEquipped(v){if(unlocked())lsSet('mg_wings_equipped',v?'1':'0');}

/* ---------- 翼の描画 ----------
   draw(c,x,y,r,face,t): (x,y)=キャラ中心, r=キャラの半径目安(半身長),
   face=向き(1/-1), t=時刻ms。体の後ろに描くこと。 */
function feather(c,x,y,len,wid,ang,c0,c1){
  c.save();c.translate(x,y);c.rotate(ang);
  var g=c.createLinearGradient(0,0,len,0);
  g.addColorStop(0,c0);g.addColorStop(1,c1);
  c.fillStyle=g;
  c.beginPath();
  c.moveTo(0,0);
  c.quadraticCurveTo(len*.45,-wid,len,0);
  c.quadraticCurveTo(len*.45,wid*.72,0,0);
  c.fill();
  /* 羽軸 */
  c.strokeStyle='rgba(160,120,60,.45)';c.lineWidth=Math.max(1,wid*.14);
  c.beginPath();c.moveTo(len*.06,0);c.quadraticCurveTo(len*.5,-wid*.12,len*.94,0);c.stroke();
  c.restore();
}
function oneWing(c,dir,r,flap){
  /* dir: 1=右翼 -1=左翼。原点=翼の付け根 */
  c.save();
  c.scale(dir,1);
  c.rotate(-flap*.16);
  var L=r*2.35;
  /* 青紫の影の層（下側） */
  var rows=[
    {n:5,len:1.0,wid:.30,base:-.62,spread:.30,c0:'#8d9bd8',c1:'#5a68b8',dy:.16},
    {n:5,len:.82,wid:.30,base:-.78,spread:.30,c0:'#f3e3bd',c1:'#dfc08a',dy:.05},
    {n:4,len:.60,wid:.32,base:-.95,spread:.28,c0:'#fff8e8',c1:'#f0d9a4',dy:-.05}
  ];
  for(var k=0;k<rows.length;k++){
    var row=rows[k];
    for(var i=0;i<row.n;i++){
      var f=row.n===1?0:i/(row.n-1);
      var ang=row.base+f*row.spread+flap*.10*(1-f);
      var len=L*row.len*(0.72+0.38*Math.sin(Math.PI*(0.15+0.7*f)));
      feather(c,r*.06,row.dy*r,len,r*row.wid*.5,ang,row.c0,row.c1);
    }
  }
  /* 肩の羽毛（付け根のふくらみ） */
  var g=c.createRadialGradient(r*.1,-r*.12,r*.05,r*.1,-r*.05,r*.62);
  g.addColorStop(0,'#fffdf4');g.addColorStop(.6,'#f6e3b8');g.addColorStop(1,'#c9a86a');
  c.fillStyle=g;
  c.beginPath();c.ellipse(r*.14,-r*.08,r*.5,r*.34,-.5,0,Math.PI*2);c.fill();
  /* 黄金のリムライト */
  c.strokeStyle='rgba(255,205,110,.85)';c.lineWidth=Math.max(1.2,r*.05);
  c.beginPath();c.ellipse(r*.14,-r*.08,r*.5,r*.34,-.5,Math.PI*1.05,Math.PI*1.75);c.stroke();
  c.restore();
}
function draw(c,x,y,r,face,t){
  if(!equipped())return;
  var flap=Math.sin((t||0)*.009);
  c.save();
  c.translate(x-(face||1)*r*.12,y-r*.08);
  oneWing(c,-1,r,flap);
  oneWing(c,1,r,flap);
  c.restore();
}

/* ---------- 解放演出 ---------- */
function showUnlock(){
  if(typeof document==='undefined')return;
  var old=document.getElementById('zen-wings-unlock');
  if(old)old.remove();
  var d=document.createElement('div');
  d.id='zen-wings-unlock';
  d.style.cssText='position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;background:rgba(20,14,40,.55);padding:20px;box-sizing:border-box';
  d.innerHTML='<div style="max-width:340px;width:100%;text-align:center;background:linear-gradient(160deg,#fff8e8,#ffe3ae);border:2px solid #e8b45a;border-radius:20px;padding:22px 18px;box-shadow:0 12px 40px rgba(0,0,0,.45);color:#5a3a10;font-family:inherit">'
    +'<div style="font-size:44px;line-height:1">🪽</div>'
    +'<div style="font-size:21px;font-weight:800;margin:8px 0 6px">ツバサを手に入れた！</div>'
    +'<div style="font-size:13.5px;line-height:1.6">物語を巡ったゼンの背に、白と淡金の大きな翼が開いた。<br>ついに空へ――空でつながる世界を、自由に羽ばたいて巡ろう！<br>開始画面で「マフラー／ツバサ」を切り替えられるよ。</div>'
    +'<div style="font-size:13px;margin-top:8px;font-style:italic">ゼン「ぽよっと行こう！　風が呼んでる！」</div>'
    +'<button type="button" style="margin-top:14px;background:linear-gradient(180deg,#ffb84d,#f08c1e);color:#fff;border:none;border-radius:999px;padding:10px 26px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 0 #b85f08">ツバサを装備する</button>'
    +'</div>';
  d.querySelector('button').addEventListener('click',function(){setEquipped(true);d.remove();refreshAll();});
  d.addEventListener('click',function(e){if(e.target===d)d.remove();});
  document.body.appendChild(d);
}

/* ---------- 装備切替UI ----------
   mount(el, benefitText): el の中に切替UIを作る。refresh関数を返す */
var mounts=[];
function refreshAll(){for(var i=0;i<mounts.length;i++)mounts[i]();}
function mount(el,benefitText){
  if(!el)return function(){};
  var box=document.createElement('div');
  box.className='zen-wings-ui';
  box.style.cssText='margin:10px auto 2px;max-width:340px;text-align:center;font-size:13px';
  el.appendChild(box);
  function btn(label,active,disabled){
    return '<button type="button" data-w="'+label+'" '+(disabled?'disabled':'')
      +' style="margin:0 4px;padding:7px 16px;border-radius:999px;font-size:13.5px;font-weight:700;cursor:'+(disabled?'default':'pointer')
      +';border:2px solid '+(active?'#f08c1e':'rgba(255,255,255,.45)')
      +';background:'+(active?'linear-gradient(180deg,#ffb84d,#f08c1e)':'rgba(255,255,255,.14)')
      +';color:'+(active?'#fff':'inherit')+';opacity:'+(disabled?.55:1)+'">'+label+'</button>';
  }
  function refresh(){
    if(!unlocked()){
      box.innerHTML='<div style="opacity:.85">装備：🧣 マフラー　／　？？？</div>'
        +'<div style="opacity:.7;font-size:12px;margin-top:3px">物語を進めると解放（章 '+Math.min(totalChapters(),NEED)+'/'+NEED+'）</div>';
      return;
    }
    var eq=equipped();
    box.innerHTML='<div style="margin-bottom:4px;opacity:.9">装備切替</div>'
      +btn('🧣 マフラー',!eq,false)+btn('🪽 ツバサ',eq,false)
      +(benefitText?'<div style="opacity:.75;font-size:12px;margin-top:4px">'+benefitText+'</div>':'');
    var bs=box.querySelectorAll('button');
    bs[0].addEventListener('click',function(){setEquipped(false);refreshAll();});
    bs[1].addEventListener('click',function(){setEquipped(true);refreshAll();});
  }
  mounts.push(refresh);
  refresh();
  return refresh;
}

window.ZenWings={
  NEED:NEED,
  totalChapters:totalChapters,
  unlocked:unlocked,
  equipped:equipped,
  check:check,
  setEquipped:setEquipped,
  draw:draw,
  mount:mount,
  showUnlock:showUnlock,
  refreshAll:refreshAll
};
})();
