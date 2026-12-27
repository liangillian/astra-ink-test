/* ASTRA:INK 內容分流與統一內容儲備庫 (test only, 2026-12-18).
   Categories MAIN/PERSONAL/ROMANCE/DAILY/EXTRA/EVENT/CARD/ARCHIVE/EXPANSION.
   Each entry: prereq, timeline, characters, assets, status, priority.
   Built modules are assessed for integration, never dismantled blindly.
   Priority: complete playable FIRST ORBIT mainline + core loop first. */
(function (global) {
'use strict';
var CATEGORIES = {
  MAIN:'共同主線', PERSONAL:'個人支線', ROMANCE:'戀愛故事', DAILY:'日常事件',
  EXTRA:'常駐番外', EVENT:'特別活動', CARD:'卡片故事', ARCHIVE:'紀事收藏',
  EXPANSION:'後續版本擴充'
};
/* status: LIVE_TEST 已施工測試服 / STORY_DONE 劇情完成待整合驗收 /
   IN_PROGRESS 進行中 / PLANNED 已規劃待施工 / RESERVE 儲備 / EXPANSION_RESERVE 後續擴充儲備 */
var REGISTRY = [
 /* MAIN — SE126-130 四年團體成長，家庭城市商業其他團僅實質關聯時登場 */
 {id:'main.prologue',cat:'MAIN',title:'序章 SE130 三週年留座倒敘',prereq:'新玩家開局',timeline:'SE130.08.12 倒敘',chars:'四人＋玩家',assets:'Ink the Stars／Orbit Line、演唱會場景',status:'STORY_DONE',priority:'P0'},
 {id:'main.ch1-4',cat:'MAIN',title:'第1–4章 招募陸燼・白予澈・沈律衡・夏曜安與聚餐',prereq:'序章',timeline:'SE126 招募期',chars:'四人＋玩家＋裴靜嵐（董事長身分）',assets:'酒吧／璟庭餐廳場景（ART PENDING 部分）',status:'STORY_DONE',priority:'P0'},
 {id:'main.ch5-8',cat:'MAIN',title:'第5–8章 團名・隊長確立・宿舍日常・首次公開',prereq:'第4章',timeline:'SE126–127',chars:'四人＋玩家',assets:'宿舍場景、形象照',status:'STORY_DONE',priority:'P0'},
 {id:'main.ch9-12',cat:'MAIN',title:'第9–12章 首專創作・出道倒數・FIRST STAGE・出道後',prereq:'第8章',timeline:'SE127.08.12 出道',chars:'四人＋玩家＋公司NPC',assets:'FIRST ORBIT 六曲、MV／舞台',status:'STORY_DONE',priority:'P0'},
 {id:'main.growth',cat:'MAIN',title:'SE128–129 成長與多元發展（新人獎・個人雙人・品牌）',prereq:'第12章',timeline:'SE128–129',chars:'四人＋玩家＋徐可昕',assets:'AMA新人獎、雙人歌',status:'IN_PROGRESS',priority:'P0'},
 {id:'main.finale',cat:'MAIN',title:'終章 SE130 三週年演唱會（回收序章留座）',prereq:'SE129 主線',timeline:'SE130.08.12',chars:'四人＋玩家',assets:'大型演唱會場景、紀念票券',status:'PLANNED',priority:'P0'},
 {id:'main.reveal',cat:'MAIN',title:'家世兩階段揭露（酒店家世→董事長親姪女）',prereq:'上篇第9章／下篇出道後（D2分段，2026-12-22）',timeline:'SE126末–SE127',chars:'玩家＋四人＋裴靜嵐',assets:'宿舍／璟庭場景',status:'LIVE_TEST',priority:'P0'},
 /* PERSONAL */
 {id:'personal.career',cat:'PERSONAL',title:'四人個人職涯與夢想支線（各一）',prereq:'對應主線階段',timeline:'SE127–130',chars:'陸燼／白予澈／夏曜安／沈律衡',assets:'個人曲 Velvet Eclipse／Lunar Code／Shine Brighter／Silent Crown',status:'IN_PROGRESS',priority:'P1'},
 {id:'personal.family',cat:'PERSONAL',title:'四人家庭關係與重要人生選擇',prereq:'主線認識家人階段',timeline:'SE126–130 分段',chars:'四人＋家人（候選PENDING）',assets:'家庭場所 ART PENDING',status:'LIVE_TEST',priority:'P1'},
 {id:'personal.duo',cat:'PERSONAL',title:'六組雙人合作故事',prereq:'雙人歌解鎖條件',timeline:'SE127–130',chars:'六組雙人',assets:'ECLIPSE／SUNDAY／CHECKMATE／OVERHEAT／PERFECT PLAN／UNSPOKEN',status:'IN_PROGRESS',priority:'P1'},
 /* ROMANCE — 獨立世界線 */
 {id:'romance.heart',cat:'ROMANCE',title:'心動紀事（察覺心意至決定告白）',prereq:'好感階段＋個人故事',timeline:'SE127–129 建議',chars:'四人各自世界線',assets:'心動紀事 CG ART PENDING',status:'IN_PROGRESS',priority:'P1'},
 {id:'romance.confess',cat:'ROMANCE',title:'四人告白（接受／暫緩／拒絕不封鎖）',prereq:'告白資格綜合判定',timeline:'依進度不強制年份',chars:'四人各自世界線',assets:'ROM-LJ/BYC/XYA/SLH-001 CG ART PENDING',status:'PLANNED',priority:'P1'},
 {id:'romance.after',cat:'ROMANCE',title:'交往後日常・約會・紀念日・家庭知情',prereq:'告白接受',timeline:'SE128–130 後',chars:'戀人世界線',assets:'約會場景沿用既有',status:'PLANNED',priority:'P1'},
 /* DAILY — 常駐核心 */
 {id:'daily.life',cat:'DAILY',title:'星墨日常 WORK／LIFE／BOND 事件池',prereq:'主線進度與知情',timeline:'雙時間：星曆＋現實每日',chars:'四人＋NPC＋其他團',assets:'既有場景',status:'LIVE_TEST',priority:'P0'},
 {id:'daily.chat',cat:'DAILY',title:'AI 聊天（私聊・群聊・夢境，世界線隔離）',prereq:'登入',timeline:'現實時間',chars:'四人＋19人＋工作人員＋粉絲',assets:'chat-relay（測試服 Cloudflare）',status:'LIVE_TEST',priority:'P0'},
 {id:'daily.schedule',cat:'DAILY',title:'行程・任務・經紀人核心經營（邀約・週行程・委託）',prereq:'主線階段',timeline:'SE126–130 職涯',chars:'玩家＋四人＋徐可昕',assets:'astra-management.js',status:'LIVE_TEST',priority:'P0'},
 {id:'daily.explore',cat:'DAILY',title:'城市探索（五城→場所，偶遇守行程知情）',prereq:'主線解鎖城市',timeline:'星曆',chars:'玩家＋偶遇角色',assets:'astra-playerlife.js、場景圖',status:'LIVE_TEST',priority:'P0'},
 {id:'daily.music',cat:'DAILY',title:'音樂收藏與同場播放',prereq:'歌曲解鎖',timeline:'依主線',chars:'四人',assets:'既有13首＋封面',status:'LIVE_TEST',priority:'P0'},
 /* EXTRA */
 {id:'extra.before',cat:'EXTRA',title:'BEFORE ORBIT 四人成長前傳',prereq:'主線進度＋知情',timeline:'SE126 前',chars:'四人',assets:'童年場景 ART PENDING',status:'RESERVE',priority:'P2'},
 {id:'extra.childhood',cat:'EXTRA',title:'童年故事（陸燼與玩家青梅竹馬等）',prereq:'知情解鎖',timeline:'童年',chars:'陸燼＋玩家＋家人',assets:'童年照片紀事',status:'RESERVE',priority:'P2'},
 {id:'extra.family',cat:'EXTRA',title:'家庭故事番外',prereq:'認識家人',timeline:'SE126–130',chars:'四家人',assets:'astra-family.js 事件池',status:'LIVE_TEST',priority:'P2'},
 {id:'extra.pov',cat:'EXTRA',title:'成員私人視角／幕後事件',prereq:'對應主線章節完成',timeline:'與主線平行',chars:'四人',assets:'既有場景',status:'RESERVE',priority:'P2'},
 {id:'extra.othergroups',cat:'EXTRA',title:'其他團體故事（Aquila／Pegasus／Delphinus）',prereq:'跨團接觸進度',timeline:'SE125 起各自進度',chars:'19人',assets:'既有頭像',status:'RESERVE',priority:'P2'},
 {id:'extra.npc',cat:'EXTRA',title:'公司 NPC 故事（林知夏・徐可昕等）',prereq:'公司進度',timeline:'SE126–130',chars:'13 NPC',assets:'astra-batch4.js',status:'RESERVE',priority:'P2'},
 {id:'extra.parallel',cat:'EXTRA',title:'特殊平行世界故事（古風《月下江湖》等）',prereq:'番外解鎖',timeline:'平行世界',chars:'四人',assets:'古風10圖',status:'LIVE_TEST',priority:'P2'},
 /* EVENT — 結合既有系統，不另建永久系統，結束可回顧 */
 {id:'event.travel',cat:'EVENT',title:'團體／季節旅行與城市主題活動',prereq:'城市解鎖',timeline:'季節',chars:'四人＋玩家',assets:'五城場景',status:'PLANNED',priority:'P1'},
 {id:'event.festival',cat:'EVENT',title:'節日・生日・週年企劃',prereq:'星曆／現實日期',timeline:'全年',chars:'四人＋粉絲',assets:'限定卡面',status:'PLANNED',priority:'P1'},
 {id:'event.variety',cat:'EVENT',title:'團體綜藝《OFF ORBIT》候選・官方直播特輯',prereq:'出道後',timeline:'SE128 起',chars:'四人',assets:'ASTRA:ON 分類',status:'PLANNED',priority:'P2'},
 {id:'event.brand',cat:'EVENT',title:'品牌合作・特殊舞台・跨團合作',prereq:'知名度階段',timeline:'SE128–130',chars:'四人＋其他團',assets:'既有卡面服裝優先',status:'PLANNED',priority:'P2'},
 {id:'event.limited',cat:'EVENT',title:'限定服裝及周邊企劃',prereq:'活動期',timeline:'活動期',chars:'四人',assets:'周邊收藏',status:'PLANNED',priority:'P2'},
 /* CARD */
 {id:'card.selfie',cat:'CARD',title:'自拍卡32張卡面劇情',prereq:'抽卡／解鎖度',timeline:'日常',chars:'四人',assets:'自拍32圖',status:'LIVE_TEST',priority:'P1'},
 {id:'card.gufeng',cat:'CARD',title:'古風限定卡10張',prereq:'限定池',timeline:'平行企劃',chars:'四人',assets:'古風10圖',status:'LIVE_TEST',priority:'P2'},
 {id:'card.season',cat:'CARD',title:'季節節日限定卡（獨特名・隱藏至公布）',prereq:'活動期',timeline:'季節',chars:'四人',assets:'ART PENDING 分批',status:'PLANNED',priority:'P2'},
 /* ARCHIVE */
 {id:'archive.main',cat:'ARCHIVE',title:'星墨紀事 VOL.01 FIRST ORBIT（11項）',prereq:'主線里程碑免費',timeline:'SE126–130',chars:'四人＋玩家',assets:'合照・手稿・票券・獎盃',status:'LIVE_TEST',priority:'P0'},
 {id:'archive.heart',cat:'ARCHIVE',title:'心動紀事 HEART ARCHIVE（四人各七候選）',prereq:'戀愛節點',timeline:'SE126–130',chars:'四人世界線',assets:'CG／語音候選',status:'PLANNED',priority:'P1'},
 {id:'archive.life',cat:'ARCHIVE',title:'生活紀事與私人相簿',prereq:'生活事件',timeline:'日常',chars:'玩家',assets:'astra-playerlife.js',status:'LIVE_TEST',priority:'P2'},
 /* EXPANSION — 保留企劃，第一階段不全實裝 */
 {id:'exp.furniture',cat:'EXPANSION',title:'自由家具布置・大規模住宅客製化',prereq:'住宅簡版後',timeline:'後續版本',chars:'玩家',assets:'家具美術',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.wardrobe',cat:'EXPANSION',title:'完整玩家衣櫃',prereq:'衣櫃簡版後',timeline:'後續版本',chars:'玩家',assets:'服裝美術',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.shops',cat:'EXPANSION',title:'大量城市商店',prereq:'探索核心後',timeline:'後續版本',chars:'玩家',assets:'商店場景',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.travel',cat:'EXPANSION',title:'複雜旅行經營',prereq:'旅行事件後',timeline:'後續版本',chars:'玩家＋同行者',assets:'旅行場景',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.family',cat:'EXPANSION',title:'完整家庭生活模擬',prereq:'家庭事件池後',timeline:'後續版本',chars:'四家人',assets:'家庭場所全套',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.industry',cat:'EXPANSION',title:'深度娛樂產業數值模擬',prereq:'產業簡版後',timeline:'後續版本',chars:'四團',assets:'榜單數值平衡',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.othergroups',cat:'EXPANSION',title:'大量其他團體專屬玩法',prereq:'跨團番外後',timeline:'後續版本',chars:'19人',assets:'各團資產',status:'EXPANSION_RESERVE',priority:'P3'},
 {id:'exp.video',cat:'EXPANSION',title:'完整影音資產製作（MV・綜藝影片）',prereq:'ASTRA:ON 分類後',timeline:'後續版本',chars:'四人',assets:'影片製作',status:'EXPANSION_RESERVE',priority:'P3'},
 /* VOL.01 特別活動與番外（備忘錄30）：先低成本三項可玩，其餘儲備 */
 {id:'event.vol01.before-orbit',cat:'EXTRA',title:'BEFORE ORBIT 星軌之前（四篇前傳16章）',prereq:'主線進度＋知情',timeline:'SE126前',chars:'四人',assets:'童年CG ART PENDING',status:'RESERVE',priority:'P2'},
 {id:'event.vol01.off-orbit-dorm',cat:'EVENT',title:'OFF ORBIT 宿舍禁止事項（團綜八集）',prereq:'搬入宿舍後',timeline:'宿舍生活期',chars:'四人＋玩家',assets:'astra-events.js、宿舍場景',status:'LIVE_TEST',priority:'P1'},
 {id:'event.vol01.summer',cat:'EVENT',title:'海風與盛夏（霽洲夏季大型）',prereq:'城市季節條件',timeline:'夏季',chars:'四人＋玩家',assets:'海岸場景 ART PENDING、候選曲Summer Orbit',status:'RESERVE',priority:'P2'},
 {id:'event.vol01.winter',cat:'EVENT',title:'雪落之時（霧嶺冬季）',prereq:'城市季節條件',timeline:'冬季',chars:'四人＋玩家',assets:'雪景場景 ART PENDING、候選曲Winter Resonance',status:'RESERVE',priority:'P2'},
 {id:'event.vol01.off-camera',cat:'EVENT',title:'鏡頭之外（品牌時尚特輯）',prereq:'知名度品牌階段',timeline:'出道後',chars:'四人＋唐小葵',assets:'時尚場景 ART PENDING',status:'PLANNED',priority:'P2'},
 {id:'event.vol01.day-off',cat:'EVENT',title:'今天不營業（輕量生活五章）',prereq:'宿舍生活階段',timeline:'休假日',chars:'四人＋玩家',assets:'astra-events.js、宿舍場景',status:'LIVE_TEST',priority:'P1'},
 {id:'event.vol01.sports',cat:'EVENT',title:'星蝕運動會（四團大型）',prereq:'四團登場進度',timeline:'年度',chars:'23位藝人',assets:'場館 ART PENDING、候選曲ONE TEAM',status:'RESERVE',priority:'P2'},
 {id:'event.vol01.masquerade',cat:'EXTRA',title:'午夜假面（平行世界番外，記憶隔離）',prereq:'番外解鎖',timeline:'平行世界',chars:'四人平行身分＋玩家',assets:'舞會場景 ART PENDING、候選曲Masquerade at Midnight',status:'RESERVE',priority:'P2'},
 {id:'event.vol01.unsent',cat:'EVENT',title:'未寄出的信（個人情感四篇，私人視角）',prereq:'個人故事進度',timeline:'依關係階段',chars:'四人',assets:'astra-events.js、候選曲Words Unsent',status:'LIVE_TEST',priority:'P1'},
 {id:'event.vol01.anniversary',cat:'EVENT',title:'與星同行（年度週年8/12）',prereq:'出道週年主線',timeline:'每年8月12日',chars:'四人＋玩家＋ORBIT',assets:'Orbit Line、年度紀事',status:'PLANNED',priority:'P1'}
];
/* 已施工評估：整合沿用，不拆除；深度部分降為 EXPANSION 儲備 */
var BUILT = [
 {module:'story-new.html／story-new-v2.json',cat:'MAIN',verdict:'核心優先：序章–12章已寫，續補SE128-130與終章',action:'整合沿用'},
 {module:'astra-core-v2.js／astra-canon.js',cat:'MAIN/DAILY',verdict:'SSOT與知情世界線為全系統地基',action:'整合沿用'},
 {module:'astra-batch3.js（星墨日常・約會・紀念日）',cat:'DAILY/ROMANCE',verdict:'常駐核心日常',action:'整合沿用'},
 {module:'astra-batch4.js（跨團・NPC盤點）',cat:'EXTRA',verdict:'其他團與NPC以番外輕量呈現，不擴專屬玩法',action:'整合沿用，深度降EXPANSION'},
 {module:'astra-management.js（經紀經營）',cat:'DAILY',verdict:'經紀人核心經營為常駐核心；數值候選不阻斷主線戀愛',action:'整合沿用'},
 {module:'astra-industry.js（產業粉絲）',cat:'EVENT/EXPANSION',verdict:'作品回歸ORBIT供活動與紀事；深度數值模擬降後續擴充',action:'整合沿用，不再擴數值'},
 {module:'astra-playerlife.js（玩家生活）',cat:'DAILY/EXPANSION',verdict:'住宅城市探索保留簡版；自由家具衣櫃商店旅行經營降後續擴充',action:'整合沿用，不再擴客製'},
 {module:'astra-family.js（成員家庭）',cat:'PERSONAL/EXTRA',verdict:'家庭以個人支線與番外事件呈現；完整生活模擬降後續擴充',action:'整合沿用'},
 {module:'astra-entryfix.js（入口）',cat:'DAILY',verdict:'主頁行程明確入口，避免功能藏面板',action:'整合沿用'},
 {module:'抽卡・收藏・音樂・星墨紀事（既有）',cat:'CARD/ARCHIVE/DAILY',verdict:'常駐核心，不重複建立',action:'整合沿用'}
];
var CORE_LOOP = ['主線閱讀','個人及戀愛故事','AI聊天','經紀人核心經營','行程','城市探索','星墨日常','抽卡及收藏','音樂','星墨紀事'];
function byCat(cat){return REGISTRY.filter(function(e){return e.cat===cat;});}
function counts(){var c={};Object.keys(CATEGORIES).forEach(function(k){c[k]=byCat(k).length;});return c;}
function validate(){
  var ids={},errs=[];
  REGISTRY.forEach(function(e){
    if(ids[e.id])errs.push('dup '+e.id); ids[e.id]=1;
    if(!CATEGORIES[e.cat])errs.push('cat '+e.id);
    ['title','prereq','timeline','chars','assets','status','priority'].forEach(function(f){
      if(!e[f])errs.push(e.id+' missing '+f);});
  });
  Object.keys(CATEGORIES).forEach(function(k){if(!byCat(k).length)errs.push('empty '+k);});
  return errs;
}
global.AstraContent={REGISTRY:REGISTRY,CATEGORIES:CATEGORIES,BUILT:BUILT,
  CORE_LOOP:CORE_LOOP,byCat:byCat,counts:counts,validate:validate};
if(typeof module!=='undefined'&&module.exports)module.exports=global.AstraContent;
if(typeof document==='undefined')return;
/* ---- panel UI (test server) ---- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var css=document.createElement('style');css.id='astra-content-css';
css.textContent='.act-wrap{position:fixed;inset:0;z-index:99992;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:44px 10px 10px;box-sizing:border-box}'+
 '.act-panel{width:min(1100px,100%);max-height:calc(100dvh - 64px);overflow:auto;background:linear-gradient(160deg,#241647,#120b2a);color:#f3efff;border:1px solid rgba(196,167,255,.5);border-radius:18px;padding:16px;box-sizing:border-box}'+
 '.act-head{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:-16px;background:#1d1240;padding:10px 0;z-index:2}'+
 '.act-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.act-tab,.act-act{min-height:42px;padding:8px 14px;border-radius:999px;border:1px solid rgba(196,167,255,.55);background:rgba(88,62,160,.55);color:#fff;font-weight:700;cursor:pointer}'+
 '.act-tab.on{background:#7c5cd6}.act-grid{display:grid;grid-template-columns:1fr;gap:10px}'+
 '@media(min-width:768px){.act-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1200px){.act-grid{grid-template-columns:repeat(3,1fr)}}'+
 '.act-card{border:1px solid rgba(196,167,255,.35);border-radius:14px;padding:12px;background:rgba(255,255,255,.05)}'+
 '.act-muted{color:#cfc4f2;font-size:.9rem;line-height:1.6}.act-p0{color:#ffe9a8;font-weight:800}';
document.head.appendChild(css);
var wrap=document.createElement('div');wrap.className='act-wrap';wrap.id='act-wrap';
wrap.innerHTML='<div class="act-panel" role="dialog" aria-label="內容儲備庫">'+
 '<div class="act-head"><h2>內容分流・儲備庫</h2><button class="act-act" id="act-close" style="min-width:76px">關閉</button></div>'+
 '<p class="act-muted">優先完成 FIRST ORBIT 主線與核心循環；其餘分批，活動結合既有系統，擴充保留企劃不取消。已施工整合沿用、不拆除。</p>'+
 '<div class="act-tabs" id="act-tabs"></div><div id="act-body"></div></div>';
document.body.appendChild(wrap);
wrap.querySelector('#act-close').onclick=function(){wrap.style.display='none';};
var TABS=[['overview','總覽優先級'],['registry','儲備庫'],['built','已施工評估'],['loop','核心循環']];
var cur='overview',curCat='MAIN';
function entryCard(e){
  return '<div class="act-card"><b>'+esc(e.title)+'</b> <span class="'+(e.priority==='P0'?'act-p0':'')+'">'+e.priority+'</span>'+
   '<p class="act-muted">'+e.cat+' '+CATEGORIES[e.cat]+'｜'+esc(e.status)+'<br>前置：'+esc(e.prereq)+
   '<br>時間軸：'+esc(e.timeline)+'<br>角色：'+esc(e.chars)+'<br>資產：'+esc(e.assets)+'</p></div>';
}
function render(){
  wrap.querySelector('#act-tabs').innerHTML=TABS.map(function(t){
    return '<button class="act-tab'+(cur===t[0]?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>';}).join('');
  wrap.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){cur=b.dataset.tab;render();};});
  var b=wrap.querySelector('#act-body'),c=counts();
  if(cur==='overview'){
    b.innerHTML='<div class="act-grid">'+Object.keys(CATEGORIES).map(function(k){
      return '<div class="act-card"><b>'+k+' '+CATEGORIES[k]+'</b><p class="act-muted">'+c[k]+' 項</p></div>';}).join('')+'</div>'+
     '<h3>P0 優先（主線＋核心循環）</h3><div class="act-grid">'+
     REGISTRY.filter(function(e){return e.priority==='P0';}).map(entryCard).join('')+'</div>';
  }else if(cur==='registry'){
    b.innerHTML='<div class="act-tabs">'+Object.keys(CATEGORIES).map(function(k){
      return '<button class="act-tab'+(curCat===k?' on':'')+'" data-cat="'+k+'">'+k+' '+CATEGORIES[k]+'（'+c[k]+'）</button>';}).join('')+'</div>'+
     '<div class="act-grid">'+byCat(curCat).map(entryCard).join('')+'</div>';
    b.querySelectorAll('[data-cat]').forEach(function(x){x.onclick=function(){curCat=x.dataset.cat;render();};});
  }else if(cur==='built'){
    b.innerHTML='<div class="act-grid">'+BUILT.map(function(m){
      return '<div class="act-card"><b>'+esc(m.module)+'</b><p class="act-muted">'+esc(m.cat)+'｜'+esc(m.action)+'<br>'+esc(m.verdict)+'</p></div>';}).join('')+'</div>';
  }else{
    b.innerHTML='<p class="act-muted">常駐核心玩法，優先保留並完善：</p><div class="act-grid">'+
     CORE_LOOP.map(function(x,i){return '<div class="act-card"><b>'+(i+1)+'. '+esc(x)+'</b></div>';}).join('')+'</div>'+
     '<p class="act-muted">EXPANSION（自由家具・住宅客製・完整衣櫃・大量商店・複雜旅行・完整家庭模擬・深度產業數值・大量其他團玩法・完整影音）保留企劃，先以場景劇情既有系統呈現。</p>';
  }
}
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
function openPanel(){if(!isProducerFlag())return false;wrap.style.display='flex';render();}
global.AstraContent={open:openPanel,REGISTRY:REGISTRY,CATEGORIES:CATEGORIES,BUILT:BUILT,
  CORE_LOOP:CORE_LOOP,byCat:byCat,counts:counts,validate:validate};
})(typeof window!=='undefined'?window:globalThis);
