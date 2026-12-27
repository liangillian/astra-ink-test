
/* ASTRA:INK 劇情播放器 2026-12-27 重構
   章節選擇（只顯示名稱/鎖定/進度）→ 獨立全屏播放器：
   場景背景滿版 + 下方文字框 + 點擊推進（不堆疊）+ 選項銜接
   + 歷史/自動/跳過已讀/進度保存 + 完成結算（觸發原完成列，
   沿用原獎勵/解鎖/存檔邏輯，不改劇本與資料）。 */
(function(){
"use strict";
var F=window.AstraStoryNewFlow; if(!F)return;
var POS_KEY="astra-story-player-v1";
var VERSION="20261227t"; /* 第四輪集中修復版號，全檔一致 */
var MEMBERS=["陸燼","白予澈","夏曜安","沈律衡"];
/* 去背立繪：四人預設+表情(happy/angry/shy/tired)，NPC單張 */
var CAST={"陸燼":"lujin","白予澈":"baiyuche","夏曜安":"xiayaoan","沈律衡":"shenluheng","裴靜嵐":"peijinglan","唐小葵":"tangxiaokui","米米":"mimi","阿光":"aguang","江春佐":"jiangchunzuo","韓翔真":"hanxiangzhen","顧蓮司":"guliansi","程燦":"chengcan","唐晴翔":"tangqingxiang","姜綾人":"jianglingren","羅予澈":"luoyuche","葉辰星":"yechenxing","許承陽":"xuchengyang","林知夏":"linzhixia"};
var NAMES=Object.keys(CAST);
function standeeSrc(name,expr){
  var c=CAST[name]; if(!c)return "";
  if(MEMBERS.indexOf(name)>=0)return "assets/standee/"+c+"-"+(expr||"default")+".webp?v="+VERSION;
  return "assets/standee/"+c+".webp?v="+VERSION;
}
/* 表情依劇情文字判斷 */
function exprFor(text){
  if(/生氣|怒|火大|吵|爭執|不爽|瞪|吼|冷聲|沉聲|皺眉|不耐煩/.test(text))return "angry";
  if(/臉紅|耳尖.*紅|害羞|不好意思|別過臉|小聲|支吾|心跳/.test(text))return "shy";
  if(/累|疲憊|疲倦|睏|打哈欠|揉.*眼睛|黑眼圈|沒睡/.test(text))return "tired";
  if(/笑|開心|高興|哈哈|嘿嘿|興奮|雀躍|眼睛.*亮|嘴角.*揚|勾起.*嘴角|壞笑/.test(text))return "happy";
  return "";
}
/* 場景對應：依劇本文關鍵字切換既有素材（地點+時段），無新增圖 */
var SCENES=[
 [/音樂節|戶外舞台|戶外.*主舞台/,"assets/scene/scene-014-outdoor-festival-day.jpg"],
 [/綜藝|節目棚|轉盤/,"assets/scene/comp-013b-variety-studio.jpg"],
 [/電視訪談|電視台|錄影棚|訪談棚/,"assets/scene/comp-013-tv-interview-studio.jpg"],
 [/演唱會|場館|舞台|安可|應援|燈海|升降台/,"assets/ui/ui-bg-stage-portrait.jpg"],
 [/Livehouse|樂團.*演出|後門.*巷/,"assets/scene/scene-004-livehouse.jpg"],
 [/酒吧|吧台/,"assets/scene/scene-003-bar-two-floor.jpg"], /* 揭露前不以二樓欄杆觸發酒吧全景 */
 [/便利商店/,"assets/group/group-daily-convenience-fixed.jpg"],
 [/舞蹈|練習室|鏡子前|排舞|編舞/,"assets/scene/comp-006-dance-practice.jpg"],
 [/錄音室|混音室|編曲工作室/,"assets/scene/comp-005-recording-studio.jpg"],
 [/化妝|後台/,"assets/scene/comp-008b-backstage-makeup-lounge.jpg"],
 [/攝影棚|形象照/,"assets/scene/comp-009-studio.jpg"],
 [/訪談|發布會|記者/,"assets/scene/comp-012-press-interview.jpg"],
 [/董事長|裴靜嵐.*辦公室/,"assets/scene/comp-004-chair-office.jpg"],
 [/公司大廳|大廳.*公司/,"assets/scene/comp-001c-lobby-main.jpg"],
 [/公司|會議室|經紀部|辦公室/,"assets/scene/comp-002-management-office.jpg"],
 [/宿舍.*客廳|客廳.*宿舍|公共區/,"assets/scene/dorm-003-living-room.jpg"],
 [/廚房|餐廳.*宿舍|做飯|洗碗/,"assets/scene/dorm-004-kitchen-dining.jpg"],
 [/露台|天台/,"assets/scene/dorm-020-terrace-night.jpg"],
 [/庭院|院子/,"assets/scene/dorm-008-courtyard.jpg"],
 [/樓梯|玄關|走廊.*宿舍/,"assets/scene/dorm-009-staircase-hallway.jpg"],
 [/經紀人辦公室|我的辦公室/,"assets/scene/dorm-010-manager-office.jpg"],
 [/音樂工作室|創作室|寫歌.*房間/,"assets/scene/dorm-012-music-creation-room.jpg"],
 [/遊戲室|打遊戲|遊戲機/,"assets/scene/dorm-013-media-game-room.jpg"],
 [/陸燼.*房間|阿燼.*房間/,"assets/scene/dorm-014-lujin-suite.jpg"],
 [/夏曜安.*房間/,"assets/scene/dorm-015-xiayaoan-suite.jpg"],
 [/白予澈.*房間|白予澈.*客廳|會客室|茶具|鋼琴.*客廳/,"assets/scene/scene-005-baiyuche-living.jpg"],
 [/沈律衡.*辦公室|沈律衡.*會議/,"assets/scene/scene-006-shenluheng-office.jpg"],
 [/酒店|餐廳.*靠窗|訂位|宴會/,"assets/scene/hotel-002-jarden-lobby-main.jpg"],
 [/咖啡/,"assets/scene/city-007-celoria-cafe-street-day.jpg"],
 [/河畔|河邊|黃昏.*城市|夕陽.*練習室/,"assets/scene/city-002b-celoria-skyline-dusk.jpg"],
 [/夜晚|夜色|深夜|晚上|散場/,"assets/scene/city-002c-celoria-skyline-night.jpg"],
 [/宿舍/,"assets/scene/dorm-001-exterior-day.jpg"]
];
var CG_CH00="assets/cg/cg-001-prologue-reserved-seat.jpg"; /* CG-001序章留座：蓮傳入指定保留；主人公背影與「圖中不出現主人公」規則是否例外，待蓮裁示（第四輪註記，不擅自移除） */
var CH_BG={ch00:CG_CH00,ch01:"assets/scene/scene-004-livehouse.jpg",ch02:"assets/scene/scene-005-baiyuche-living.jpg",ch03:"assets/scene/comp-006-dance-practice.jpg",ch04:"assets/scene/hotel-002-jarden-lobby-main.jpg",ch05:"assets/scene/dorm-003-living-room.jpg",ch09:"assets/scene/comp-002-management-office.jpg",ch10:"assets/scene/comp-006-dance-practice.jpg",ch11:"assets/ui/ui-bg-stage-portrait.jpg",ch12:"assets/scene/comp-008b-backstage-makeup-lounge.jpg"};
/* 蓮2026-12-27晚傳入CG接入對應章節段落：[章,起段,訖段,觸發字,null=段落範圍] */
var CG_RULES=[
 /* 酒吧：近景=樓下承諾(不露白予澈臉)，寬景=二樓揭露後；文字錨點防分支段號漂移 */
 ["ch01",0,999,/二樓的欄杆邊|白予澈認出了陸燼|夢想嗎/,"assets/cg/cg-008-bar-promise.jpg"],
 ["ch01",0,999,/^(?!.*扶著)(?=.*(?:半夢半醒|我會幫你完成你的夢想|口氣不小))/,"assets/cg/cg-008b-bar-promise-close.jpg"], /* 近景只在承諾段，揭露後不切回 */
 ["ch02",16,999,null,"assets/cg/cg-009-baiyuche-visit.jpg"],
 ["ch04",15,66,null,"assets/cg/cg-002-first-dinner.jpg"],
 ["ch05",19,34,null,"assets/cg/cg-010-group-name-meeting.jpg"],
 ["ch05",18,18,null,"assets/cg/cg-003b-dorm-meeting-alt.jpg"],
 ["ch09",13,999,null,"assets/cg/cg-007-studio-daily.jpg"],
 ["ch10",33,36,null,"assets/cg/cg-011-terrace-night.jpg"],
 ["ch10",26,32,null,"assets/cg/cg-004-debut-eve-dinner.jpg"],
 ["ch11",24,29,null,"assets/cg/cg-006-backstage.jpg"],
 /* cg-005b同場換裝版移出播放（保留檔案備選），出道舞台全段用cg-005 */
 ["ch11",14,23,null,"assets/cg/cg-005-debut-stage.jpg"],
 ["ch12",31,33,null,"assets/cg/cg-006-backstage.jpg"],
 [null,0,999,/露台上夜風|露台.*星空|星空.*露台/,"assets/cg/cg-011-terrace-night.jpg"]
];
/* ===== 動態廣告看板（蓮2026-12-27）=====
   獨立圖層：原場景底圖 + 螢幕/海報/旗幟四邊形內的宣傳圖層（透視矩陣+clip），
   非永久合成、非UI疊圖。電子螢幕8-15秒獨立自動輪播淡入淡出；紙本海報/旗幟
   依日期+章節固定（不即時輪播）。進度連動：tier0未出道只播其他藝人，
   tier1練習生期ASTRA只進公司/宿舍/節目棚，tier2出道後才上街道/音樂節大屏。
   私人CG（聚餐/宿舍/後台/酒吧承諾/留座）不入公開池。
   未來新素材：在PROMO加一列{src,who,tier}即自動入池（登記/授權走既有流程）。 */
var PROMO=[
 {wide:1,src:"assets/promo/astra-four-1.jpg",who:"astra",tier:1},{wide:1,src:"assets/promo/astra-four-2.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-lujin.jpg",who:"astra",tier:1},{src:"assets/promo/astra-baiyuche.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-shenluheng.jpg",who:"astra",tier:1},{src:"assets/promo/astra-xiayaoan.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-chibi.jpg",who:"astra",tier:1},{src:"assets/promo/astra-logo.jpg",who:"astra",tier:1},
 {src:"assets/promo/astra-stage.jpg",who:"astra",tier:2},{wide:1,src:"assets/promo/astra-debut.jpg",who:"astra",tier:2},
 {wide:1,src:"assets/promo/astra-debut-alt.jpg",who:"astra",tier:2},
 {wide:1,src:"assets/promo/aquila-chibi.jpg",who:"other",tier:0},{wide:1,src:"assets/promo/delphinus-chibi.jpg",who:"other",tier:0},
 {src:"assets/promo/chengmanyin.jpg",who:"other",tier:0},{src:"assets/promo/gaolijiu-1.jpg",who:"other",tier:0},
 {src:"assets/promo/gaolijiu-2.jpg",who:"other",tier:0},{src:"assets/promo/huangfulianang.jpg",who:"other",tier:0},
 {src:"assets/promo/shenlisi.jpg",who:"other",tier:0}
];
for(var _aq=1;_aq<=9;_aq++)PROMO.push({src:"assets/promo/aquila-"+_aq+".jpg",who:"other",tier:0});
/* boards: quad=原圖%座標[左上,右上,右下,左下], kind: led電子輪播/poster紙本/flag旗幟,
   venue: company/dorm/studio/street/festival, focus=手機cover裁切對準看板的object-position-x% */
var BOARDS={
 "assets/scene/comp-013-tv-interview-studio.jpg":{focus:57,boards:[{kind:"led",venue:"studio",sec:11,quad:[[35,20.5],[79.5,20.5],[79.5,47],[35,47]]}]},
 "assets/scene/comp-013b-variety-studio.jpg":{focus:46,boards:[{kind:"led",venue:"studio",sec:9,quad:[[26.5,22],[64.5,22],[64.5,48],[26.5,48]]}]},
 "assets/scene/dorm-013-media-game-room.jpg":{focus:84,boards:[{kind:"led",venue:"dorm",sec:13,quad:[[70.5,16],[96.5,14.5],[96.5,43.5],[70.5,42]]}]},
 "assets/scene/dorm-003-living-room.jpg":{focus:94,boards:[{kind:"led",venue:"dorm",sec:14,quad:[[88.5,27],[100,25],[100,50],[88.5,52]]}]},
 "assets/scene/scene-014-outdoor-festival-day.jpg":{focus:71,boards:[
   {kind:"led",venue:"festival",sec:10,quad:[[59,38],[84,38],[84,57.5],[59,57.5]]},
   {kind:"led",venue:"festival",sec:12,quad:[[41,40],[46,40],[46,57],[41,57]]},
   {kind:"led",venue:"festival",sec:15,quad:[[30,40],[36.5,40],[36.5,56],[30,56]]}]},
 "assets/scene/comp-001c-lobby-main.jpg":{focus:77,boards:[
   {kind:"poster",venue:"company",quad:[[72.5,30],[78.5,30],[78.5,42],[72.5,42]]},
   {kind:"poster",venue:"company",quad:[[72.5,43],[78.5,43],[78.5,52],[72.5,52]]}]},
 "assets/scene/comp-002-management-office.jpg":{focus:17,boards:[
   {kind:"poster",venue:"company",quad:[[5,15.5],[13.5,16.5],[13.5,38],[5,37]]},
   {kind:"poster",venue:"company",quad:[[14.5,16.5],[21,17.5],[21,38],[14.5,38]]},
   {kind:"poster",venue:"company",quad:[[22,17.5],[28,18.5],[28,38],[22,38]]}]},
 "assets/scene/city-007-celoria-cafe-street-day.jpg":{focus:55,boards:[
   {kind:"flag",venue:"street",quad:[[53,10],[58.3,10],[58.3,29],[53,29]]},
   {kind:"flag",venue:"street",quad:[[81.8,17],[84.6,17],[84.6,32],[81.8,32]]},
   {kind:"flag",venue:"street",quad:[[85.2,17],[88,17],[88,32],[85.2,32]]}]}
};
function promoTier(secId){
  if(secId==="ch00")return 2; /* 序章=三週年倒敘 */
  /* 進度閘門：以玩家實際已讀為準，出道（讀完ch11）後才tier2公開曝光；
     章節本身再封頂，重讀早期章不提前出現出道宣傳 */
  var read=mainRead();
  var prog=read.indexOf("ch11")>=0?2:(read.indexOf("ch05")>=0?1:0);
  var m=/^ch(\d+)$/.exec(secId||"");
  if(m){var n=+m[1];var cap=n>=11?2:(n>=6?1:0);return Math.min(prog,cap);}
  return prog;
}
function promoPool(venue,tier,aspect){
  var list=PROMO.filter(function(p){
    if(p.tier>tier)return false;
    if(p.who==="astra"&&tier<2&&(venue==="street"||venue==="festival"||venue==="studio"))return false;
    return true;});
  if(aspect>1.35){var w=list.filter(function(p){return p.wide;});if(w.length>=2)list=w;}
  if(aspect<0.85){var t=list.filter(function(p){return !p.wide;});if(t.length>=3)list=t;}
  return list.map(function(p){return p.src;});
}
var bbTimers=[],bbResize=null,bbState={},bbBg=null; /* 看板狀態跨段保留：只依時間輪播，不因翻段重置/輪換 */
function bbStop(clear){bbTimers.forEach(clearTimeout);bbTimers=[];if(bbResize){window.removeEventListener("resize",bbResize);bbResize=null;}if(clear){bbState={};bbBg=null;}}
function quadMatrix(q,w,h){ /* 單位正方形->四邊形 homography, 回傳matrix3d */
  var x1=q[0][0],y1=q[0][1],x2=q[1][0],y2=q[1][1],x3=q[2][0],y3=q[2][1],x4=q[3][0],y4=q[3][1];
  var dx1=x2-x3,dx2=x4-x3,dx3=x1-x2+x3-x4,dy1=y2-y3,dy2=y4-y3,dy3=y1-y2+y3-y4;
  var den=dx1*dy2-dx2*dy1,g=0,hh=0;
  if(Math.abs(den)>1e-9){g=(dx3*dy2-dx2*dy3)/den;hh=(dx1*dy3-dx3*dy1)/den;}
  var a=x2-x1+g*x2,b=x4-x1+hh*x4,c=x1,d=y2-y1+g*y2,e=y4-y1+hh*y4,f=y1;
  return "matrix3d("+(a/w)+","+(d/w)+",0,"+(g/w)+","+(b/h)+","+(e/h)+",0,"+(hh/h)+",0,0,1,0,"+c+","+f+",0,1)";
}
function mountBoards(stage,bgSrc,secId){
  if(bbBg!==bgSrc)bbStop(true); /* 同場景換段不重置輪播:狀態/timer跨render保留 */
  bbBg=bgSrc;
  var cfg=BOARDS[bgSrc]; if(!cfg)return;
  var bgImg=stage.querySelector(".snp-bg"); if(!bgImg)return;
  bgImg.style.objectPosition=cfg.focus+"% 38%";
  var tier=promoTier(secId),reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function layout(){
    var vw=stage.clientWidth,vh=stage.clientHeight,iw=bgImg.naturalWidth||1179,ih=bgImg.naturalHeight||664;
    var scale=Math.max(vw/iw,vh/ih),dw=iw*scale,dh=ih*scale;
    var ox=(vw-dw)*(cfg.focus/100),oy=(vh-dh)*0.38;
    stage.querySelectorAll(".snp-board").forEach(function(el){
      var q=cfg.boards[+el.dataset.bi].quad.map(function(p){return [ox+p[0]/100*dw,oy+p[1]/100*dh];});
      el.style.clipPath="polygon("+q.map(function(p){return p[0]+"px "+p[1]+"px";}).join(",")+")";
      var qw=Math.max(40,(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])+Math.hypot(q[2][0]-q[3][0],q[2][1]-q[3][1]))/2);
      var qh=Math.max(40,(Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])+Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))/2);
      el.querySelectorAll("img").forEach(function(im){
        im.style.width=qw+"px";im.style.height=qh+"px";
        im.style.setProperty('transform',quadMatrix(q,qw,qh),'important');});
    });
  }
  cfg.boards.forEach(function(b,bi){
    var _qw=Math.abs(b.quad[1][0]-b.quad[0][0]),_qh=Math.abs(b.quad[3][1]-b.quad[0][1]);var _asp=_qw*1.78/Math.max(_qh,1);var pool=promoPool(b.venue,tier,_asp); if(!pool.length)return;
    var el=document.createElement("div");el.className="snp-board";el.dataset.kind=b.kind;el.dataset.bi=bi;
    var seed=(bi*3+new Date().getDate()+String(secId).split("").reduce(function(a,c){return a+c.charCodeAt(0);},0))%pool.length;
    var stateKey=bgSrc+"|"+secId+"|"+bi;
    var saved=bbState[stateKey];
    var cur=(saved&&pool.indexOf(saved.cur)>=0)?saved.cur:pool[seed%pool.length];
    if(saved&&b.kind==="led"&&Date.now()-saved.at>(b.sec||10)*1000){
      var rest=pool.filter(function(x){return x!==cur;});
      if(rest.length)cur=rest[(seed+Math.floor((Date.now()-saved.at)/((b.sec||10)*1000)))%rest.length];
    }
    bbState[stateKey]={cur:cur,at:(saved&&saved.cur===cur)?saved.at:Date.now()};
    el.innerHTML='<img alt="" src="'+cur+'"><img alt="" style="opacity:0">';if(_asp>2.2)el.classList.add("contain");
    stage.insertBefore(el,stage.querySelector(".snp-shade"));
    if(b.kind!=="led"||reduced)return; /* 紙本/旗幟/減少動態:固定 */
    var bag=pool.filter(function(p){return p!==cur;}),front=0;
    function tick(){
      if(!document.body.contains(el))return;
      if(document.hidden){bbTimers.push(setTimeout(tick,2000));return;}
      if(!bag.length)bag=pool.filter(function(p){return p!==cur;});
      var nxt=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
      var imgs=el.querySelectorAll("img"),back=imgs[1-front];
      var pre=new Image();pre.onload=function(){
        back.src=nxt;back.style.opacity="1";imgs[front].style.opacity="0";
        front=1-front;cur=nxt;bbState[stateKey]={cur:cur,at:Date.now()};};
      pre.src=nxt;
      bbTimers.push(setTimeout(tick,Math.min(15,Math.max(8,b.sec+Math.random()*2-1))*1000));
    }
    bbTimers.push(setTimeout(tick,Math.min(15,b.sec+bi*1.5)*1000));
  });
  if(bgImg.complete&&bgImg.naturalWidth)layout();else bgImg.addEventListener("load",layout);
  bbResize=layout;window.addEventListener("resize",layout);
  layout();
}
function sceneFor(secId,text,prev,idx){
  if(secId==="ch00")return CG_CH00; /* 序章全程留座CG演出 */
  for(var j=0;j<CG_RULES.length;j++){var r=CG_RULES[j];
    if((!r[0]||r[0]===secId)&&(idx==null||(idx>=r[1]&&idx<=r[2]))&&(!r[3]||r[3].test(text)))return r[4];}
  if(secId==="ch01"&&prev&&prev.indexOf("assets/cg/cg-008")===0)return prev;
  for(var i=0;i<SCENES.length;i++)if(SCENES[i][0].test(text))return SCENES[i][1];
  return (prev&&(prev.indexOf("assets/cg/")!==0||secId==="ch01")?prev:null)||CH_BG[secId]||"assets/scene/city-002c-celoria-skyline-night.jpg";
}
function playerName(){
  try{var sv=JSON.parse(localStorage.getItem(F.SAVE_KEY)||"{}");
    return sv&&sv.player?String(sv.player.name||"").trim():"";}catch(e){return"";}
}
function playerStage(){
  try{var sv=JSON.parse(localStorage.getItem(F.SAVE_KEY)||"{}");
    return sv&&sv.player?String(sv.player.stageName||sv.player.artName||"").trim():"";}catch(e){return"";}
}
function fillName(t){
  var n=playerName()||"你",st=playerStage()||n;
  return String(t).split("{名字}").join(n).split("{藝名}").join(st)
    .split("顧"+n).join(n);
}
function reader(){
  /* 跨帳號不串檔：只讀目前玩家自己的 reader 鍵，不再挑全域最新 */
  try{var v=JSON.parse(localStorage.getItem(F.readerKeyFor(playerName()))||"null");
    if(v&&typeof v==="object")return v;}catch(e){}
  return {choices:{},sideRead:{}};
}
function mainRead(){
  /* owner驗證：統一進度legacyView已做owner/sourceOwners隔離，優先用它；
     鏡像鍵帶他人owner時絕不回傳（跨帳號不串進度/解鎖/tier） */
  if(window.AstraStoryProgress){try{var v=window.AstraStoryProgress.legacyView(localStorage);
    if(v&&Array.isArray(v.read))return v.read;}catch(e){}}
  try{var p=JSON.parse(localStorage.getItem("astra-storynew-progress-v1")||"{}");
    if(p&&Array.isArray(p.read)){
      var own=F.playerKeyFor(playerName());
      if(p.owner&&p.owner!==own&&p.owner!=="guest")return [];
      return p.read;}}catch(e){}
  return [];
}
function posKey(){return POS_KEY+":"+F.playerKeyFor(playerName());}
function cleanIdx(v,max){
  var n=typeof v==="object"&&v?Number(v.idx):Number(v);
  if(!isFinite(n)||n<0)return 0;
  n=Math.floor(n);
  return max!=null?Math.min(n,Math.max(max,0)):n;
}
function pos(){
  var raw=null;
  try{raw=JSON.parse(localStorage.getItem(posKey())||"null");}catch(e){}
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return{};
  var out={};
  Object.keys(raw).forEach(function(k){
    if(k==="last"){if(typeof raw[k]==="string")out.last=raw[k];return;}
    var v=raw[k];
    out[k]={idx:cleanIdx(v),max:Math.max(cleanIdx(v),
      cleanIdx(typeof v==="object"&&v?v.max:0))};
  });
  return out;
}
function posOf(p,id){var v=p&&p[id];return v?cleanIdx(v):0;}
function posMax(p,id){var v=p&&p[id];
  return v?Math.max(cleanIdx(v),cleanIdx(v.max)):0;}
function savePos(secId,idx){
  idx=cleanIdx(idx);
  var p=pos(),prev=p[secId]||{idx:0,max:0};
  p[secId]={idx:idx,max:Math.max(prev.max||0,idx)};p.last=secId;
  try{localStorage.setItem(posKey(),JSON.stringify(p));}catch(e){}
}
function titleOf(sec){var h=sec.querySelector("h2");return h?h.textContent.trim():sec.id;}
function isOpen(id){
  var read=mainRead(),st=reader();
  if(F.CHAPTERS.indexOf(id)>=0)return read.indexOf(id)>=0||F.chapterUnlocked(id,read);
  if(F.SIDES.indexOf(id)>=0)return !!(st.sideRead&&st.sideRead[id])||F.sideUnlocked(id,read,st.sideRead||{},{affinity:F.affinityFromSave(localStorage)});
  return false;
}
var SPEAKER_FIX={
 "ch00|（唱完第一段":"陸燼","ch00|（晃著腳":"夏曜安",
 "ch00|（看了一眼舞台燈光":"白予澈","ch00|（靠著舞台邊的音箱":"陸燼",
 "ch00|（安靜了一會兒":"沈律衡","ch00|（立刻轉頭看他":"夏曜安",
 "ch00|（忽然看向觀眾席中間":"陸燼","ch00|（收起玩笑":"陸燼"};
function segments(sec){
  var st=reader(),out=[],bg=CH_BG[sec.id]||null,lastSpeaker="",cast=[],exprs={};
  var kids=[].slice.call(sec.children);
  /* 交錯選項（duo02/04/06）：同gid選項被分支旁白隔開。
     預掃：首末wrap之間的無標註段落=前一選項的分支反應，
     未選不顯示、選了才接在合併選項之後，不提前劇透。 */
  var wraps={};
  kids.forEach(function(el,i){if(el.classList&&el.classList.contains("sn-choices")){
    var g=el.dataset.choiceGroup;(wraps[g]=wraps[g]||[]).push(i);}});
  var implied={};
  Object.keys(wraps).forEach(function(g){var idxs=wraps[g];if(idxs.length<2)return;
    var lastKey=null;
    for(var i=idxs[0];i<=idxs[idxs.length-1];i++){var el=kids[i];
      if(el.classList&&el.classList.contains("sn-choices")){
        var bs=el.querySelectorAll(".sn-choice-btn");
        if(bs.length)lastKey=bs[bs.length-1].dataset.choiceKey;}
      else if(el.tagName==="P"&&lastKey&&!(el.dataset&&el.dataset.snBranch))
        implied[i]=g+":"+lastKey;}});
  kids.forEach(function(el,elIdx){
    if(el.tagName==="H2"||el.tagName==="H3"||
       el.classList.contains("sn-done-bar")||
       el.classList.contains("sn-branch-hint")||
       el.classList.contains("sn-seg-note")||
       el.classList.contains("sn-lock-note")||
       el.classList.contains("sn-reveal-bar")||
       el.classList.contains("meta")||el.classList.contains("scene")||
       el.classList.contains("music")||el.classList.contains("bg")||
       el.classList.contains("archive")|| /* 演出/meta標記不顯示給玩家 */
       el.classList.contains("sn-seg-hidden"))return; /* 分段門檻後段（含選項）不進播放器 */
    if(el.classList.contains("sn-choices")){
      var gid=el.dataset.choiceGroup;
      var opts=[].slice.call(el.querySelectorAll(".sn-choice-btn")).map(function(b){
        return {key:b.dataset.choiceKey,text:b.textContent.trim(),btn:b};});
      if(opts.length){
        /* 交錯選項合併：同gid不論隔幾段旁白都併回第一組一次呈現 */
        var prev=null;
        for(var ci=0;ci<out.length;ci++)
          if(out[ci].type==="choice"&&out[ci].gid===gid)prev=out[ci];
        if(prev){
          opts.forEach(function(o){
            if(!prev.opts.some(function(x){return x.key===o.key;}))
              prev.opts.push(o);});
          prev.opts.sort(function(a,b){return a.key<b.key?-1:1;});
        }else out.push({type:"choice",gid:gid,opts:opts,bg:bg});
      }
      return;
    }
    if(el.tagName!=="P")return;
    var br=(el.dataset&&el.dataset.snBranch)||implied[elIdx];
    if(br){var m=/^(.+):([A-D](?:,[A-D])*)$/.exec(br);
      if(m){var sel=st.choices&&st.choices[m[1]];
        if(!sel||m[2].split(",").indexOf(sel.key)<0)return;}}
    var text=fillName((el.textContent||"").trim()); if(!text)return;
    if(/^(?:【)?(?:scene|meta|music|bg|archive)[:：]/i.test(text))return;
    if(/^-{3,}$/.test(text)||/^\*\*選項[^*]*\*\*$/.test(text))return;
    text=text.replace(/\*\*/g,"").replace(/\ufffd+/g,""); if(!text.trim())return;
    bg=sceneFor(sec.id,text,bg,out.length);
    var kind="narration",speaker="";
    var b=el.querySelector("b");
    var ALLSP=NAMES.concat(["酒保","服務人員","董事長","經紀人"]);
    function namedSpeaker(t){
      /* 「名字……：「」或「名字說/問/笑…」才認定說話者，
         不再用旁白第一個被提及者亂歸屬名牌 */
      var found="",at=1e9;
      ALLSP.forEach(function(n){
        var re=new RegExp(n+"[^「『。！？]{0,14}(?:說|問|笑|喊|低聲|開口|接話|補了一句|回答|嘟囔|哼了一聲)?[：:]?\\s*[「『]");
        var m=re.exec(t);
        if(m&&m.index<at){at=m.index;found=n;}
      });
      return found;
    }
    if(el.classList.contains("mono")){kind="inner";
      text=text.replace(/^獨白[：:]\s*/,"")
        .replace(/^<b>獨白<\/b>[：:]?\s*/,"");}
    else if(b&&b.textContent.trim().length<=10){
      speaker=fillName(b.textContent.trim().replace(/[：:]$/,""));
      kind=speaker==="獨白"?"inner":"dialogue";
      text=text.slice(fillName(b.textContent).length).replace(/^[：:]\s*/,"");
      if(kind==="inner")speaker="";
      if(speaker.indexOf("顧")===0&&playerName())speaker=playerName();
    }else if(/^[「『]/.test(text)){
      kind="dialogue";speaker=lastSpeaker;
    }else if(/[「『]/.test(text)&&namedSpeaker(text)){
      kind="dialogue";speaker=namedSpeaker(text);
    }else if(/^[（(][^）)]{0,30}[）)]\s*[「『]/.test(text)){
      kind="dialogue";speaker=lastSpeaker;
    }
    if(!speaker){ /* 名牌補齊：括號舞台指示/多人段首句依上下文定說話者 */
      var fixKey=sec.id+"|"+text.slice(0,9);
      Object.keys(SPEAKER_FIX).forEach(function(k){
        if(text.indexOf(k.split("|")[1])===0&&k.split("|")[0]===sec.id)
          speaker=SPEAKER_FIX[k];});
      if(!speaker&&((sec.id==="ch03"&&text.indexOf("「四人男團。」我說")===0)||
         (sec.id==="side.duo05"&&text.indexOf("「還沒走？」白予澈")===0)))
        speaker=sec.id==="ch03"?(playerName()||"你"):"白予澈";
      if(speaker)kind="dialogue";
    }
    if(speaker&&MEMBERS.indexOf(speaker)>=0)lastSpeaker=speaker;
    /* 在場人物：說話者+本段提及（上限4人，同畫面不疊圖） */
    NAMES.forEach(function(n){if(text.indexOf(n)>=0&&cast.indexOf(n)<0)cast.push(n);});
    if(speaker&&CAST[speaker]&&cast.indexOf(speaker)<0)cast.push(speaker);
    if(cast.length>4)cast=cast.filter(function(n){return n===speaker;})
      .concat(cast.filter(function(n){return n!==speaker;}).slice(-3));
    var ex=exprFor(text);
    if(ex){
      if(speaker&&MEMBERS.indexOf(speaker)>=0)exprs[speaker]=ex;
      else MEMBERS.forEach(function(n){if(text.indexOf(n)>=0)exprs[n]=ex;});
    }else if(kind==="dialogue"&&speaker&&/[！!]/.test(text))exprs[speaker]="happy";
    out.push({type:kind,speaker:speaker,text:text,bg:bg,
      cast:cast.slice(),exprs:Object.assign({},exprs)});
  });
  return out;
}
/* ---------- UI ---------- */
var css=document.createElement("style");css.id="sn-player-css";
css.textContent=
"#sn-player-root{position:fixed;inset:0;z-index:9000;background:#07040f;color:#f4f1ff;font-family:system-ui,sans-serif}"+
".snp-select{height:100dvh;overflow-y:auto;background:linear-gradient(rgba(20,12,8,.18),rgba(20,12,8,.55) 60%,rgba(16,10,8,.78)),url(assets/ui/ui-bg-stage-portrait.jpg) center/cover;padding:calc(18px + env(safe-area-inset-top,0px)) 18px 40px;box-sizing:border-box}"+
".snp-select h1{color:#e8c87a;font-size:26px;margin:8px 0 4px;letter-spacing:.06em}"+
".snp-sub{color:#f3e2c8;text-shadow:0 1px 6px rgba(0,0,0,.8);margin:0 0 16px;font-size:14px}"+
".snp-tabs{display:flex;gap:10px;margin:0 0 14px}"+
".snp-tab{flex:1;padding:12px;border-radius:999px;border:1px solid rgba(240,205,150,.65);background:rgba(30,20,14,.38);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff6e8;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:16px;font-weight:700}"+
".snp-tab.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14;text-shadow:none}"+
".snp-continue{display:block;width:100%;padding:14px;margin:0 0 14px;border-radius:14px;border:1px solid rgba(240,205,150,.8);background:rgba(74,47,20,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#ffe9c4;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:16px;font-weight:700}"+
".snp-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:15px 16px;margin:0 0 10px;border-radius:14px;border:1px solid rgba(240,205,150,.38);background:rgba(26,18,12,.42);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff6e8;text-shadow:0 1px 5px rgba(0,0,0,.75);font-size:16px;box-sizing:border-box}"+
".snp-row.locked{opacity:.55}.snp-row .t{flex:1;font-weight:700}"+
".snp-row .s{color:#f0d9b5;font-size:13px}"+
".snp-stage{position:absolute;inset:0;overflow:hidden}"+
".snp-bgfill{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;object-position:center 38%;filter:blur(22px) brightness(.72) saturate(1.15);transform:scale(1.05)}"+
".snp-bg{background:transparent!important;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 38%;filter:contrast(1.05) saturate(1.05)}"+
".snp-bg.portrait{top:0;height:100%;max-height:none;object-fit:cover}"+
".snp-stage.cg{background:#140d08}"+
/* 橫向CG完整呈現不裁人物：主圖上半部+同圖模糊延伸填滿（蓮2026-12-27指令） */
"#sn-player-root img.snp-bg.cg{left:50%;right:auto;top:calc(11dvh + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(100vw,1280px)!important;height:auto!important;aspect-ratio:16/9;max-height:56dvh!important;object-fit:cover!important;object-position:center 42%;box-shadow:0 24px 70px rgba(0,0,0,.55)}"+
"@media (min-aspect-ratio:1/1){#sn-player-root img.snp-bg.cg{top:calc(58px + env(safe-area-inset-top,0px));width:min(100vw,calc((100dvh - 190px)*1.7778))!important}}"+
".snp-stage.cg .snp-shade{background:linear-gradient(rgba(20,12,8,.34),transparent 18%,transparent 44%,rgba(13,9,6,.62) 78%,rgba(10,7,5,.88))}"+
""+
".snp-board{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}"+
".snp-board.contain{background:linear-gradient(135deg,#1b2440,#0d1226)}"+
".snp-board.contain img{object-fit:contain!important}"+
".snp-board img{position:absolute;left:0;top:0;object-fit:cover;object-position:center 18%;transform-origin:0 0;transition:opacity .9s ease;filter:brightness(1.04) saturate(1.05)}"+
".snp-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(20,12,8,.30),transparent 22%,transparent 55%,rgba(18,11,7,.62))}"+
".snp-cast{position:absolute;left:0;right:0;bottom:26dvh;height:auto;gap:0;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;z-index:2}"+
"#sn-player-root img.snp-standee{height:52dvh!important;max-height:52dvh;background:transparent!important;width:auto;max-width:78vw;max-width:none;flex:0 0 auto;align-self:flex-end;min-width:0;object-fit:contain;object-position:bottom;filter:brightness(.55) saturate(.75) drop-shadow(0 10px 24px rgba(0,0,0,.6));transform:scale(.95);transform-origin:bottom center;transition:filter .45s,transform .45s;margin:0}"+
"#sn-player-root .snp-cast[data-n='1'] img.snp-standee{margin:0}"+
"#sn-player-root .snp-cast[data-n='2'] img.snp-standee{height:58dvh!important;max-height:58dvh;width:auto;max-width:47vw;max-height:58dvh}"+
"#sn-player-root .snp-cast[data-n='3'] img.snp-standee{height:56dvh!important;max-height:56dvh;width:auto;max-width:35vw;max-height:56dvh}"+
"#sn-player-root .snp-cast[data-n='4'] img.snp-standee{height:54dvh!important;max-height:54dvh;width:auto;max-width:27vw;max-height:54dvh;margin:0 -1vw}"+
".snp-standee.speaking{filter:brightness(1.14) saturate(1.08) drop-shadow(0 14px 30px rgba(0,0,0,.65));transform:scale(1.05) translateY(-1.2dvh);z-index:2;position:relative}"+
".snp-top{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:12px;right:12px;padding-right:54px;display:flex;gap:8px;align-items:center;z-index:3;box-sizing:border-box}"+ /* 右側預留音樂鈕，不遮標題/按鈕 */
".snp-top .ttl{flex:1;min-width:0;overflow:visible;white-space:normal;overflow-wrap:anywhere;line-height:1.3;color:#ffe9a8;font-weight:700;text-shadow:0 2px 8px #000;font-size:14px}"+
".snp-btn{padding:7px 9px;white-space:nowrap;border-radius:999px;border:1px solid rgba(240,205,150,.55);background:rgba(26,18,12,.36);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff6e8;text-shadow:0 1px 4px rgba(0,0,0,.7);font-size:13px;font-weight:700}"+
".snp-btn.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14;text-shadow:none}"+
".snp-iconbtn{width:38px;height:38px;padding:0;border-radius:50%;font-size:17px;line-height:1}"+
".snp-menu{position:absolute;inset:0;z-index:6;background:rgba(12,8,5,.45)}"+
".snp-menu-panel{position:absolute;top:calc(58px + env(safe-area-inset-top,0px));right:12px;width:min(240px,72vw);display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;border:1px solid rgba(240,205,150,.5);background:rgba(30,20,12,.88);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 18px 50px rgba(0,0,0,.5)}"+
".snp-menu-panel button{padding:13px 14px;border-radius:12px;border:1px solid rgba(240,205,150,.35);background:rgba(255,240,214,.07);color:#fff6e8;font-size:15px;font-weight:700;text-align:left}"+
".snp-menu-panel button.on{background:linear-gradient(135deg,#f6ddae,#e8c87a);color:#4a2f14}"+
".snp-box{position:absolute;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:3;background:linear-gradient(160deg,rgba(42,29,17,.52),rgba(24,16,10,.62));backdrop-filter:blur(3px) saturate(1.1);-webkit-backdrop-filter:blur(5px) saturate(1.1);border:1px solid rgba(240,205,150,.5);box-shadow:0 12px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,214,.25);border-radius:18px;padding:20px 20px 16px;min-height:23dvh;max-height:46dvh;display:flex;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-sizing:border-box;cursor:pointer}"+
".snp-name{display:inline-block;background:linear-gradient(135deg,#f6ddae,#e3ba72);color:#4a2f14;box-shadow:0 4px 14px rgba(0,0,0,.35);font-weight:800;border-radius:999px;padding:3px 14px;margin:-34px 0 10px;font-size:15px}"+
".snp-text{flex:1;font-size:clamp(16.5px,4.6vw,19px);line-height:1.85;white-space:pre-wrap;color:#fff8ec;text-shadow:0 1px 6px rgba(0,0,0,.85)}"+
".snp-text.inner{color:#f6e3c2;font-style:italic}"+
".snp-next{margin-top:auto;padding-top:10px;text-align:right;color:#e8c87a;font-size:13px;animation:snpPulse 1.2s infinite}"+
"@keyframes snpPulse{50%{opacity:.35}}"+
".snp-prog{position:absolute;top:calc(74px + env(safe-area-inset-top,0px));left:12px;right:12px;height:5px;background:rgba(255,255,255,.45);border-radius:99px;z-index:3}"+
".snp-prog i{display:block;height:100%;background:#e8c87a;border-radius:99px;transition:width .3s}"+
".snp-choices{position:absolute;left:18px;right:18px;bottom:36dvh;max-height:52dvh;overflow-y:auto;z-index:4;display:flex;flex-direction:column;gap:12px}"+
".snp-choice{padding:16px;border-radius:14px;border:1px solid rgba(240,205,150,.75);background:rgba(34,23,14,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff6e8;text-shadow:0 1px 5px rgba(0,0,0,.8);font-size:16px;font-weight:700;text-align:left}"+
".snp-history{position:absolute;inset:0;z-index:5;background:rgba(20,13,8,.82);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);overflow-y:auto;padding:70px 22px 40px;box-sizing:border-box}"+
".snp-history p{line-height:1.9;color:#fdf3e0}.snp-history .who{color:#e8c87a;font-weight:800}"+
".snp-end{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(20,13,8,.55);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);padding:24px;text-align:center}"+
".snp-end h2{color:#e8c87a;margin:0}.snp-end button{min-width:220px;padding:14px;border-radius:999px;border:1px solid rgba(240,205,150,.8);background:rgba(74,47,20,.5);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#ffe9c4;font-size:16px;font-weight:700}";
css.textContent+="#sn-player-root img.snp-bg{object-fit:cover!important;background:transparent!important;border:none!important;padding:0!important}"+
"#sn-player-root img.snp-bgfill{object-fit:cover!important;background:transparent!important;border:none!important;padding:0!important}"+
"#sn-player-root img.snp-bg.cg{transform:translateX(-50%)!important}"+
"#sn-player-root .snp-board img{object-fit:cover!important;background:transparent!important;border:none!important;padding:0!important}"+
"#sn-player-root .snp-board.contain img{object-fit:contain!important}"+
"#sn-player-root img.snp-standee{object-fit:contain!important;background:transparent!important;border:none!important;padding:0!important}"+
"#sn-player-root img.snp-standee.speaking{transform:scale(1.05) translateY(-1.2dvh)!important}"+
".snp-cast{bottom:27dvh;z-index:2}"+
"#sn-player-root .snp-cast img.snp-standee{object-fit:contain!important;object-position:bottom center!important;height:37dvh!important;max-height:37dvh!important}"+
"#sn-player-root .snp-cast[data-n='1'] img.snp-standee{width:70vw!important;max-width:70vw!important}"+
"#sn-player-root .snp-cast[data-n='2'] img.snp-standee{width:48vw!important;max-width:48vw!important}"+
"#sn-player-root .snp-cast[data-n='3'] img.snp-standee{width:33vw!important;max-width:33vw!important}"+
"#sn-player-root .snp-cast[data-n='4'] img.snp-standee{width:25vw!important;max-width:25vw!important}"+
".snp-box.choice-mode{min-height:13dvh}.snp-choices{bottom:47dvh}"+
"@media (min-width:700px) and (orientation:portrait){.snp-box{min-height:36dvh}.snp-text{font-size:20px}}"+
"@media (orientation:landscape){.snp-box{left:50%;right:auto;transform:translateX(-50%);width:min(980px,calc(100vw - 48px));min-height:25dvh;max-height:42dvh}.snp-cast{bottom:24dvh}}"+
"body:has(#sn-player-root) #sn-music-btn{top:calc(8px + env(safe-area-inset-top,0px));right:12px;bottom:auto;z-index:9001}"; /* 音樂鈕移頂欄右側預留位，不遮文字框/標題 */
document.head.appendChild(css);
var root=document.createElement("div");root.id="sn-player-root";
document.body.appendChild(root);
var main=document.querySelector("main"); if(main)main.style.display="none";
var tab="main",cur=null,segs=[],idx=0,autoTimer=null,auto=false;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function chapterList(){bbStop(true);stopAuto();
  var read=mainRead(),st=reader(),p=pos();
  var ids=tab==="main"?F.CHAPTERS:F.SIDES;
  var rows=ids.map(function(id){
    var sec=document.getElementById(id); if(!sec)return"";
    var done=tab==="main"?read.indexOf(id)>=0:!!(st.sideRead&&st.sideRead[id]);
    var open=done||(tab==="main"?F.chapterUnlocked(id,read)
      :F.sideUnlocked(id,read,st.sideRead||{},{affinity:F.affinityFromSave(localStorage)}));
    var at=posOf(p,id),state=done?"✓ 已讀完":(!open?"🔒 未解鎖":(at>0?"讀到第 "+(at+1)+" 段":"未讀"));
    return '<button class="snp-row'+(open?"":" locked")+'" data-id="'+id+'" '+(open?"":"disabled")+'>'+
      '<span class="t">'+esc(open?titleOf(sec):"？？？")+'</span><span class="s">'+state+"</span></button>"; /* 未解鎖標題遮罩防劇透 */
  }).join("");
  var last=p.last,cont="";
  if(last&&document.getElementById(last)&&isOpen(last)){
    var lsec=document.getElementById(last);
    cont='<button class="snp-continue" id="snp-cont">▶ 繼續閱讀・'+esc(titleOf(lsec))+"</button>";
  }
  root.innerHTML='<div class="snp-select"><p class="snp-sub" style="margin:0;letter-spacing:.28em;font-weight:800">ASTRA:INK</p><h1>FIRST ORBIT</h1>'+
    '<p class="snp-sub">從招募開始，一步一步陪他們走到出道舞台。</p>'+cont+
    '<div class="snp-tabs"><button class="snp-tab'+(tab==="main"?" on":"")+'" data-tab="main">主線故事</button>'+
    '<button class="snp-tab'+(tab==="side"?" on":"")+'" data-tab="side">支線故事</button></div>'+rows+"</div>";
  root.querySelectorAll(".snp-tab").forEach(function(b){
    b.onclick=function(){tab=b.dataset.tab;chapterList();};});
  root.querySelectorAll(".snp-row:not(.locked)").forEach(function(b){
    b.onclick=function(){openChapter(b.dataset.id);};});
  var c=document.getElementById("snp-cont");
  if(c)c.onclick=function(){openChapter(last,true);};
}
function openChapter(id,resume){
  if(!isOpen(id)){chapterList();return false;} /* 深連結/續讀/程式呼叫皆不可繞過解鎖 */
  cur=document.getElementById(id); if(!cur)return false;
  segs=segments(cur);
  if(!segs.length){chapterList();return false;}
  var p=pos(); idx=cleanIdx(posOf(p,id),Math.max(segs.length-1,0));
  render();
}
function stopAuto(){auto=false;clearInterval(autoTimer);autoTimer=null;}
function render(){
  stopAutoKeep();
  if(idx>=segs.length)return finish();
  var s=segs[idx]; savePos(cur.id,idx);
  var isCg=!!(s.bg&&s.bg.indexOf("assets/cg/")===0);
  var castNames=isCg?[]:(s.cast&&s.cast.length?s.cast:(s.speaker&&CAST[s.speaker]?[s.speaker]:[])); /* CG已有四人與留座視角，不疊立繪 */
  var standee=castNames.length?'<div class="snp-cast" data-n="'+castNames.length+'">'+
    castNames.map(function(n){
      return '<img class="snp-standee'+(n===s.speaker?" speaking":"")+
        '" src="'+standeeSrc(n,s.exprs&&s.exprs[n])+'" alt="'+esc(n)+'" onerror="this.style.display=\'none\'">';
    }).join("")+"</div>":"";
  var name=s.type==="dialogue"&&s.speaker?
    '<div><span class="snp-name">'+esc(s.speaker)+"</span></div>":
    (s.type==="inner"?'<div><span class="snp-name">內心</span></div>':"");
  var body=s.type==="choice"?
    '<div class="snp-text">這一刻，你決定——</div>':
    '<div class="snp-text'+(s.type==="inner"?" inner":"")+'">'+esc(s.text)+"</div>";
  var choices=s.type==="choice"?'<div class="snp-choices">'+s.opts.map(function(o,i){
    return '<button class="snp-choice" data-i="'+i+'">'+esc(o.text)+"</button>";
  }).join("")+"</div>":"";
  root.innerHTML='<div class="snp-stage'+(isCg?" cg":"")+'">'+
    '<img class="snp-bgfill" src="'+(s.bg||CH_BG[cur.id]||"assets/scene/city-002c-celoria-skyline-night.jpg")+'" alt="">'+
    '<img class="snp-bg'+(isCg?" cg":"")+'" onload="if(this.naturalHeight>this.naturalWidth)this.classList.add(\'portrait\')" onerror="this.onerror=null;this.src=\'assets/scene/city-002c-celoria-skyline-night.jpg\'" src="'+(s.bg||CH_BG[cur.id]||"assets/scene/city-002c-celoria-skyline-night.jpg")+'" alt="">'+
    '<div class="snp-shade"></div>'+standee+
    '<div class="snp-top"><button class="snp-btn" id="snp-back">← 章節</button>'+
    '<span class="ttl">'+esc(titleOf(cur))+"</span>"+
    '<button class="snp-btn snp-iconbtn" id="snp-menu" aria-label="劇情選單">☰</button></div>'+
    '<div class="snp-prog"><i style="width:'+Math.round((idx+1)/segs.length*100)+'%"></i></div>'+
    choices+
    '<div class="snp-box'+(s.type==="choice"?" choice-mode":"")+'" id="snp-box">'+name+body+
    (s.type==="choice"?"":'<div class="snp-next">點擊繼續 ▾ '+(idx+1)+" / "+segs.length+"</div>")+
    "</div></div>";
  document.getElementById("snp-back").onclick=function(e){e.stopPropagation();stopAuto();chapterList();};
  document.getElementById("snp-menu").onclick=function(e){e.stopPropagation();openMenu();};
  root.querySelectorAll(".snp-choice").forEach(function(b){
    b.onclick=function(e){e.stopPropagation();
      if(b.disabled)return;root.querySelectorAll(".snp-choice").forEach(function(x){x.disabled=true;});
      var o=s.opts[+b.dataset.i];
      if(o.btn)o.btn.click(); /* 原選項邏輯：記錄+好感+分支 */
      var gid=s.gid;segs=segments(cur);
      var at=segs.findIndex(function(x){return x.type==="choice"&&x.gid===gid;});
      idx=(at>=0?at:idx)+1; render();};});
  document.getElementById("snp-box").onclick=function(){
    if(s.type==="choice")return; idx++; render();};
  mountBoards(root.querySelector(".snp-stage"),s.bg,cur.id);
  if(auto)startAuto();
}
function stopAutoKeep(){clearInterval(autoTimer);autoTimer=null;}
function startAuto(){stopAutoKeep();
  autoTimer=setInterval(function(){
    if(segs[idx]&&segs[idx].type==="choice"){stopAuto();render();return;}
    idx++;render();},2600);}
function toggleAuto(){auto=!auto;render();}
function skipRead(){
  /* 跳過已讀：整章已讀完→直接到結算；未讀完→跳到自己到過的最遠段，
     但停在第一個未答選項前，不跳過未讀/未選內容 */
  var read=mainRead(),st=reader();
  var done=F.CHAPTERS.indexOf(cur.id)>=0?read.indexOf(cur.id)>=0:!!(st.sideRead&&st.sideRead[cur.id]);
  if(done){idx=segs.length;render();return;}
  var target=Math.min(posMax(pos(),cur.id),segs.length-1);
  for(var i=idx;i<=target;i++){
    if(segs[i]&&segs[i].type==="choice"&&!(st.choices&&st.choices[segs[i].gid])){
      target=i;break;}
  }
  idx=Math.max(idx,target);render();
}
function openMenu(){
  var d=document.createElement("div");d.className="snp-menu";
  d.innerHTML='<div class="snp-menu-panel">'+
    '<button id="snp-m-hist">劇情回顧</button>'+
    '<button id="snp-m-auto" class="'+(auto?"on":"")+'">自動播放'+(auto?"・開":"")+'</button>'+
    '<button id="snp-m-skip">跳過已讀</button>'+
    '<button id="snp-m-close">關閉</button></div>';
  root.firstChild.appendChild(d);
  d.onclick=function(e){if(e.target===d)d.remove();};
  d.querySelector("#snp-m-close").onclick=function(){d.remove();};
  d.querySelector("#snp-m-hist").onclick=function(){d.remove();history();};
  d.querySelector("#snp-m-auto").onclick=function(){d.remove();toggleAuto();};
  d.querySelector("#snp-m-skip").onclick=function(){d.remove();skipRead();};
}
function history(){
  var html=segs.slice(0,idx+1).filter(function(s){return s.type!=="choice";})
    .map(function(s){return "<p>"+(s.speaker?'<span class="who">'+esc(s.speaker)+"：</span>":"")+
      esc(s.text)+"</p>";}).join("");
  var d=document.createElement("div");d.className="snp-history";
  d.innerHTML='<button class="snp-btn" id="snp-hclose">← 返回劇情</button>'+html;
  root.firstChild.appendChild(d);
  d.querySelector("#snp-hclose").onclick=function(){d.remove();};
}
function finish(){
  bbStop(true);stopAuto();
  var btn=cur.querySelector(".sn-done-btn");
  var readNow=mainRead(),stNow=reader();
  var already=F.CHAPTERS.indexOf(cur.id)>=0?readNow.indexOf(cur.id)>=0
    :!!(stNow.sideRead&&stNow.sideRead[cur.id]);
  var blocked=btn&&btn.disabled&&!already;
  savePos(cur.id,blocked?Math.max(segs.length-1,0):0); /* 未結算不重置續讀位置 */
  if(btn&&!btn.disabled)btn.click(); /* 原結算：已讀/獎勵/解鎖/記憶 */
  var isMain=F.CHAPTERS.indexOf(cur.id)>=0;
  var ni=isMain?F.CHAPTERS.indexOf(cur.id)+1:-1;
  var next=ni>0&&ni<F.CHAPTERS.length?F.CHAPTERS[ni]:null;
  var nextOpen=next&&F.chapterUnlocked(next,mainRead());
  var isGrowth=F.GROWTH_SIDES&&F.GROWTH_SIDES.indexOf(cur.id)>=0;
  var fs=isGrowth&&F.sideFrontState?F.sideFrontState(cur.id,mainRead(),stNow.sideRead,stNow.sideFront):null;
  var frontOnly=!!(fs&&fs.isGrowth&&!fs.fullyUnlocked);
  var head=frontOnly?"・前段讀完":"・讀完";
  var note=already?(isMain?"這一章已經讀完了。":"這一篇已經讀完了。")
    :(blocked?"還有選擇未完成，回去選完才能結算。"
    :frontOnly?(F.FRONT_DONE_NOTE||"前段讀完了。後面的故事，會隨著主線往前走，在合適的時候展開。")
    :isMain?(nextOpen?"進度與獎勵已結算，下一章已展開。":"進度與獎勵已結算。")
    :"這篇讀完了，獎勵已結算。");
  root.innerHTML='<div class="snp-stage'+((CH_BG[cur.id]||"").indexOf("assets/cg/")===0?" cg":"")+'"><img class="snp-bg'+((CH_BG[cur.id]||"").indexOf("assets/cg/")===0?" cg":"")+'" src="'+
    (CH_BG[cur.id]||"assets/ui/ui-bg-stage-portrait.jpg")+'" alt="">'+
    '<div class="snp-end"><h2>'+esc(titleOf(cur))+head+'</h2>'+
    "<p>"+note+"</p>"+
    (nextOpen?'<button id="snp-next">下一章 →</button>':"")+
    '<button id="snp-list">回到章節選擇</button></div></div>';
  var nb=document.getElementById("snp-next");
  if(nb)nb.onclick=function(){openChapter(next);};
  document.getElementById("snp-list").onclick=chapterList;
}
window.AstraStoryPlayer={open:openChapter,list:chapterList,boards:BOARDS,promo:PROMO,promoPool:promoPool,promoTier:promoTier,version:VERSION,cleanIdx:cleanIdx,posKey:posKey,reader:reader,skipRead:skipRead,state:function(){return{idx:idx,segs:segs,cur:cur&&cur.id};},
  segments:function(id){return segments(document.getElementById(id));},
  sceneFor:sceneFor,isOpen:isOpen,mainRead:mainRead};
/* 深連結：#ch00 直達章節、#side-stories 開支線分頁。
   P0修復：等 flow 在 DOMContentLoaded 完成選項轉換/完成列建立後
   才開啟，否則深連結進章時選項未轉換、結算鈕不存在。
   gate shell 則等 astra-story-gate-ready。 */
function bootPlayer(){
  var h=(location.hash||"").replace("#","");
  if(h==="side-stories"){tab="side";chapterList();return;}
  if(h&&document.getElementById(h)&&(F.CHAPTERS.indexOf(h)>=0||F.SIDES.indexOf(h)>=0)){
    var read=mainRead(),st=reader();
    var open=F.CHAPTERS.indexOf(h)>=0?F.chapterUnlocked(h,read)
      :F.sideUnlocked(h,read,st.sideRead||{},{affinity:F.affinityFromSave(localStorage)});
    if(open){openChapter(h,true);return;}
  }
  chapterList();
}
if(!document.getElementById("ch00")&&document.getElementById("sn-gate-body")
   &&!window.AstraStoryGateReady){
  window.addEventListener("astra-story-gate-ready",bootPlayer,{once:true});
  setTimeout(function(){if(!root.innerHTML)bootPlayer();},20000);
}else if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",bootPlayer);
}else bootPlayer();
})();
