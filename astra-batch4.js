/* ASTRA:INK batch4 (test server only): other-group & NPC events, music/art
   inventory, migration + RLS + chat-relay status probes (read-only).
   Additive; never overwrites legacy saves; no canon invention — names from
   astra-canon.js / approved rosters. Unconfirmed items stay DRAFT/PENDING. */
(function (global) {
'use strict';
var KEY = 'astra-batch4-v1';
var SUPABASE_URL = 'https://dcdpsrnrvxjptwzactyn.supabase.co'; // test project only

var GROUPS = [
  { id:'aquila', name:'Aquila', note:'SE125 出道前輩團，力量×隊形；各自團隊，玩家非其經紀人',
    members:['江春佐','韓翔真','顧蓮司','程燦','唐晴翔','姜綾人','羅予澈','葉知夏','許承陽','高理久'],
    events:[['走廊打招呼','江春佐在公司走廊向四人點頭，聊起出道初期的舞台經驗。'],
            ['聯合舞台彩排','與 Aquila 同場彩排，隊形與走位互相學習，不弱化任何一方。'],
            ['家族演唱會候選','跨團合作依進度逐步開放（DRAFT，待製作人確認排程）。']] },
  { id:'pegasus', name:'Pegasus', note:'王子系四人團，登場年資 PENDING',
    members:['皇甫憐央','沈禮司','賀清聆','桐天朗'],
    events:[['錄音室擦身','賀清聆借用錄音室時與白予澈交換編曲想法。'],
            ['造型室偶遇','唐小葵同時幫兩團確認造型，行程互不干擾。']] },
  { id:'delphinus', name:'Delphinus', note:'清新流線五人女團，登場年資 PENDING',
    members:['江澪','林夏生','白小栞','沈蘭','蘇美琴'],
    events:[['和聲交流','江澪的高音和聲練習被夏曜安聽見，互相打氣。'],
            ['食堂拼桌','午餐時間在公司食堂拼桌，聊各自的行程。']] }
];
var NPCS = [
  ['裴靜嵐','董事長','只在重大決策出場；親屬關係依知情階段揭露'],
  ['周明修','總經理','日常營運'],
  ['林知夏','藝人經紀部主管','玩家導師'],
  ['程曼音','音樂總監','專輯審查'],
  ['方以諾','行銷企劃部主管','視覺宣傳'],
  ['高翔','舞蹈指導老師','培訓'],
  ['陳柏哲（阿哲）','舞台監督','演出製作'],
  ['唐小葵','造型師','造型設計'],
  ['許言寧','法務主管','合約協商'],
  ['梁承岳','財務行政','預算行政'],
  ['蘇以晴','公關','行銷企劃部'],
  ['陳默','錄音工程師','音樂製作'],
  ['徐可昕','隨團助理（候選）','出道後加入 PENDING']
];
var MUSIC = [
  ['Ink the Stars','團體主打','已整合'],['Orbit Line','團體','已整合'],
  ['Velvet Eclipse','陸燼','已整合'],['Lunar Code','白予澈','已整合'],
  ['Shine Brighter','夏曜安','已整合'],['Silent Crown','沈律衡','已整合'],
  ['ECLIPSE','陸燼×白予澈','已整合'],['SUNDAY','白予澈×夏曜安（兩版）','已整合'],
  ['CHECKMATE','陸燼×沈律衡（兩版）','已整合'],['OVERHEAT','陸燼×夏曜安','已整合'],
  ['PERFECT PLAN','沈律衡×夏曜安','已整合'],['UNSPOKEN','白予澈×沈律衡','已整合'],
  ['BGM 純音樂 1／2','主頁／探索','已整合'],
  ['戀愛主題曲 ×4','候選方向','PENDING，先盤點既有歌曲'],
  ['告白語音','候選','PENDING，聲線合法授權後製作']
];
var ART = [
  ['既有場景／卡面／自拍／古風','沿用正式服 assets（唯讀引用）','已整合'],
  ['美術清單 144 項（含 ROM 告白 CG ×4）','DORM/COMP/NPC/SCENE/CG/ARCH/CITY/HOTEL/FAMILY/ROM','ART PENDING'],
  ['優先級 P0–P3 兩版數字','UIUX 31/50/39/20 vs 清單實算','待製作人對齊'],
  ['圖片額度','2026-12-19 恢復後依開發需求分批','PENDING']
];

function pickEvents(dateStr){
  var seed=0; for(var i=0;i<dateStr.length;i++)seed=(seed*31+dateStr.charCodeAt(i))>>>0;
  return GROUPS.map(function(g,gi){
    var ev=g.events[(seed+gi)%g.events.length];
    return {group:g.name,title:ev[0],desc:ev[1],id:g.id+':'+ev[0]};
  });
}
function migrationChecks(map){
  return {
    legacyUnits:!!map['astra-units-v1'], coreV2:!!map['astra-core-v2'],
    batch3:!!map['astra-batch3-v1'], batch4:!!map[KEY],
    firstOrbit:Object.keys(map).some(function(k){return k.indexOf('first-orbit')>=0;}),
    totalKeys:Object.keys(map).length,
    totalBytes:Object.keys(map).reduce(function(a,k){return a+String(map[k]||'').length;},0)
  };
}
var api={GROUPS:GROUPS,NPCS:NPCS,MUSIC:MUSIC,ART:ART,pickEvents:pickEvents,migrationChecks:migrationChecks};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
global.AstraBatch4=api;
if(typeof document==='undefined')return;

function load(){var d={done:{}};try{var s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)Object.assign(d,s);}catch(e){}return d;}
var S=load(); function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

var css=document.createElement('style');
css.textContent=
'#ab4-panel{position:fixed;inset:0;z-index:99991;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:64px 10px 10px;box-sizing:border-box}'+
'#ab4-card{background:#17102b;color:#f2ecff;border:1px solid #6d5bd0;border-radius:16px;width:min(960px,96vw);max-height:calc(100dvh - 84px);overflow-y:auto;overscroll-behavior:contain;padding:16px;box-sizing:border-box}'+
'.ab4-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}'+
'.ab4-tab{background:#241a45;color:#d9d0ff;border:1px solid #6d5bd0;border-radius:999px;padding:8px 14px;cursor:pointer}'+
'.ab4-tab.on{background:#6d5bd0;color:#fff}'+
'.ab4-grid{display:grid;grid-template-columns:1fr;gap:10px}'+
'@media(min-width:640px){.ab4-grid{grid-template-columns:1fr 1fr}}'+
'@media(min-width:1024px){.ab4-grid{grid-template-columns:1fr 1fr 1fr}}'+
'.ab4-box{background:#1f1740;border:1px solid #463a7d;border-radius:12px;padding:12px}'+
'.ab4-muted{color:#b9aede;font-size:14px;line-height:1.6}'+
'.ab4-act{background:#3a2c72;color:#fff;border:1px solid #8a76e8;border-radius:10px;padding:8px 12px;margin:4px 4px 0 0;cursor:pointer}'+
'.ab4-act[disabled]{opacity:.45;cursor:not-allowed}';
document.head.appendChild(css);

var panel=document.createElement('div');panel.id='ab4-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','跨團與系統盤點');
panel.innerHTML='<div id="ab4-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="margin:0">跨團・NPC・盤點</h2><button class="ab4-act" id="ab4-close">關閉</button></div><div class="ab4-tabs" id="ab4-tabs"></div><div id="ab4-body"></div></div>';
document.body.appendChild(panel);
panel.querySelector('#ab4-close').onclick=function(){panel.style.display='none';};
panel.addEventListener('click',function(e){if(e.target===panel)panel.style.display='none';});

var TABS=[['groups','其他團體'],['npc','公司 NPC'],['assets','音樂美術'],['status','遷移與系統狀態']];
var cur='groups';
function boxes(items){return '<div class="ab4-grid">'+items.map(function(x){return '<div class="ab4-box"><h4 style="margin:0 0 6px">'+esc(x[0])+'</h4><p class="ab4-muted">'+esc(x[1])+'</p>'+(x[2]||'')+'</div>';}).join('')+'</div>';}
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
function openPanel(){if(!isProducerFlag())return false;panel.style.display='flex';render();}

function render(){
  var t=panel.querySelector('#ab4-tabs');t.innerHTML='';
  TABS.forEach(function(x){var b=document.createElement('button');b.className='ab4-tab'+(cur===x[0]?' on':'');b.textContent=x[1];
    b.onclick=function(){cur=x[0];render();};t.appendChild(b);});
  var b=panel.querySelector('#ab4-body');
  var today=new Date(Date.now()+288e5).toISOString().slice(0,10);
  if(cur==='groups'){
    var daily=pickEvents(today);
    b.innerHTML='<p class="ab4-muted">其他團有各自團隊與行程，玩家不是他們的經紀人；輕量日常、依進度逐步開放，不一次寫滿。</p>'+
      GROUPS.map(function(g){return '<h3>'+esc(g.name)+'</h3><p class="ab4-muted">'+esc(g.note)+'｜成員：'+g.members.join('、')+'</p>';}).join('')+
      '<h3>今日跨團事件</h3>'+boxes(daily.map(function(ev){
        var done=!!S.done[today+':'+ev.id];
        return [ev.group+'｜'+ev.title,ev.desc+(done?'（已完成）':''),
          '<button class="ab4-act" data-ev="'+esc(ev.id)+'" '+(done?'disabled':'')+'>完成</button>'];
      }));
    b.querySelectorAll('[data-ev]').forEach(function(x){x.onclick=function(){S.done[today+':'+x.dataset.ev]=true;save();render();};});
  }else if(cur==='npc'){
    b.innerHTML='<p class="ab4-muted">公司八部門：藝人經紀、音樂製作、行銷企劃、演出製作、藝人培訓、造型設計、財務行政、法務（公關暫隸行銷企劃）。NPC 細節 DRAFT 待審核。</p>'+
      boxes(NPCS.map(function(n){return [n[0],n[1]+'｜'+n[2]];}));
  }else if(cur==='assets'){
    b.innerHTML='<h3>音樂</h3>'+boxes(MUSIC.map(function(m){return [m[0],m[1]+'｜'+m[2]];}))+
      '<h3>美術</h3>'+boxes(ART.map(function(a){return [a[0],a[1]+'｜'+a[2]];}));
  }else{
    var map={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);map[k]=localStorage.getItem(k);}}catch(e){}
    var mc=migrationChecks(map);
    b.innerHTML='<div class="ab4-box"><h3 style="margin-top:0">遷移盤點（唯讀實測）</h3>'+
      '<p class="ab4-muted">本機存檔鍵 '+mc.totalKeys+' 個、約 '+mc.totalBytes+' bytes。舊版日常：'+mc.legacyUnits+'｜核心 v2：'+mc.coreV2+'｜主線進度：'+mc.firstOrbit+'｜batch3：'+mc.batch3+'。不覆寫、不重置，遷移前備份、失敗回滾。</p>'+
      '<button class="ab4-act" id="ab4-probe">探測測試服 RLS 與 chat-relay（唯讀）</button>'+
      '<p class="ab4-muted" id="ab4-probe-out">尚未探測。</p></div>';
    b.querySelector('#ab4-probe').onclick=function(){
      var out=b.querySelector('#ab4-probe-out');out.textContent='探測中…';
      var anonKey=(global.__ASTRA_SUPABASE_ANON__||'');
      function probe(path,opts){return fetch(SUPABASE_URL+path,opts).then(function(r){return r.status;}).catch(function(){return 'ERR';});}
      Promise.all([
        probe('/functions/v1/chat-relay',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),
        probe('/rest/v1/story_drafts?select=status&limit=1',{headers:anonKey?{apikey:anonKey}:{}}),
        probe('/rest/v1/admin_allowlist?select=email&limit=1',{headers:anonKey?{apikey:anonKey}:{}})
      ]).then(function(r){
        out.textContent='chat-relay 未授權回應：'+r[0]+'（401=已部署且擋未登入）｜story_drafts anon：'+r[1]+'（僅 PUBLISHED 可讀）｜admin_allowlist anon：'+r[2]+'（401/403=鎖定）。';
      });
    };
  }
}

/* Entry inside batch3 panel tabs area if present; else nav clone. */
function inject(){
  if(document.getElementById('ab4-entry'))return;
  var host=document.getElementById('ab3-tabs');
  if(host){
    var b=document.createElement('button');b.id='ab4-entry';b.className='ab3-tab';b.textContent='跨團盤點';
    b.onclick=function(){openPanel();};host.appendChild(b);return;
  }
}
var q=false;
new MutationObserver(function(){if(q)return;q=true;setTimeout(function(){q=false;inject();},400);})
  .observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',inject);
setTimeout(inject,1000);
global.AstraBatch4.open=openPanel;
})(typeof window!=='undefined'?window:globalThis);
