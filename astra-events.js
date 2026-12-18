/* ASTRA:INK VOL.01 特別活動與番外 (test only, 2026-12-18).
   APPROVED DRAFT 長期活動儲備庫。統一活動結構、回顧、世界線隔離。
   先低成本可玩：今天不營業／宿舍禁止事項／未寄出的信（沿用劇情閱讀形式，
   不另建永久系統）；其餘七項儲備，企劃完成不代表程式美術音樂完成。
   候選名稱歌曲卡面稀有度未定案；核心劇情不要求抽中 SSR。 */
(function (global) {
'use strict';
/* 統一結構欄位：id/name/type/cat/storyTime/unlock/chars/chapters/choices/
   cards/music/art/minigame/archive/rewards/visibility/romance/review/status/
   worldline(common|parallel)/priority/playable */
var EVENTS = [
 {id:'event.vol01.before-orbit',name:'BEFORE ORBIT 星軌之前',type:'常駐個人前傳',cat:'EXTRA',
  storyTime:'SE126 前（四人成長）',unlock:'依共同主線進度逐步開放，不提前揭露家世與未公開背景',
  chars:'陸燼／白予澈／夏曜安／沈律衡',chapters:'四篇個人故事各四章共16章（陸燼《最初的旋律》、白予澈《未完成的樂章》、夏曜安《追逐光芒的人》、沈律衡《另一種未來》）',
  choices:'劇情閱讀為主，少量日常選擇',cards:'未成年時期不製作戀愛或成人化卡面',
  music:'沿用既有個人曲氛圍，候選未定',art:'童年少年CG、家庭與早期音樂場景 ART PENDING',
  minigame:'無（不新增經營系統）',archive:'童年照片、早期樂譜、練習筆記、第一份歌詞手稿',
  rewards:'紀事收藏（數值待經濟確認）',visibility:'私人背景，守知情權限',
  romance:'不強制童年戀愛',review:'常駐番外收藏回顧',status:'RESERVE',worldline:'common',priority:'P2',playable:false},
 {id:'event.vol01.off-orbit-dorm',name:'OFF ORBIT 宿舍禁止事項',type:'常駐團綜系列',cat:'EVENT',
  storyTime:'宿舍共同生活期',unlock:'搬入宿舍後（測試服先開放閱讀）',
  chars:'四人＋玩家',chapters:'八集可獨立閱讀：冰箱所有權爭議／凌晨兩點的音樂／誰負責洗碗／禁止進入的房間／宿舍遊戲之夜／今日主廚／一日交換興趣／宿舍公約',
  choices:'協助調查、制定規則、分工方式等分支',cards:'候選：陸燼《凌晨的旋律》、白予澈《安靜的午後》、夏曜安《布丁保衛戰》、沈律衡《宿舍秩序管理員》（稀有度未定）',
  music:'沿用既有日常音樂',art:'沿用宿舍場景，團綜花絮 ART PENDING',
  minigame:'優先沿用既有小遊戲（遊戲之夜）',archive:'宿舍公約、料理照片、遊戲合照、冰箱標籤、團綜花絮',
  rewards:'紀事收藏（數值待經濟確認）',visibility:'公開團綜與私人宿舍分開標記',
  romance:'共同世界線，私人附加獨立管理',review:'活動回顧／番外收藏重讀',status:'LIVE_TEST',worldline:'common',priority:'P1',playable:true},
 {id:'event.vol01.summer',name:'海風與盛夏',type:'夏季大型特別活動',cat:'EVENT',
  storyTime:'夏季（霽洲）',unlock:'城市與季節條件，依主線進度',
  chars:'四人＋玩家',chapters:'六章共同＋四篇個人附加（海岸線上的旋律／日落的顏色／夏日再一局／海風中的假期）',
  choices:'工作休假安排、拍攝概念、夜市組合',cards:'候選夏日休閒與海岸拍攝造型，可泳裝主題不影響主線服裝',
  music:'候選《Summer Orbit》未製作',art:'霽洲海岸場景 ART PENDING',
  minigame:'沿用既有小遊戲',archive:'海岸合照、旅行明信片、夏日飲品、拍攝花絮、旅行Vlog',
  rewards:'紀事與候選紀念卡（數值待確認）',visibility:'公開拍攝與私人休假分開',
  romance:'個人附加依關係階段友情版或戀愛版，世界線隔離；住宿不強制同房',
  review:'活動回顧重讀，核心回憶不永久消失',status:'RESERVE',worldline:'common',priority:'P2',playable:false},
 {id:'event.vol01.winter',name:'雪落之時',type:'冬季特別活動',cat:'EVENT',
  storyTime:'冬季（霧嶺）',unlock:'城市與季節條件，依主線進度',
  chars:'四人＋玩家',chapters:'六章共同＋四篇個人附加（冬夜耳機／雪落無聲／熱可可與雪人／暖意停留）',
  choices:'市集互動、聚餐聊天、旅行時刻分享',cards:'候選冬季大衣圍巾針織雪景造型',
  music:'候選《Winter Resonance》未製作',art:'霧嶺雪景溫泉街 ART PENDING',
  minigame:'沿用既有小遊戲',archive:'雪景照片、溫泉街紀念品、冬季明信片、手寫留言',
  rewards:'紀事與候選紀念卡（數值待確認）',visibility:'溫泉尊重私人空間，不用偷窺情節',
  romance:'個人附加依關係階段，世界線隔離',review:'活動回顧重讀',status:'RESERVE',worldline:'common',priority:'P2',playable:false},
 {id:'event.vol01.off-camera',name:'鏡頭之外',type:'品牌合作及時尚拍攝特輯',cat:'EVENT',
  storyTime:'出道後商業合作期',unlock:'知名度與品牌邀約階段',
  chars:'四人＋玩家＋唐小葵',chapters:'兩章共同＋四篇個人拍攝（陸燼NOISE／白予澈SILENT ART／夏曜安PLAYFUL LIGHT／沈律衡MIDNIGHT FORM）',
  choices:'合作適性與拍攝方向，不以價格收益為唯一標準',cards:'候選四張高規格時尚SSR，最終稀有度依卡池平衡',
  music:'沿用既有作品',art:'時尚拍攝場景 ART PENDING，品牌優先虛構名稱',
  minigame:'沿用經紀工作台與收藏',archive:'雜誌封面、品牌海報、拍攝花絮、成員訪談',
  rewards:'紀事與候選卡（核心劇情不要求抽中SSR）',visibility:'公開合作資訊，私人討論分開',
  romance:'共同世界線',review:'活動回顧重讀',status:'PLANNED',worldline:'common',priority:'P2',playable:false},
 {id:'event.vol01.day-off',name:'今天不營業',type:'輕量生活特輯',cat:'EVENT',
  storyTime:'團體休假日',unlock:'宿舍生活階段（測試服先開放閱讀）',
  chars:'四人＋玩家',chapters:'五章：終於放假／早餐時間／各自的午後／晚餐集合／明天再說',
  choices:'早餐方式、陪伴對象或獨自休息、工作訊息處理',cards:'候選：陸燼《再睡五分鐘》、白予澈《午後的書頁》、夏曜安《今日甜點》、沈律衡《一杯咖啡的時間》',
  music:'沿用既有日常音樂',art:'沿用宿舍場景',
  minigame:'輕量互動與既有小遊戲，不新增排行榜',archive:'早餐照片、電影票、居家合照、休假日記',
  rewards:'紀事收藏（數值待經濟確認）',visibility:'私人休假，不公開',
  romance:'共同世界線，陪伴選擇不強制戀愛',review:'活動回顧重讀',status:'LIVE_TEST',worldline:'common',priority:'P1',playable:true},
 {id:'event.vol01.sports',name:'星蝕運動會',type:'公司全藝人大型特別活動',cat:'EVENT',
  storyTime:'年度公司活動',unlock:'四團登場進度',
  chars:'ASTRA:INK／Aquila／Pegasus／Delphinus',chapters:'七章：公司公告至今天的冠軍',
  choices:'隊伍與混合組合、活動協調',cards:'候選運動服隊服跨團合照',
  music:'候選《ONE TEAM》全藝人合作曲未製作',art:'運動場館 ART PENDING',
  minigame:'優先既有節奏跑酷反應配對，新增依技術成本評估',archive:'名牌、獎牌、比賽照片、全公司合照',
  rewards:'紀事與候選紀念（名次可依表現不同）',visibility:'公開活動',
  romance:'不強制戀愛或競爭關係',review:'活動回顧重讀',status:'RESERVE',worldline:'common',priority:'P2',playable:false},
 {id:'event.vol01.masquerade',name:'午夜假面',type:'平行世界特殊番外',cat:'EXTRA',
  storyTime:'平行世界午夜舞會',unlock:'番外解鎖條件',
  chars:'四人（平行身分）＋玩家',chapters:'共同序章＋四條個人路線（赤焰／銀月／晨星／夜幕假面）＋共同結語',
  choices:'最後一支舞對象或獨自欣賞，不強制戀愛結局',cards:'候選四張假面舞會SSR',
  music:'候選《Masquerade at Midnight》未製作',art:'假面舞會場景 ART PENDING',
  minigame:'舞會節奏與線索探索（沿用既有形式）',archive:'平行世界紀事獨立保存',
  rewards:'紀事與候選卡（數值待確認）',visibility:'平行世界資訊與現代隔離',
  romance:'平行路線獨立，不寫入現代記憶',review:'番外收藏回顧',status:'RESERVE',worldline:'parallel',priority:'P2',playable:false},
 {id:'event.vol01.unsent',name:'未寄出的信',type:'個人情感特輯',cat:'EVENT',
  storyTime:'依關係階段',unlock:'個人故事進度（測試服先開放閱讀，友情／戀愛版切換）',
  chars:'四人各自私人視角',chapters:'四篇：陸燼《寫了又刪》、白予澈《留在樂譜背面》、夏曜安《想讓妳知道》、沈律衡《沒有列入計畫的事》',
  choices:'閱讀視角與版本；信是否送出依故事與關係階段',cards:'候選四張書信主題卡',
  music:'候選《Words Unsent》可四種配器版本，未製作',art:'私人生活場景沿用既有',
  minigame:'無',archive:'信件、樂譜、照片、手寫筆記',
  rewards:'紀事收藏（數值待經濟確認）',visibility:'私人視角：操作者可讀，遊戲內玩家不自動知道未收到的信',
  romance:'友情／戀愛版依世界線隔離，不強制提前告白',review:'活動回顧重讀',status:'LIVE_TEST',worldline:'common',priority:'P1',playable:true},
 {id:'event.vol01.anniversary',name:'與星同行',type:'年度週年特別活動',cat:'EVENT',
  storyTime:'每年8月12日，依星曆年度更新',unlock:'出道週年與對應年度主線',
  chars:'四人＋玩家＋ORBIT',chapters:'六章：一年前的今天至下一段軌跡',
  choices:'週年企劃方向、職涯願望',cards:'每年一組週年紀念造型候選',
  music:'優先既有《Orbit Line》，後續紀念曲候選',art:'沿用既有照片紀事，年度新圖 ART PENDING',
  minigame:'沿用既有活動任務',archive:'週年照片、粉絲信、感謝信、紀念票券、年度回顧影片',
  rewards:'紀事與候選紀念（數值待確認）',visibility:'公開活動與五人私人時間分開',
  romance:'共同世界線，私人附加獨立',review:'年度回顧；第三週年與正式終章統一不矛盾',status:'PLANNED',worldline:'common',priority:'P1',playable:false}
];
var FIELDS=['id','name','type','cat','storyTime','unlock','chars','chapters','choices','cards',
 'music','art','minigame','archive','rewards','visibility','romance','review','status','worldline','priority'];
function validate(){
  var ids={},errs=[];
  if(EVENTS.length!==10)errs.push('count '+EVENTS.length);
  EVENTS.forEach(function(e){
    if(ids[e.id])errs.push('dup '+e.id); ids[e.id]=1;
    FIELDS.forEach(function(f){if(!e[f])errs.push(e.id+' missing '+f);});
    if(['EVENT','EXTRA'].indexOf(e.cat)<0)errs.push(e.id+' cat');
    if(['common','parallel'].indexOf(e.worldline)<0)errs.push(e.id+' worldline');
    if(e.playable&&e.status!=='LIVE_TEST')errs.push(e.id+' playable status');
    if(!e.playable&&e.status==='LIVE_TEST')errs.push(e.id+' reserve marked live');
  });
  var par=EVENTS.filter(function(e){return e.worldline==='parallel';});
  if(par.length!==1||par[0].id!=='event.vol01.masquerade')errs.push('parallel isolation');
  return errs;
}
/* 可玩劇情：依企劃候選對話擴寫測試內容，正式台詞仍待製作人審查。
   節點 [說話者,文字]，空字串為敘述；{c:[[選項,[[說話者,回應],...]],...]} 為分支。 */
var STORIES = {
'event.vol01.day-off':[
 {title:'CH01 終於放假',nodes:[
  ['','早上九點，宿舍客廳難得沒有行程表，也沒有人催著出門。'],
  ['夏曜安','所以我們今天真的什麼都不用做？'],
  ['玩家','對。今天不營業，誰都不用趕通告。'],
  ['陸燼','那你可以不要從早上開始吵嗎？'],
  ['夏曜安','我這是開心！開心也要小聲嗎？'],
  ['沈律衡','可以開心。音量，稍微控制。'],
  ['白予澈','難得的休假，先決定早餐吧。餓著肚子，什麼計畫都談不了。'],
  {c:[['一起下廚',[['玩家','那就一起做，冰箱裡有什麼用什麼。'],['夏曜安','我負責煎蛋！這次保證不糊！'],['沈律衡','我看著火。']]],
      ['點外送',[['玩家','今天誰都不下廚，點外送。'],['陸燼','明智。'],['夏曜安','我要加一份布丁！']]],
      ['出去吃',[['玩家','換衣服，出去吃早餐，順便曬太陽。'],['白予澈','好。我去拿外套。'],['夏曜安','等我五分鐘！']]]]},
  ['','沒有人看時間，這頓早餐吃得比平常慢很多。']]},
 {title:'CH02 早餐時間',nodes:[
  ['','餐桌上擺得滿滿的，話題從昨天的舞台，慢慢聊到完全不重要的事。'],
  ['夏曜安','你們小時候放假都做什麼？'],
  ['陸燼','聽歌。或者被她拖去買吃的。'],
  ['玩家','明明是你自己說餓。'],
  ['白予澈','看來兩位的記憶，需要對照一下。'],
  ['沈律衡','不用對照。都差不多。'],
  ['','大家笑成一團，連平常話最少的沈律衡也沒有急著離開餐桌。'],
  {c:[['再添一杯飲料',[['玩家','誰還要？我一起倒。'],['夏曜安','我！謝謝經紀人！']]],
      ['拍張早餐照片',[['玩家','等一下，拍一張，今天的紀念。'],['陸燼','拍食物就好，別拍我剛睡醒的臉。'],['夏曜安','那我入鏡！']]]]},
  ['','照片裡只有半桌早餐和四隻伸過來的手，反而很像他們。']]},
 {title:'CH03 各自的午後',nodes:[
  ['','下午沒有集合時間，每個人各自找了喜歡的角落。'],
  ['','陸燼戴著耳機打遊戲，白予澈在窗邊看書，夏曜安抱著相機在陽台拍照，沈律衡泡了咖啡，慢慢整理自己的東西。'],
  {c:[['陪陸燼打一局',[['陸燼','來得正好，這關缺一個人。'],['玩家','輸了不要怪我。'],['陸燼','贏了算妳的，輸了算我的。']]],
      ['陪白予澈看書',[['白予澈','坐吧。這本講舞台設計，妳應該會有興趣。'],['玩家','你看書還想著工作。'],['白予澈','這不算工作，算喜歡。']]],
      ['陪夏曜安拍照',[['夏曜安','妳看，這個角度的光超好！'],['玩家','你拍景還是拍人？'],['夏曜安','都拍！今天的光不能浪費。']]],
      ['陪沈律衡喝咖啡',[['沈律衡','咖啡。糖自己加。'],['玩家','謝謝。你今天真的什麼都不安排？'],['沈律衡','嗯。這樣很好。']]],
      ['獨自休息',[['','玩家回房間躺了一會兒，什麼都不想。'],['','沒有人來敲門催她，這也是休假的一部分。']]]]},
  ['','午後就這樣安安靜靜地過去，沒有誰被落下，也沒有誰必須陪誰。']]},
 {title:'CH04 晚餐集合',nodes:[
  ['','傍晚，五個人又自然地聚回客廳，像被晚餐的香味叫回來一樣。'],
  ['夏曜安','我今天拍了超多照片！'],
  ['陸燼','我睡了兩個小時。'],
  ['白予澈','我把那本書看完了。'],
  ['沈律衡','我整理好了下週的東西。提前一點，不算加班。'],
  ['玩家','很好，每個人都完成了偉大的目標：什麼都不做。'],
  ['夏曜安','晚餐吃什麼？我提議火鍋！'],
  {c:[['火鍋',[['玩家','火鍋。夏曜安負責洗菜。'],['夏曜安','沒問題！']]],
      ['簡單煮麵',[['玩家','煮麵就好，輕鬆一點。'],['陸燼','我來煮，妳坐著。']]],
      ['外送披薩',[['玩家','披薩加電影，標準休假。'],['沈律衡','我訂。口味投票。']]]]},
  ['','晚餐不豐盛，但沒有人趕時間，這就夠了。']]},
 {title:'CH05 明天再說',nodes:[
  ['','電影播到一半，玩家的工作群組跳出一則一般訊息。'],
  ['玩家','我只是看一下。'],
  ['白予澈','今天不是休假嗎？'],
  ['陸燼','妳每次都說看一下。'],
  ['沈律衡','如果不是緊急事項，可以明天再處理。'],
  ['夏曜安','對啊！電影都要開始了！'],
  {c:[['放下手機',[['玩家','好，明天再說。'],['夏曜安','這才對嘛！爆米花給妳！']]],
      ['快速回覆後放下',[['玩家','回完了，真的放下了。'],['陸燼','手機交出來，我保管到電影結束。'],['玩家','……好啦。']]]]},
  ['','電影的聲音蓋過了通知聲。明天的工作，明天再說。'],
  ['','今天不營業，圓滿結束。']]}
],
'event.vol01.off-orbit-dorm':[
 {title:'EP01 冰箱所有權爭議',nodes:[
  ['夏曜安','我昨天明明還有兩個布丁！'],
  ['陸燼','你確定你昨天沒有吃掉？'],
  ['夏曜安','我有拍照！'],
  ['沈律衡','拍照只能證明它昨天存在。'],
  ['白予澈','或許我們可以先確認冰箱裡的東西。'],
  ['','四個人圍著冰箱，像在開一場很嚴肅的會議。'],
  {c:[['協助調查',[['玩家','好，逐層檢查，誰的東西誰認領。'],['夏曜安','經紀人英明！']]],
      ['重新買一份',[['玩家','先別吵，我去買新的，一人一個。'],['陸燼','那犯人就逍遙法外了。']]],
      ['制定冰箱規則',[['玩家','從今天起，食物貼名字，沒貼的算公共財產。'],['沈律衡','合理。我去拿標籤。']]]]},
  ['','最後布丁在最裡層被找到了，是夏曜安自己推太進去。'],
  ['夏曜安','……那標籤制度還是要實施！'],
  ['','宿舍食品標籤制度，就這樣誕生了。']]},
 {title:'EP02 凌晨兩點的音樂',nodes:[
  ['','凌晨，陸燼還在改歌，白予澈也還在處理編曲，夏曜安被聲音吵醒，揉著眼睛走出來。'],
  ['沈律衡','現在是凌晨兩點十三分。'],
  ['陸燼','所以？'],
  ['沈律衡','所以你可以戴耳機。'],
  ['白予澈','我的部分也該收尾了，明天再繼續。'],
  {c:[['定夜間音量規範',[['玩家','十二點後戴耳機，樂器不外放，就這麼定。'],['陸燼','行。'],['夏曜安','終於可以睡了……']]],
      ['讓他們完成這段',[['玩家','把這一段做完就睡，我陪你們十分鐘。'],['白予澈','十分鐘，說好的。']]]]},
  ['','十分鐘後，客廳的燈一盞一盞熄了。']]},
 {title:'EP03 誰負責洗碗',nodes:[
  ['','團體聚餐後，廚房留下一大疊餐具，四個人你看我、我看你。'],
  ['夏曜安','我剛才負責吃，現在……'],
  ['陸燼','你負責吃還說得這麼理直氣壯。'],
  ['白予澈','分工吧，洗、擦、收，三個人就夠了。'],
  ['沈律衡','輪值表我排好了。'],
  {c:[['抽籤',[['玩家','抽籤決定，公平。'],['夏曜安','我抽到擦碗！運氣不錯！']]],
      ['輪值',[['玩家','照輪值表來，誰都不用一直洗。'],['沈律衡','今天是我和陸燼。']]],
      ['一起清理',[['玩家','一起動手，十分鐘結束。'],['陸燼','妳指揮，我洗。']]]]},
  ['','廚房很快恢復乾淨，沒有人永久變成洗碗的那個人。']]},
 {title:'EP04 禁止進入的房間',nodes:[
  ['白予澈','進我房間之前，請先敲門。我的東西也請不要隨意移動。'],
  ['陸燼','我的設備也一樣，碰之前先問。'],
  ['沈律衡','公共區域保持整潔，用完歸位。'],
  ['夏曜安','那我偶爾去你們房間聊天，可以吧？'],
  ['陸燼','敲門就可以。'],
  {c:[['寫下拜訪規則',[['玩家','敲門、等回應、不亂動東西，寫進公約。'],['白予澈','很好。']]],
      ['留一個公共聊天角落',[['玩家','客廳留個角落，想聊天的人自己過來。'],['夏曜安','那我常駐！']]]]},
  ['','界線說清楚之後，反而更自在了。']]},
 {title:'EP05 宿舍遊戲之夜',nodes:[
  ['','遊戲之夜，陸燼和夏曜安競爭激烈，白予澈意外擅長策略遊戲，沈律衡研究完規則才出手。'],
  ['夏曜安','再一局！這次我一定贏！'],
  ['陸燼','你上局也是這樣說的。'],
  ['白予澈','你們兩個，先看一下排行榜。'],
  ['沈律衡','規則第三條，你們都沒用。'],
  {c:[['參賽',[['玩家','我也加入，輸的人洗水果。'],['夏曜安','來啊！']]],
      ['當裁判',[['玩家','我當裁判，誰耍賴我都看得到。'],['陸燼','嘖，被盯上了。']]]]},
  ['','最後的冠軍出乎所有人意料，合照裡每個人都在笑。']]},
 {title:'EP06 今日主廚',nodes:[
  ['','今日主廚隨機分組，抽籤結果讓廚房熱鬧起來。'],
  ['夏曜安','我和沈律衡一組！他負責精準，我負責氣氛！'],
  ['沈律衡','氣氛不能當調味料。'],
  ['陸燼','我和白予澈？那菜單先講好，別中途改。'],
  ['白予澈','同意。先決定，再動手。'],
  {c:[['試吃',[['玩家','我負責試吃，公平公正。'],['夏曜安','那妳要給高分喔！']]],
      ['協助備料',[['玩家','我幫忙備料，你們專心煮。'],['沈律衡','謝謝。刀工不錯。']]],
      ['記錄過程',[['玩家','我拍照記錄，今天的團綜素材有了。'],['陸燼','拍好看一點。']]]]},
  ['','料理不算完美，但全部吃完了，這就是最好的評價。']]},
 {title:'EP07 一日交換興趣',nodes:[
  ['','今天交換興趣：陸燼看藝術展覽資料，白予澈玩街機，夏曜安聽爵士，沈律衡學拍照。'],
  ['陸燼','這幅畫……其實有點意思。'],
  ['白予澈','街機的節奏，比我想像中講究。'],
  ['夏曜安','爵士好慢，可是越聽越舒服欸。'],
  ['沈律衡','構圖比想像中難。再拍一張。'],
  {c:[['分享心得',[['玩家','每個人講一句今天的心得。'],['夏曜安','別人的興趣，試過才知道好玩！']]],
      ['約下次交換',[['玩家','下次換另一組組合。'],['白予澈','我先預約攝影。']]]]},
  ['','交換興趣的一天，讓每個人都露出了平常少見的一面。']]},
 {title:'EP08 宿舍公約',nodes:[
  ['夏曜安','禁止偷吃別人的甜點！'],
  ['沈律衡','禁止深夜製造噪音。'],
  ['白予澈','進入私人房間之前請先敲門。'],
  ['陸燼','禁止把我的東西亂移位置。'],
  ['玩家','還有嗎？'],
  ['','四個人一起看向玩家。'],
  ['夏曜安','經紀人禁止加班太晚！'],
  ['玩家','……這不是宿舍規則吧？'],
  ['陸燼','寫上去。'],
  {c:[['簽名同意',[['玩家','好，我簽。但你們也要遵守。'],['沈律衡','成交。']]],
      ['加一條聚餐日',[['玩家','那我加一條：每個月至少一起吃一次飯。'],['白予澈','通過。']]]]},
  ['','五個人共同制定的宿舍公約，貼在了冰箱門上。']]}
],
'event.vol01.unsent':[
 {title:'陸燼篇｜寫了又刪',nodes:[
  ['','深夜，陸燼對著手機打了又刪，刪了又打。'],
  ['陸燼','「謝謝妳一直……」太正式了。'],
  ['陸燼','「喂，今天辛苦了。」……這還用寫？'],
  ['','他把手機放下，拿起吉他，彈了一段還沒寫完的旋律。'],
  {c:[['友情版結尾',[['','最後他只傳了一句：明天見，別遲到。'],['','有些話不用寫成信，每天都在說。']]],
      ['戀愛版結尾',[['','最後他傳了那段旋律的錄音，附上一句：寫給妳的，還沒寫完。'],['','沒寄出的信，變成了歌。']]]]},
  ['','（私人視角：遊戲內的玩家不會自動知道這封沒寄出的信。）']]},
 {title:'白予澈篇｜留在樂譜背面',nodes:[
  ['','白予澈在樂譜背面寫了幾行字，又停下筆。'],
  ['白予澈','有些感受，寫下來就好，不必急著交出去。'],
  ['','他把樂譜收進抽屜，位置擺得整整齊齊。'],
  {c:[['友情版結尾',[['','背面寫的是對團隊的感謝，和一句難得的坦白：有妳在，事情總能回到正軌。']]],
      ['戀愛版結尾',[['','背面寫的是想邀請她去聽一場音樂會的草稿，改了三次日期。']]]]},
  ['','（私人視角：這頁樂譜，還沒有被任何人看見。）']]},
 {title:'夏曜安篇｜想讓妳知道',nodes:[
  ['','夏曜安整理手機裡的照片，從練習生時期一路翻到現在。'],
  ['夏曜安','這張是第一次被誇跳得好……這張是出道那天。'],
  ['夏曜安','她每次都看得到我有沒有進步欸。'],
  {c:[['友情版結尾',[['','他挑了一張合照傳過去：謝謝妳一直看著我努力！']]],
      ['戀愛版結尾',[['','他錄了一段短影片，練習了三次才說出口：以後，也想讓妳一直看著我。']]]]},
  ['','（私人視角：照片背後的故事，只有他自己知道。）']]},
 {title:'沈律衡篇｜沒有列入計畫的事',nodes:[
  ['','沈律衡整理工作計畫，條列清楚，唯獨有一格空著。'],
  ['沈律衡','有些事，沒辦法用時間表安排。'],
  ['','他拿出紙筆，慢慢寫下幾行字，字跡比平常慢。'],
  {c:[['友情版結尾',[['','紙上寫著對夥伴的信任，和一句：謝謝妳尊重我的步調。']]],
      ['戀愛版結尾',[['','紙上寫著未來的計畫裡，留了一個位置，名字還沒寫，意思已經很清楚。']]]]},
  ['','（私人視角：這張紙被收進了抽屜最裡層。）']]}
]
};
/* ---- 狀態：獨立存檔，不碰既有進度/好感/星墨。
   平行世界進度存 parallel 命名空間，永不寫入共同世界線紀事。 ---- */
var KEY='astra-events-v1';
function load(){var d={done:{},parallel:{},archive:[]};
  try{var s=JSON.parse(global.localStorage.getItem(KEY));
    if(s&&typeof s==='object'&&!Array.isArray(s)){
      if(s.done&&typeof s.done==='object'&&!Array.isArray(s.done))d.done=s.done;
      if(s.parallel&&typeof s.parallel==='object'&&!Array.isArray(s.parallel))d.parallel=s.parallel;
      if(Array.isArray(s.archive))d.archive=s.archive;}}catch(e){}
  return d;}
function save(s){try{global.localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
function completeChapter(state,eventId,chapterIdx){
  var ev=EVENTS.filter(function(e){return e.id===eventId;})[0];
  if(!ev||!ev.playable)return state;
  if(!state||typeof state!=='object')state={done:{},parallel:{},archive:[]};
  if(!state.done||typeof state.done!=='object')state.done={};
  if(!state.parallel||typeof state.parallel!=='object')state.parallel={};
  if(!Array.isArray(state.archive))state.archive=[];
  var storyLen=(STORIES[eventId]||[]).length;
  if(!(chapterIdx>=0&&chapterIdx<storyLen))return state;
  var bucket=ev.worldline==='parallel'?state.parallel:state.done;
  bucket[eventId]=bucket[eventId]||{chapters:[],choices:{}};
  if(bucket[eventId].chapters.indexOf(chapterIdx)<0)bucket[eventId].chapters.push(chapterIdx);
  var story=STORIES[eventId];
  if(story&&bucket[eventId].chapters.length>=story.length){
    var rec={eventId:eventId,name:ev.name,archive:ev.archive,worldline:ev.worldline};
    if(!state.archive.some(function(a){return a.eventId===eventId;}))state.archive.push(rec);
  }
  return state;
}
function progressOf(state,eventId){
  var story=STORIES[eventId];if(!story)return null;
  var d=(state.done[eventId]||state.parallel[eventId]||{chapters:[]});
  return {done:d.chapters.length,total:story.length};
}
global.AstraEvents={EVENTS:EVENTS,STORIES:STORIES,validate:validate,
  completeChapter:completeChapter,progressOf:progressOf};
if(typeof module!=='undefined'&&module.exports)module.exports=global.AstraEvents;
if(typeof document==='undefined')return;
/* ---- panel UI ---- */
function esc(s){return String(s).replace(/[&<>\"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var css=document.createElement('style');css.id='astra-events-css';
css.textContent='.aev-wrap{position:fixed;inset:0;z-index:99992;display:none;align-items:flex-start;justify-content:center;background:rgba(10,6,24,.72);padding:44px 10px 10px;box-sizing:border-box}'+
 '.aev-panel{width:min(1100px,100%);max-height:calc(100dvh - 64px);overflow:auto;background:linear-gradient(160deg,#241647,#120b2a);color:#f3efff;border:1px solid rgba(196,167,255,.5);border-radius:18px;padding:16px;box-sizing:border-box}'+
 '.aev-head{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:-16px;background:#1d1240;padding:10px 0;z-index:2}'+
 '.aev-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.aev-tab,.aev-act{min-height:42px;padding:8px 14px;border-radius:999px;border:1px solid rgba(196,167,255,.55);background:rgba(88,62,160,.55);color:#fff;font-weight:700;cursor:pointer}'+
 '.aev-tab.on{background:#7c5cd6}.aev-grid{display:grid;grid-template-columns:1fr;gap:10px}'+
 '@media(min-width:768px){.aev-grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1200px){.aev-grid{grid-template-columns:repeat(3,1fr)}}'+
 '.aev-card{border:1px solid rgba(196,167,255,.35);border-radius:14px;padding:12px;background:rgba(255,255,255,.05);text-align:left;color:#f3efff;width:100%;box-sizing:border-box}'+
 'button.aev-card{cursor:pointer}.aev-muted{color:#cfc4f2;font-size:.9rem;line-height:1.6}'+
 '.aev-line{margin:.55rem 0;line-height:1.75}.aev-who{color:#ffe9a8;font-weight:800;margin-right:.5rem}'+
 '.aev-narr{color:#e6defc}.aev-choice{display:block;width:100%;margin:.45rem 0;text-align:left}';
document.head.appendChild(css);
var wrap=document.createElement('div');wrap.className='aev-wrap';wrap.id='aev-wrap';
wrap.innerHTML='<div class="aev-panel" role="dialog" aria-label="特別活動與番外 VOL.01">'+
 '<div class="aev-head"><h2>特別活動・番外 VOL.01</h2><button class="aev-act" id="aev-close" style="min-width:76px">關閉</button></div>'+
 '<p class="aev-muted">活動結束可回顧重讀；平行世界與現代記憶隔離。</p>'+
 '<div class="aev-tabs" id="aev-tabs"></div><div id="aev-body"></div></div>';
document.body.appendChild(wrap);
wrap.querySelector('#aev-close').onclick=function(){wrap.style.display='none';};
function isProducerFlag(){try{return /[?&]producer=1/.test(location.search)||localStorage.getItem('astra-producer')==='1';}catch(e){return false;}}
var TABS=isProducerFlag()?[['all','十項總覽'],['play','可玩活動'],['reserve','儲備活動'],['review','回顧紀事']]:[['play','可玩活動'],['review','回顧紀事']];
var cur='all',openId=null,openCh=null,nodeIdx=0,extraNodes=[];
function detail(e){
  if(!isProducerFlag())return '<p class="aev-muted">'+esc(e.type)+'<br>開放：'+esc(e.unlock)+'<br>角色：'+esc(e.chars)+'</p>';
  return '<p class="aev-muted">'+e.cat+'｜'+esc(e.type)+'｜'+esc(e.status)+'｜'+e.priority+
   (e.worldline==='parallel'?'｜平行世界（隔離）':'｜共同世界線')+
   '<br>故事時間：'+esc(e.storyTime)+'<br>開放：'+esc(e.unlock)+'<br>角色：'+esc(e.chars)+
   '<br>章節：'+esc(e.chapters)+'<br>選項：'+esc(e.choices)+'<br>卡面：'+esc(e.cards)+
   '<br>音樂：'+esc(e.music)+'<br>美術：'+esc(e.art)+'<br>小遊戲：'+esc(e.minigame)+
   '<br>紀事：'+esc(e.archive)+'<br>獎勵：'+esc(e.rewards)+'<br>公開/私人：'+esc(e.visibility)+
   '<br>戀愛條件：'+esc(e.romance)+'<br>回顧：'+esc(e.review)+'</p>';
}
function render(){
  wrap.querySelector('#aev-tabs').innerHTML=TABS.map(function(t){
    return '<button class="aev-tab'+(cur===t[0]?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>';}).join('');
  wrap.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){cur=b.dataset.tab;openId=null;openCh=null;render();};});
  var b=wrap.querySelector('#aev-body'),state=load();
  if(openId&&openCh!==null)return renderChapter(b,state);
  if(openId){
    var e=EVENTS.filter(function(x){return x.id===openId;})[0];
    var html='<button class="aev-act" id="aev-back">← 返回列表</button><h3>'+esc(e.name)+'</h3>'+detail(e);
    if(e.playable){
      var p=progressOf(state,e.id);
      html+='<p class="aev-muted">進度 '+p.done+'／'+p.total+' 章（讀完可回顧重讀）</p><div class="aev-grid">'+
       STORIES[e.id].map(function(ch,i){
         var doneCh=(state.done[e.id]||{chapters:[]}).chapters;
         var done=doneCh.indexOf(i)>=0;
         var open=isProducerFlag()||done||i===0||doneCh.indexOf(i-1)>=0;
         return '<button class="aev-card" data-ch="'+i+'"'+(open?'':' disabled')+'><b>'+(open?esc(ch.title):'🔒 未解鎖章節')+'</b><p class="aev-muted">'+(done?'已完成・可回顧':open?'未讀':'讀完上一章後解鎖')+'</p></button>';
       }).join('')+'</div>';
    }else{
      html+='<p class="aev-muted">尚未開放，之後公布。</p>';
    }
    b.innerHTML=html;
    b.querySelector('#aev-back').onclick=function(){openId=null;render();};
    b.querySelectorAll('[data-ch]').forEach(function(x){x.onclick=function(){
      openCh=+x.dataset.ch;nodeIdx=0;extraNodes=[];render();};});
    return;
  }
  if(cur==='review'){
    b.innerHTML=state.archive.length?'<div class="aev-grid">'+state.archive.map(function(a){
      return '<div class="aev-card"><b>'+esc(a.name)+'</b><p class="aev-muted">紀事：'+esc(a.archive)+
       '<br>'+(a.worldline==='parallel'?'平行世界獨立保存':'共同世界線')+'・可回可玩活動重讀</p></div>';
    }).join('')+'</div>':'<p class="aev-muted">尚無完成紀事。讀完一項可玩活動後，紀事會收進這裡，之後隨時回顧。</p>';
    return;
  }
  var list=EVENTS.filter(function(e){
    if(!isProducerFlag())return e.playable;
    return cur==='all'||(cur==='play'?e.playable:!e.playable);});
  b.innerHTML='<div class="aev-grid">'+list.map(function(e){
    var p=e.playable?progressOf(state,e.id):null;
    return '<button class="aev-card" data-ev="'+e.id+'"><b>'+esc(e.name)+'</b>'+
     '<p class="aev-muted">'+esc(e.type)+'｜'+(e.playable?'可玩 '+p.done+'／'+p.total:'儲備 '+e.status)+'</p></button>';
  }).join('')+'</div>';
  b.querySelectorAll('[data-ev]').forEach(function(x){x.onclick=function(){openId=x.dataset.ev;render();};});
}
function nodeHtml(n){
  if(!n[0])return '<p class="aev-line aev-narr">'+esc(n[1])+'</p>';
  return '<p class="aev-line"><span class="aev-who">'+esc(n[0])+'</span>'+esc(n[1])+'</p>';
}
function renderChapter(b,state){
  var e=EVENTS.filter(function(x){return x.id===openId;})[0];
  var ch=STORIES[openId][openCh];
  var shown=ch.nodes.slice(0,nodeIdx).filter(function(n){return Array.isArray(n);});
  var html='<button class="aev-act" id="aev-back2">← 返回章節列表</button><h3>'+esc(e.name)+'｜'+esc(ch.title)+'</h3>'+
   shown.map(nodeHtml).join('')+extraNodes.map(nodeHtml).join('');
  var next=ch.nodes[nodeIdx];
  if(next&&!Array.isArray(next)){
    html+=next.c.map(function(o,i){
      return '<button class="aev-act aev-choice" data-opt="'+i+'">'+esc(o[0])+'</button>';}).join('');
  }else if(next){
    html+='<button class="aev-act" id="aev-next">下一段（'+(nodeIdx+1)+'／'+ch.nodes.length+'）</button>';
  }else{
    html+='<p class="aev-muted">本章完成，紀事已記錄，可隨時回顧重讀。</p>'+
     '<button class="aev-act" id="aev-done">完成並返回</button>';
  }
  b.innerHTML=html;
  b.querySelector('#aev-back2').onclick=function(){openCh=null;render();};
  var nb=b.querySelector('#aev-next');
  if(nb)nb.onclick=function(){nodeIdx++;render();};
  b.querySelectorAll('[data-opt]').forEach(function(x){x.onclick=function(){
    var opt=next.c[+x.dataset.opt];
    var st=load();st.done[openId]=st.done[openId]||{chapters:[],choices:{}};
    st.done[openId].choices[openCh]=opt[0];save(st);
    extraNodes=extraNodes.concat(opt[1]);nodeIdx++;render();};});
  var db=b.querySelector('#aev-done');
  if(db)db.onclick=function(){var st=completeChapter(load(),openId,openCh);save(st);openCh=null;render();};
}
function openPanel(){wrap.style.display='flex';render();}
global.AstraEvents={open:openPanel,EVENTS:EVENTS,STORIES:STORIES,validate:validate,
  completeChapter:completeChapter,progressOf:progressOf};
})(typeof window!=='undefined'?window:globalThis);
