/* ASTRA:INK 測試服：缺口1-3 整合層
   1) 新玩家流程：登記後唯一預設進 story-new（新版 FIRST ORBIT）；
      舊版主線封存不刪（存檔/章節/入口保留在「舊版主線（封存）」），
      老玩家不被導向、不動舊進度。
   2) story-new：選項可點並保存、主線循序解鎖、支線已讀保存、
      完成獎勵與共同記憶（寫入既有 astra-pending-shared-events-v1，
      回主頁由聊天層併入共同記憶，id 去重）。
   3) FIRST ORBIT 完成獎勵真發：星墨真的入主存檔（gacha.starInk＋
      ledger），claimId 寫入 gacha.claims 防重領；無主存檔時先排隊，
      回 index 後經 __astraActions.grantStarInk 發放（不直接改 React
      記憶體中的存檔）。舊版封存章節當年完成頁寫「已記入存檔」卻未發，
      一併補發（每章一次，claimId 防重）。
   獎勵額度沿用舊主線既有尺度（章節100／全完成300），支線50；
   集中在 REWARDS 可調，未經批准不改正式服。 */
(function (global) {
  "use strict";

  var SAVE_KEY = "astra-ink-share-save-v1";
  var READER_KEY = "astra-storynew-reader-v1";
  var PENDING_REWARD_KEY = "astra-storynew-pending-rewards-v1";
  var PENDING_EVENT_KEY = "astra-pending-shared-events-v1";
  var ONBOARDED_KEY = "astra-storynew-onboarded-v1";
  var PREF_KEY = "astra-mainline-pref-v1";
  var OLD_FO_KEY = "astra-first-orbit-v1";
  var REWARDS = { chapter: 100, side: 50, complete: 300, archiveChapter: 100, archiveComplete: 300 };
  var CHAPTERS = ["ch00","ch01","ch02","ch03","ch04","ch05","ch06","ch07",
                  "ch08","ch09","ch10","ch11","ch12"];
  var CH_TITLES = ["序章","第一章","第二章","第三章","第四章","第五章","第六章",
                   "第七章","第八章","第九章","第十章","第十一章","第十二章"];
  var SIDES = ["side.growth01","side.growth02","side.growth03","side.growth04",
    "side.duo01","side.duo02","side.duo03","side.duo04","side.duo05","side.duo06",
    "side.romance01","side.romance02","side.romance03","side.romance04",
    "side.life01","side.life02","side.life03","side.life04","side.life05"];
  var OLD_IDS = ["prologue","ch1","ch2","ch3","ch4","ch5","ch6","ch7","ch8",
                 "ch9","ch10","ch11","ch12","finale"];
  var ALL4 = ["viren","silas","nova","noir"];
  var SIDE_PEOPLE = {
    "side.growth01":["viren"],"side.growth02":["silas"],
    "side.growth03":["nova"],"side.growth04":["noir"],
    "side.duo01":["viren","silas"],"side.duo02":["viren","nova"],
    "side.duo03":["viren","noir"],"side.duo04":["silas","nova"],
    "side.duo05":["silas","noir"],"side.duo06":["nova","noir"],
    "side.romance01":["viren"],"side.romance02":["silas"],
    "side.romance03":["nova"],"side.romance04":["noir"]
  };

  function isObj(v){return !!v&&typeof v==="object"&&!Array.isArray(v);}
  function readJSON(ls,k){try{var v=JSON.parse(ls.getItem(k)||"null");return v;}catch(e){return null;}}
  function writeJSON(ls,k,v){try{ls.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
  function claimIdFor(kind,id){
    if(kind==="chapter")return "storynew-"+id+"-v1";
    if(kind==="side")return "storynew-"+String(id).replace(/\./g,"-")+"-v1";
    if(kind==="complete")return "storynew-first-orbit-complete-v1";
    if(kind==="archive")return "fo-archive-"+id+"-v1";
    if(kind==="archiveComplete")return "fo-archive-complete-v1";
    return "storynew-"+kind+"-"+id+"-v1";
  }

  /* ---- 循序鎖：已讀永遠可重看；未讀須前一章已讀。支線須讀完第二章 ---- */
  function chapterUnlocked(sec,read){
    var i=CHAPTERS.indexOf(sec);if(i<0)return false;
    if(i===0)return true;
    read=read||[];
    return read.indexOf(sec)>=0||read.indexOf(CHAPTERS[i-1])>=0;
  }
  function sideUnlocked(sideId,read,sideRead){
    if(sideRead&&sideRead[sideId])return true;
    return (read||[]).indexOf("ch02")>=0;
  }
  function nextUnread(read){
    for(var i=0;i<CHAPTERS.length;i++)
      if((read||[]).indexOf(CHAPTERS[i])<0)return CHAPTERS[i];
    return "";
  }

  /* ---- 選項文字解析（純函式，供測試） ---- */
  var OPT_RE=/^([ABC])(?:[.．]\s*|(?=[「（]))(.+)$/;
  function parseOptionLine(text){
    var m=String(text||"").trim().match(OPT_RE);
    return m?{key:m[1],text:m[1]+". "+m[2].trim()}:null;
  }
  function parseCombined(text){
    var t=String(text||"").trim();
    if(t.indexOf("／")<0)return null;
    var parts=t.split("／").map(function(s){return s.trim();});
    var label="",opts=[];
    parts.forEach(function(p,i){
      var m=p.match(/^(.*?)([ABC])[.．]\s*(.+)$/);
      if(!m)return;
      if(i===0&&m[1])label=m[1].replace(/[—\-：:]\s*$/,"").trim();
      opts.push({key:m[2],text:m[2]+". "+m[3].trim()});
    });
    return opts.length>=2?{label:label,options:opts}:null;
  }
  function parseEmbedded(text){
    var t=String(text||"");
    if(t.indexOf("**選項")<0||t.indexOf("\n")<0)return null;
    var lines=t.split("\n"),head=-1;
    for(var i=0;i<lines.length;i++)
      if(/^\*\*選項/.test(lines[i].trim())){head=i;break;}
    if(head<0)return null;
    var opts=[];
    for(var j=head+1;j<lines.length;j++){
      var o=parseOptionLine(lines[j]);if(o)opts.push(o);
    }
    if(opts.length<2)return null;
    return {narrative:lines.slice(0,head).join("\n").trim(),
            label:lines[head].trim().replace(/\*\*/g,""),options:opts};
  }
  function isChoiceLabel(text){
    var t=String(text||"").trim();
    return /^選項[：:]/.test(t)||/^\*\*選項/.test(t)||/^選項[一二三]/.test(t)||
           /選項\*\*$/.test(t);
  }

  /* ---- 獎勵真發（直接寫主存檔版；story-new 頁使用） ---- */
  function grantDirect(ls,claimId,amount,source,now){
    amount=Math.floor(Number(amount)||0);
    if(!claimId||amount<=0)return {ok:false,error:"bad-claim"};
    var save=readJSON(ls,SAVE_KEY);
    if(!isObj(save)||!isObj(save.gacha))return {ok:false,pending:true,error:"no-save"};
    var g=save.gacha;
    if(!Array.isArray(g.claims))g.claims=[];
    if(g.claims.indexOf(claimId)>=0)return {ok:false,already:true,amount:0};
    g.claims.push(claimId);
    g.starInk=(Number(g.starInk)||0)+amount;
    if(!Array.isArray(save.ledger))save.ledger=[];
    var nid=Number(save.nextLedgerId)||
      save.ledger.reduce(function(a,e){return Math.max(a,(Number(e&&e.id)||0)+1);},1);
    save.ledger.push({id:nid,delta:amount,balanceAfter:g.starInk,source:source,
      createdAt:new Date(now||Date.now()).toISOString()});
    save.nextLedgerId=nid+1;
    save.lastSavedAt=new Date(now||Date.now()).toISOString();
    if(!writeJSON(ls,SAVE_KEY,save)){
      return {ok:false,pending:true,error:"write-failed"};
    }
    return {ok:true,amount:amount,balance:g.starInk};
  }
  function queueReward(ls,claimId,amount,source){
    var q=readJSON(ls,PENDING_REWARD_KEY);
    if(!Array.isArray(q))q=[];
    if(q.some(function(x){return x.claimId===claimId;}))return q;
    q.push({claimId:claimId,amount:amount,source:source,at:Date.now()});
    writeJSON(ls,PENDING_REWARD_KEY,q);
    return q;
  }
  /* 發獎入口：先真發；無存檔/寫入失敗才排隊（claimId 去重，不重領） */
  function award(ls,claimId,amount,source,now){
    var r=grantDirect(ls,claimId,amount,source,now);
    if(r.pending)queueReward(ls,claimId,amount,source);
    return r;
  }
  function chapterReward(sec){
    var i=CHAPTERS.indexOf(sec);
    return {claimId:claimIdFor("chapter",sec),amount:REWARDS.chapter,
      source:"新版主線・"+(CH_TITLES[i]||sec)+"完成獎勵"};
  }
  function sideReward(sideId,title){
    return {claimId:claimIdFor("side",sideId),amount:REWARDS.side,
      source:"新版支線・"+(title||sideId)+"完成獎勵"};
  }
  function completeReward(){
    return {claimId:claimIdFor("complete"),amount:REWARDS.complete,
      source:"FIRST ORBIT 新版主線全章完成獎勵"};
  }
  /* 舊版封存補發計畫：只算真的讀完（skipped 不算），全讀完再加完成獎勵 */
  function archiveRewardPlan(oldFo){
    var read=isObj(oldFo)&&isObj(oldFo.read)?oldFo.read:{};
    var plan=[];
    OLD_IDS.forEach(function(id){
      if(read[id]===true)plan.push({claimId:claimIdFor("archive",id),
        amount:REWARDS.archiveChapter,source:"舊版 FIRST ORBIT（封存）・"+id+" 完成獎勵補發"});
    });
    if(plan.length===OLD_IDS.length)plan.push({claimId:claimIdFor("archiveComplete"),
      amount:REWARDS.archiveComplete,source:"舊版 FIRST ORBIT（封存）全章完成獎勵補發"});
    return plan;
  }

  /* ---- 共同記憶：排入既有 pending 佇列（聊天層併入、id 去重） ---- */
  function queueMemory(ls,ev){
    var q=readJSON(ls,PENDING_EVENT_KEY);
    if(!Array.isArray(q))q=[];
    if(q.some(function(x){return x&&x.id===ev.id;}))return false;
    q.push(ev);
    return writeJSON(ls,PENDING_EVENT_KEY,q.slice(-60));
  }
  function memoryEvent(sec,title,choiceTexts){
    var people=SIDE_PEOPLE[sec]||ALL4;
    var content="讀完《"+title+"》";
    if(choiceTexts&&choiceTexts.length)
      content+="；你的選擇："+choiceTexts.join("；");
    return {id:"storynew-"+String(sec).replace(/\./g,"-"),
      content:content.slice(0,220),summary:content.slice(0,220),
      participants:people.slice(),source:"story-new",type:"story",
      time:Date.now()};
  }

  /* ---- 新玩家判定（純函式）：登記後、無任何舊進度、未導向過 ---- */
  function isNewPlayer(state){
    if(!state||!state.name)return false;
    if(state.onboarded)return false;
    if(state.oldProgress)return false;
    if(state.storyNewRead>0)return false;
    return true;
  }
  function hasOldProgress(save,oldFo){
    var st=isObj(save)&&isObj(save.story)?save.story:{};
    if(st.completed||Number(st.chapter)>1||Number(st.step)>0)return true;
    /* 任何遊玩痕跡都算老玩家（換裝置雲端同步途中也不誤導向） */
    if(isObj(save)){
      if(Number(save.day)>1)return true;
      var g=isObj(save.gacha)?save.gacha:{};
      if(Number(g.totalPulls)>0)return true;
      if(isObj(g.cards)&&Object.keys(g.cards).length)return true;
      var mem=isObj(save.members)?save.members:{};
      var aff=Object.keys(mem).reduce(function(a,id){
        return a+(Number(mem[id]&&mem[id].affinity)||0);},0);
      if(aff>0)return true;
    }
    var read=isObj(oldFo)&&isObj(oldFo.read)?oldFo.read:{};
    return OLD_IDS.some(function(id){return !!read[id];});
  }

  var api={SAVE_KEY:SAVE_KEY,READER_KEY:READER_KEY,
    PENDING_REWARD_KEY:PENDING_REWARD_KEY,PENDING_EVENT_KEY:PENDING_EVENT_KEY,
    ONBOARDED_KEY:ONBOARDED_KEY,REWARDS:REWARDS,CHAPTERS:CHAPTERS,
    CH_TITLES:CH_TITLES,SIDES:SIDES,OLD_IDS:OLD_IDS,
    chapterUnlocked:chapterUnlocked,sideUnlocked:sideUnlocked,
    nextUnread:nextUnread,parseOptionLine:parseOptionLine,
    parseCombined:parseCombined,parseEmbedded:parseEmbedded,
    isChoiceLabel:isChoiceLabel,grantDirect:grantDirect,queueReward:queueReward,
    award:award,chapterReward:chapterReward,sideReward:sideReward,
    completeReward:completeReward,archiveRewardPlan:archiveRewardPlan,
    queueMemory:queueMemory,memoryEvent:memoryEvent,
    isNewPlayer:isNewPlayer,hasOldProgress:hasOldProgress,claimIdFor:claimIdFor};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  global.AstraStoryNewFlow=api;

  if(typeof document==="undefined"||typeof localStorage==="undefined")return;
  var ls=localStorage;

  function toast(msg){
    var d=document.getElementById("sn-flow-toast");
    if(!d){d=document.createElement("div");d.id="sn-flow-toast";
      d.setAttribute("role","status");
      d.style.cssText="position:fixed;left:50%;bottom:22px;transform:translateX(-50%);"+
        "z-index:10000;background:#2c1e4d;color:#f4f1ff;border:1px solid #a78bfa;"+
        "border-radius:999px;padding:10px 18px;font-weight:700;max-width:92vw;"+
        "text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)";
      document.body.appendChild(d);}
    d.textContent=msg;d.style.display="block";
    clearTimeout(d._t);d._t=setTimeout(function(){d.style.display="none";},3600);
  }
  function readerState(){
    var s=readJSON(ls,READER_KEY);
    if(!isObj(s))s={};
    if(!isObj(s.choices))s.choices={};
    if(!isObj(s.sideRead))s.sideRead={};
    if(!Array.isArray(s.memories))s.memories=[];
    return s;
  }
  function saveReader(s){s.updatedAt=Date.now();writeJSON(ls,READER_KEY,s);}
  function mainRead(){
    if(global.AstraStoryProgress){
      try{var v=global.AstraStoryProgress.legacyView(ls);
        if(v&&Array.isArray(v.read))return v.read;}catch(e){}
    }
    var p=readJSON(ls,"astra-storynew-progress-v1");
    return p&&Array.isArray(p.read)?p.read:[];
  }

  /* ================= story-new 閱讀頁 ================= */
  function initReader(){
    var secs=CHAPTERS.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    if(!secs.length)return false;
    var sideSecs=SIDES.map(function(id){return document.getElementById(id);})
      .filter(Boolean);
    var st=readerState();

    var css=document.createElement("style");css.id="sn-flow-css";
    css.textContent=
      ".sn-choices{display:flex;flex-direction:column;gap:8px;margin:12px 0}"+
      ".sn-choice-btn{text-align:left;background:#3a2a6b;color:#f2eefc;"+
      "border:1px solid rgba(196,167,255,.45);border-radius:12px;padding:12px 14px;"+
      "font:inherit;line-height:1.6;cursor:pointer;width:100%}"+
      ".sn-choice-btn[aria-pressed=\"true\"]{background:#6d4fc2;border-color:#e8c87a;"+
      "box-shadow:0 0 0 1px #e8c87a inset}"+
      ".sn-choice-label{color:#e8c87a;font-weight:800;margin:14px 0 4px}"+
      ".sn-locked>*:not(h2):not(.sn-lock-note){display:none!important}"+
      ".sn-lock-note{background:#241b45;border:1px dashed rgba(196,167,255,.6);"+
      "border-radius:12px;padding:14px;color:#cfc4f5}"+
      ".sn-done-bar{margin-top:18px;border-top:1px solid rgba(196,167,255,.35);"+
      "padding-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center}"+
      ".sn-done-btn{background:#e8c87a;color:#241b45;border:0;border-radius:999px;"+
      "padding:12px 20px;font:inherit;font-weight:900;cursor:pointer}"+
      ".sn-done-btn[disabled]{opacity:.55;cursor:default}"+
      ".sn-next-btn{background:transparent;color:#e8c87a;border:1px solid #e8c87a;"+
      "border-radius:999px;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer}"+
      "#sn-nav a.sn-nav-locked{opacity:.45}"+
      ".sn-read-tag{color:#ffe9a8;font-weight:800}";
    document.head.appendChild(css);

    /* ---- 選項可點化 ---- */
    var groupsBySec={};
    function makeChoices(secId,label,options,anchor){
      var idx=(groupsBySec[secId]=groupsBySec[secId]||[]).length;
      var gid=secId+"#"+idx;
      groupsBySec[secId].push(gid);
      var wrap=document.createElement("div");wrap.className="sn-choices";
      wrap.dataset.choiceGroup=gid;
      if(label){var lab=document.createElement("p");
        lab.className="sn-choice-label";lab.textContent=label;wrap.appendChild(lab);}
      options.forEach(function(o){
        var b=document.createElement("button");b.type="button";
        b.className="sn-choice-btn";b.textContent=o.text;
        b.dataset.choiceKey=o.key;
        var saved=st.choices[gid];
        b.setAttribute("aria-pressed",saved&&saved.key===o.key?"true":"false");
        b.addEventListener("click",function(){
          st.choices[gid]={key:o.key,text:o.text,at:Date.now()};
          saveReader(st);
          wrap.querySelectorAll(".sn-choice-btn").forEach(function(x){
            x.setAttribute("aria-pressed",x===b?"true":"false");});
          toast("已記錄你的選擇："+o.text);
          refreshDoneBars();
        });
        wrap.appendChild(b);
      });
      anchor.parentNode.insertBefore(wrap,anchor.nextSibling);
      return wrap;
    }
    function makeChoiceButton(secId,gid,o,anchor){
      var wrap=document.createElement("div");wrap.className="sn-choices";
      wrap.dataset.choiceGroup=gid;
      var b=document.createElement("button");b.type="button";
      b.className="sn-choice-btn";b.textContent=o.text;
      b.dataset.choiceKey=o.key;
      var saved=st.choices[gid];
      b.setAttribute("aria-pressed",saved&&saved.key===o.key?"true":"false");
      b.addEventListener("click",function(){
        st.choices[gid]={key:o.key,text:o.text,at:Date.now()};
        saveReader(st);
        document.querySelectorAll(
          '.sn-choices[data-choice-group="'+gid+'"] .sn-choice-btn')
          .forEach(function(x){
            x.setAttribute("aria-pressed",
              x.dataset.choiceKey===o.key?"true":"false");});
        toast("已記錄你的選擇："+o.text);
        refreshDoneBars();
      });
      wrap.appendChild(b);
      anchor.parentNode.insertBefore(wrap,anchor.nextSibling);
      return wrap;
    }
    function transformSection(sec){
      var secId=sec.id;
      var paras=[].slice.call(sec.querySelectorAll(":scope > p"));
      var i=0;
      while(i<paras.length){
        var p=paras[i],text=p.textContent||"";
        var emb=parseEmbedded(text);
        if(emb){ /* 主線內嵌選項：敘述保留、選項變按鈕 */
          p.textContent=emb.narrative;
          makeChoices(secId,emb.label,emb.options,p);
          i++;continue;
        }
        var comb=p.classList.contains("choice")?parseCombined(text):null;
        if(comb){makeChoices(secId,comb.label,comb.options,p);
          p.remove();i++;continue;}
        if(isChoiceLabel(text)){
          /* 標籤段＋後續 A/B/C 段（可跨多個標籤段） */
          var labels=[text.trim().replace(/\*\*/g,"")],opts=[],j=i+1,last=p;
          while(j<paras.length){
            var t2=paras[j].textContent||"";
            var o=parseOptionLine(t2);
            if(o){opts.push(o);last=paras[j];j++;continue;}
            if(isChoiceLabel(t2)&&!opts.length){
              labels.push(t2.trim().replace(/\*\*/g,""));last=paras[j];j++;continue;}
            break;
          }
          if(opts.length>=2){
            makeChoices(secId,labels[labels.length-1],opts,last);
            for(var k=i;k<j;k++)paras[k].remove();
            i=j;continue;
          }
        }
        if(p.classList.contains("choice")&&parseOptionLine(text)){
          /* 支線交錯排版：選項段與反應段交替（A→反應→B→反應→C）。
             按鈕留在原地（反應就在下面），同組互斥以 key 順序分組：
             key 回到 A 或倒退即新的一組。 */
          var o2=parseOptionLine(text);
          if(!sec._snGroup||o2.key==="A"||o2.key<=sec._snLastKey){
            sec._snGroup=(groupsBySec[secId]=groupsBySec[secId]||[]).length;
            groupsBySec[secId].push(secId+"#"+sec._snGroup);
          }
          sec._snLastKey=o2.key;
          makeChoiceButton(secId,secId+"#"+sec._snGroup,o2,p);
          p.remove();i++;continue;
        }
        i++;
      }
    }
    secs.concat(sideSecs).forEach(transformSection);

    /* ---- 完成列：讀完才標已讀＋發獎＋共同記憶 ---- */
    function titleOf(sec){
      var h=sec.querySelector("h2");
      return h?h.textContent.trim():sec.id;
    }
    function choicesAnswered(secId){
      return (groupsBySec[secId]||[]).every(function(g){return !!st.choices[g];});
    }
    function choiceTexts(secId){
      return (groupsBySec[secId]||[]).map(function(g){
        return st.choices[g]?st.choices[g].text:"";}).filter(Boolean);
    }
    function recordMemory(secId,title){
      var ev=memoryEvent(secId,title,choiceTexts(secId));
      if(st.memories.some(function(m){return m.id===ev.id;}))return;
      st.memories.push({id:ev.id,text:ev.content,at:Date.now()});
      saveReader(st);
      queueMemory(ls,ev);
    }
    function awardMsg(r,amount){
      if(r.ok)return "星墨 +"+amount+" 已入帳（餘額 "+r.balance+"）";
      if(r.already)return "獎勵已領過，不重複發放";
      return "星墨 +"+amount+" 已排隊，登記／回主頁後自動入帳";
    }
    function completeChapter(sec){
      var secId=sec.id;
      if(global.AstraStoryProgress)
        global.AstraStoryProgress.mark(ls,secId,"read");
      else{
        var p=readJSON(ls,"astra-storynew-progress-v1")||{read:[],last:""};
        if(p.read.indexOf(secId)<0)p.read.push(secId);
        p.last=secId;writeJSON(ls,"astra-storynew-progress-v1",p);
      }
      var rw=chapterReward(secId);
      var r=award(ls,rw.claimId,rw.amount,rw.source);
      recordMemory(secId,CH_TITLES[CHAPTERS.indexOf(secId)]+"《"+titleOf(sec)+"》");
      var msg="本章讀完・"+awardMsg(r,rw.amount);
      if(mainRead().length>=CHAPTERS.length){
        var cr=completeReward();
        var r2=award(ls,cr.claimId,cr.amount,cr.source);
        msg+="；全章完成・"+awardMsg(r2,cr.amount);
      }
      toast(msg);
      refreshLocks();refreshDoneBars();
      var navCount=document.getElementById("sn-count");
      if(navCount)navCount.textContent="已讀 "+mainRead().length+"／"+CHAPTERS.length+" 章";
    }
    function completeSide(sec){
      st.sideRead[sec.id]=Date.now();saveReader(st);
      var rw=sideReward(sec.id,titleOf(sec));
      var r=award(ls,rw.claimId,rw.amount,rw.source);
      recordMemory(sec.id,titleOf(sec));
      toast("支線讀完・"+awardMsg(r,rw.amount));
      refreshLocks();refreshDoneBars();
    }
    var doneBars={};
    function addDoneBar(sec,isSide){
      var bar=document.createElement("div");bar.className="sn-done-bar";
      var btn=document.createElement("button");btn.type="button";
      btn.className="sn-done-btn";bar.appendChild(btn);
      var tag=document.createElement("span");tag.className="sn-read-tag";
      bar.appendChild(tag);
      if(!isSide){
        var idx=CHAPTERS.indexOf(sec.id);
        if(idx>=0&&idx<CHAPTERS.length-1){
          var nx=document.createElement("button");nx.type="button";
          nx.className="sn-next-btn";nx.textContent="下一章 →";
          nx.addEventListener("click",function(){
            var t=document.getElementById(CHAPTERS[idx+1]);
            if(t)t.scrollIntoView({behavior:"smooth",block:"start"});
          });
          bar.appendChild(nx);
        }
      }
      btn.addEventListener("click",function(){
        if(isSide)completeSide(sec);else completeChapter(sec);
      });
      sec.appendChild(bar);
      doneBars[sec.id]={bar:bar,btn:btn,tag:tag,isSide:isSide,sec:sec};
    }
    secs.forEach(function(s){addDoneBar(s,false);});
    sideSecs.forEach(function(s){addDoneBar(s,true);});
    function refreshDoneBars(){
      var read=mainRead();
      Object.keys(doneBars).forEach(function(id){
        var d=doneBars[id];
        var done=d.isSide?!!st.sideRead[id]:read.indexOf(id)>=0;
        var answered=choicesAnswered(id);
        d.btn.disabled=done||!answered;
        d.btn.textContent=done?"✓ 已讀完（獎勵已領）"
          :(!answered?"先完成本章選項，再按讀完"
            :(d.isSide?"讀完支線・領星墨 +"+REWARDS.side
                      :"讀完本章・領星墨 +"+REWARDS.chapter));
        d.tag.textContent=done?"已讀":"";
      });
    }

    /* ---- 循序鎖 ---- */
    function lockNote(sec,msg){
      var n=sec.querySelector(".sn-lock-note");
      if(!n){n=document.createElement("p");n.className="sn-lock-note";
        var h=sec.querySelector("h2");
        if(h&&h.nextSibling)sec.insertBefore(n,h.nextSibling);
        else sec.appendChild(n);}
      n.textContent=msg;
    }
    function refreshLocks(){
      var read=mainRead();
      secs.forEach(function(sec,i){
        var open=chapterUnlocked(sec.id,read);
        sec.classList.toggle("sn-locked",!open);
        sec.dataset.snLocked=open?"":"1";
        if(!open)lockNote(sec,"🔒 讀完"+CH_TITLES[i-1]+"後解鎖這一章。");
        else{var n=sec.querySelector(".sn-lock-note");if(n)n.remove();}
      });
      sideSecs.forEach(function(sec){
        var open=sideUnlocked(sec.id,read,st.sideRead);
        sec.classList.toggle("sn-locked",!open);
        sec.dataset.snLocked=open?"":"1";
        if(!open)lockNote(sec,"🔒 支線在讀完第二章後解鎖，避免劇透。");
        else{var n=sec.querySelector(".sn-lock-note");if(n)n.remove();}
      });
      document.querySelectorAll("#sn-nav a[data-ch]").forEach(function(a){
        var open=chapterUnlocked(a.dataset.ch,read);
        a.classList.toggle("sn-nav-locked",!open);
        a.setAttribute("aria-disabled",open?"false":"true");
      });
      var sideHead=document.getElementById("side-stories");
      if(sideHead){
        var doneCount=SIDES.filter(function(id){return st.sideRead[id];}).length;
        sideHead.textContent="新版支線 19 篇（已讀 "+doneCount+"／19）";
      }
    }
    document.addEventListener("click",function(e){
      var a=e.target.closest&&e.target.closest("#sn-nav a[data-ch]");
      if(a&&a.getAttribute("aria-disabled")==="true"){
        e.preventDefault();
        toast("這一章還沒解鎖，先讀完上一章。");
      }
    },true);

    /* ---- 共同記憶清單（本機可見，回主頁同步進聊天記憶） ---- */
    function renderMemories(){
      var old=document.getElementById("sn-memories");
      if(old)old.remove();
      if(!st.memories.length)return;
      var box=document.createElement("section");box.id="sn-memories";
      var h=document.createElement("h2");h.textContent="共同記憶";
      box.appendChild(h);
      var ul=document.createElement("ul");
      st.memories.slice().reverse().forEach(function(m){
        var li=document.createElement("li");li.textContent=m.text;
        ul.appendChild(li);
      });
      box.appendChild(ul);
      var main=document.querySelector("main");
      var first=main.querySelector("section");
      if(first)main.insertBefore(box,first);else main.appendChild(box);
    }
    var _record=recordMemory;
    recordMemory=function(secId,title){_record(secId,title);renderMemories();};

    refreshLocks();refreshDoneBars();renderMemories();
    global.AstraStoryNewReader={state:function(){return readerState();},
      refresh:function(){refreshLocks();refreshDoneBars();}};
    return true;
  }

  /* ================= index 主頁 ================= */
  function flushPendingRewards(){
    var q=readJSON(ls,PENDING_REWARD_KEY);
    if(!Array.isArray(q)||!q.length)return;
    var actions=global.__astraActions;
    if(!actions||!actions.grantStarInk)return; /* 等 React 就緒再試 */
    var rest=q.slice();
    (function next(){
      if(!rest.length){writeJSON(ls,PENDING_REWARD_KEY,[]);return;}
      var item=rest.shift();
      Promise.resolve(actions.grantStarInk({amount:item.amount,
        source:item.source,claimId:item.claimId}))
        .then(function(){next();})
        .catch(function(){ /* 失敗保留佇列下次再發 */
          writeJSON(ls,PENDING_REWARD_KEY,[item].concat(rest));});
    })();
  }
  function grantViaActions(plan,done){
    var actions=global.__astraActions;
    if(!actions||!actions.grantStarInk||!plan.length){if(done)done(0);return;}
    var total=0,items=plan.slice();
    (function next(){
      if(!items.length){if(done)done(total);return;}
      var it=items.shift();
      Promise.resolve(actions.grantStarInk({amount:it.amount,
        source:it.source,claimId:it.claimId}))
        .then(function(res){if(res&&res.ok)total+=it.amount;next();})
        .catch(function(){next();});
    })();
  }
  function archiveBackfill(){
    var plan=archiveRewardPlan(readJSON(ls,OLD_FO_KEY));
    if(!plan.length)return;
    var save=readJSON(ls,SAVE_KEY);
    var claims=isObj(save)&&isObj(save.gacha)&&Array.isArray(save.gacha.claims)
      ?save.gacha.claims:[];
    plan=plan.filter(function(p){return claims.indexOf(p.claimId)<0;});
    if(!plan.length)return;
    grantViaActions(plan,function(total){
      if(total>0)toast("舊版主線完成獎勵補發：星墨 +"+total+" 已入帳");
    });
  }
  function storyNewHref(){
    var read=mainRead(),nx=nextUnread(read);
    return "story-new.html"+(nx?"#"+nx:"");
  }
  function initIndex(){
    /* 新玩家：登記完成（有名字）且無舊進度 → 唯一預設進 story-new */
    var redirected=false;
    function checkNewPlayer(){
      if(redirected)return;
      var save=readJSON(ls,SAVE_KEY);
      var name=isObj(save)&&isObj(save.player)?String(save.player.name||"").trim():"";
      var state={name:name,
        onboarded:ls.getItem(ONBOARDED_KEY)==="1",
        oldProgress:hasOldProgress(save,readJSON(ls,OLD_FO_KEY)),
        storyNewRead:mainRead().length};
      if(!isNewPlayer(state))return;
      redirected=true;
      try{
        ls.setItem(PREF_KEY,"new");
        ls.setItem(ONBOARDED_KEY,"1");
        /* 舊開場序章封存：只標已看過不再自動播，資料不刪、設定可重看 */
        ls.setItem("astra-opening-seen-v1","1");
      }catch(e){}
      location.href="story-new.html#ch00";
    }
    checkNewPlayer();
    var tries=0;
    var timer=setInterval(function(){
      tries++;checkNewPlayer();
      flushPendingRewards();archiveBackfill();
      if(tries>40)clearInterval(timer);
    },800);

    /* 主頁「故事篇章」大卡：預設改走 story-new；舊版經封存入口進 */
    var bypassArchive=false;
    document.addEventListener("click",function(e){
      var arch=e.target.closest&&e.target.closest('[data-aef="archive"]');
      if(arch){
        e.preventDefault();e.stopPropagation();
        bypassArchive=true;
        var btn=document.querySelector('[data-mh="story"]');
        if(btn)btn.click();
        else toast("舊版主線（封存）入口暫時找不到，請從主頁故事篇章進入");
        setTimeout(function(){bypassArchive=false;},600);
        return;
      }
      var storyBtn=e.target.closest&&e.target.closest('[data-mh="story"]');
      if(storyBtn&&!bypassArchive){
        e.preventDefault();e.stopPropagation();
        try{ls.setItem(PREF_KEY,"new");}catch(err){}
        location.href=storyNewHref();
      }
    },true);

    /* aef 入口列補「舊版主線（封存）」小入口，舊版不刪、仍可重看 */
    function addArchiveEntry(){
      document.querySelectorAll(".aef-bar").forEach(function(bar){
        if(bar.querySelector('[data-aef="archive"]'))return;
        var b=document.createElement("button");b.type="button";
        b.className="aef-btn";b.dataset.aef="archive";
        b.innerHTML="舊版主線<small>封存・可重看</small>";
        b.setAttribute("aria-label","開啟舊版主線（封存，可重看）");
        bar.appendChild(b);
      });
    }
    var q=false;
    new MutationObserver(function(){
      if(q)return;q=true;
      setTimeout(function(){q=false;addArchiveEntry();checkNewPlayer();},350);
    }).observe(document.documentElement,{childList:true,subtree:true});
    setTimeout(addArchiveEntry,900);
    global.AstraStoryNewFlowIndex={checkNewPlayer:checkNewPlayer,
      flushPendingRewards:flushPendingRewards,archiveBackfill:archiveBackfill,
      storyNewHref:storyNewHref};
  }

  function boot(){
    if(document.getElementById("ch00"))initReader();
    else initIndex();
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",boot);
  else boot();
})(typeof window!=="undefined"?window:globalThis);
