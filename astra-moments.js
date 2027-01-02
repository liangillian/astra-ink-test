/* ASTRA:INK 私人動態（朋友圈式藝人私人社交，2026-12-28，候選 ae；
   Yoroll His Social Feed 深化為 ae 之後下一候選，index 快取版號待打包者更新）
   擴充既有跨團社交（index openSocial / hub「跨團社交」）與既有存檔
   astra-member-games-v1 的 social 欄位：只新增 social.moments 子欄位，
   不改舊 likes/comments/playerPosts/dmTriggered，不碰主存檔與正式服。
   可見範圍：public=營業公開（粉絲也看得到，語氣較正式）、
   friends=公司好友可見、close=親近的人可見（依主線進度／好感解鎖）。
   圖片只用已核准分類素材並標明類別：daily=生活照、cg=劇情CG、
   card=卡面、promo=宣傳圖、scene=場景圖；卡面/宣傳/場景不冒充生活照。
   缺生活照的人以純文字為主，需求清單見 IMAGE_NEEDS（不顯示給玩家）。 */
(function (global) {
'use strict';
var STORE_KEY = 'astra-member-games-v1';
var MAIN_SAVE_KEY = 'astra-ink-share-save-v1';

/* id 沿用既有 NAME_OF / avatarFor 值域（viren/silas/nova/noir、
   aquila1-10、pegasus1-4、delphinus1-5），不另建一套 id。 */
var PEOPLE = {
  viren:{name:'陸燼',group:'ASTRA:INK',role:'主唱',sign:'歌先寫完，話慢慢說。',
    voice:['嗯，看到了。','這句我收下了。','下次當面說，比較準。']},
  silas:{name:'白予澈',group:'ASTRA:INK',role:'隊長・製作人',sign:'把聲音收拾乾淨，再談情緒。',
    voice:['謝謝，我記下了。','這一點，我同意。','慢慢來，不用急著回。']},
  nova:{name:'夏曜安',group:'ASTRA:INK',role:'主舞・門面',sign:'今天也要好好吃飯！',
    voice:['你來留言了！開心！','嘿嘿，被你發現了。','下次一起去吃好吃的！']},
  noir:{name:'沈律衡',group:'ASTRA:INK',role:'主 Rapper',sign:'……安靜一點，比較聽得清楚。',
    voice:['……嗯。看到了。','謝謝。','下次，慢慢說。']},
  aquila1:{name:'江春佐',group:'Aquila',role:'隊長・主唱',sign:'大家都在，就不算辛苦。',
    voice:['謝謝你來看。','大家都好，放心。','下次舞台見。']},
  aquila2:{name:'韓翔真',group:'Aquila',role:'副主唱',sign:'嫌麻煩歸嫌麻煩，事還是要做。',
    voice:['……知道了。','少說兩句，多練兩遍。','謝了。']},
  aquila3:{name:'顧蓮司',group:'Aquila',role:'低音主唱・MC',sign:'先喝水，再說話。',
    voice:['謝謝關心，你也早點休息。','身體要顧好。','有需要再跟我說。']},
  aquila4:{name:'程燦',group:'Aquila',role:'舞蹈・副 Rap',sign:'笑聲是免費的，多來一點。',
    voice:['哈哈，被你抓到了！','下次一起鬧！','你懂我！']},
  aquila5:{name:'唐晴翔',group:'Aquila',role:'舞蹈隊長',sign:'隊形不會自己整齊。',
    voice:['謝謝。','照片我整理好再傳。','下次拍之前，先站穩。']},
  aquila6:{name:'姜綾人',group:'Aquila',role:'Rap',sign:'猜猜看，我下一步要做什麼？',
    voice:['哦？你猜到了？','嘿嘿，先不告訴你。','下次換你出題。']},
  aquila7:{name:'羅予澈',group:'Aquila',role:'副唱・和聲',sign:'看起來隨便，其實都記得。',
    voice:['嗯，我有看到。','你觀察得挺細。','下次再聊。']},
  aquila8:{name:'葉辰星',group:'Aquila',role:'顏值擔當',sign:'星星不會遲到，人會。',
    voice:['啊，你也看到了。','今晚雲很少。','下次一起看。']},
  aquila9:{name:'許承陽',group:'Aquila',role:'主舞・副唱',sign:'流汗的日子，睡得特別好。',
    voice:['謝啦！','下次一起運動！','今天也要加油！']},
  aquila10:{name:'高理久',group:'Aquila',role:'低音 Rap',sign:'話少一點，事做完一點。',
    voice:['嗯。','謝謝。','知道了。']},
  pegasus1:{name:'皇甫憐央',group:'Pegasus',role:'主唱',sign:'把禮貌留給舞台，把真心留給朋友。',
    voice:['謝謝你的留言。','能被你看見，很榮幸。','下次見面再聊。']},
  pegasus2:{name:'沈禮司',group:'Pegasus',role:'副主唱',sign:'距離，是一種禮節。',
    voice:['看到了，謝謝。','嗯。','下次再說。']},
  pegasus3:{name:'賀清聆',group:'Pegasus',role:'副唱・作曲監修',sign:'先理解，再下判斷。',
    voice:['謝謝，這個角度我沒想過。','我再想想你說的。','聲音乾淨，心情也會。']},
  pegasus4:{name:'桐天朗',group:'Pegasus',role:'主舞・氣氛擔當',sign:'舞台上見！',
    voice:['嗯。','……看到了。','舞台上再說。']},
  delphinus1:{name:'江澪',group:'Delphinus',role:'主唱',sign:'呼吸穩一點，聲音才傳得遠。',
    voice:['謝謝你的留言，心情很安靜。','嗯，我也這樣覺得。','下次一起聽歌。']},
  delphinus2:{name:'林夏生',group:'Delphinus',role:'副唱',sign:'大聲一點，再放開一點！',
    voice:['哈哈謝啦！','下次一起唱！','你也要開開心心的！']},
  delphinus3:{name:'白小栞',group:'Delphinus',role:'主舞・氣氛擔當',sign:'今天的點心，留一口給明天。',
    voice:['耶，你來了！','下次分你一口！','要記得我喔！']},
  delphinus4:{name:'沈蘭',group:'Delphinus',role:'副唱',sign:'請保持距離。',
    voice:['你來了！我剛追完最新一集，必須跟你講，坐下坐下——','等等等等，我還有三個設定沒講完，你聽我說！','不准說出去喔，我還沒講完——']},
  delphinus5:{name:'蘇美琴',group:'Delphinus',role:'Rap・表情擔當',sign:'規則是拿來打破的，友情不是。',
    voice:['嘿嘿，被你發現了。','下次換我出招。','你站哪一邊？']}
};
var MAIN4 = ['viren','silas','nova','noir'];
/* 四人生日沿用 astra-ops BIRTHDAYS（唯一來源，此處只作本機顯示對照；
   其他團生日未定案，不自行發明日期）。 */
var BIRTHDAYS = {viren:'11-18',silas:'01-17',nova:'07-18',noir:'09-27'};

function P(id,author,vis,day,time,text,imgs,likes,comments,opts){
  opts=opts||{};
  return {id:id,author:author,vis:vis,day:day,time:time,text:text,
    imgs:imgs||[],likes:likes||[],comments:comments||[],
    loc:opts.loc||'',gate:opts.gate||null,reply:opts.reply||'',pin:!!opts.pin,
    tag:opts.tag||'',wide:!!opts.wide};
}
var D='daily',CG='cg',CD='card',PR='promo',SC='scene';
function im(src,cat){return {src:src,cat:cat};}

var POSTS = [
/* ---------- ASTRA:INK 四人 ---------- */
P('mom-viren-1','viren','friends',0,'23:47',
  '錄音室的沙發被貓佔了。我寫譜，他睡覺，分工很明確。副歌還差兩句，明天再說——今晚先讓他睡。',
  [im('assets/daily/lujin-daily-sofa-cat.jpg',D)],
  ['nova','silas','pegasus3'],
  [['nova','他睡得比你香！你也該睡了！'],
   ['viren','你先睡，我把這段錄完。','nova'],
   ['silas','明天十點彩排，別遲到。'],
   ['pegasus3','貓的呼嚕聲，節拍意外地穩。']],
  {loc:'錄音室',reply:'嗯，他還在睡。我小聲一點回你。'}),
P('mom-viren-2','viren','close',2,'01:12',
  '半夜醒來把舊樂團的歌翻出來聽了一遍。以前總覺得要證明什麼，現在只想把下一首寫好。跳舞排隊形這件事，我到現在還在學，別笑。',
  [im('assets/selfie/lujin/card-selfie-still-awake-at-night.jpg',D)],['noir','aquila2'],
  [['noir','……隊形，你站得比以前穩。'],
   ['viren','你這句話，我當誇獎收。','noir'],
   ['aquila2','學跳舞的搖滾主唱，稀有。']],
  {gate:{affinity:60,chapter:7},reply:'……這條你看到了就好，別拿去開會講。'}),
P('mom-viren-3','viren','public',4,'20:05',
  '新歌的吉他錄完了。謝謝等我們的人，舞台上見。#ASTRAINK',
  [im('assets/promo/astra-lujin.jpg',PR),im('assets/daily/lujin-daily-studio-score.jpg',D)],
  ['silas','nova','noir','aquila1','delphinus2'],
  [['nova','超好聽！我先聽為敬！'],
   ['silas','混音我再收一點低頻。']],
  {tag:'營業',reply:'謝謝。舞台上見。'}),
P('mom-viren-4','viren','friends',6,'15:30',
  '窗邊這本書看了一個月還沒看完。不是不好看，是每次看到一半就想去彈琴。書和琴，總有一個要等。',
  [im('assets/daily/lujin-daily-window-book.jpg',D)],
  ['silas','aquila1'],
  [['aquila1','我那本推理小說也還沒還你。'],
   ['viren','慢慢看，結局值得等。','aquila1']],
  {loc:'宿舍',reply:'你看書快嗎？我這本借你，你應該三天就還我了。'}),

P('mom-silas-1','silas','friends',0,'09:20',
  '晨間的書房光線最好。把昨天的編曲筆記整理完，茶也剛好涼到能喝的溫度。今天的練習，從慢開始。',
  [im('assets/daily/baiyuche-daily-library.jpg',D),im('assets/scene/scene-005h-bai-private-tea-room.jpg',SC)],
  ['viren','pegasus3','delphinus4'],
  [['pegasus3','筆記借我看一眼，弦樂那段。'],
   ['silas','晚上傳你。先把你的和聲寫完。','pegasus3'],
   ['viren','慢開始可以，別慢結束。']],
  {loc:'宿舍書房',reply:'早安。茶還有一杯，你要的話自己倒。'}),
P('mom-silas-2','silas','friends',3,'16:44',
  '下棋輸給了自己擺的殘局。棕毛衣的季節到了，宿舍的暖氣卻還沒開——夏曜安說這樣比較有冬天的感覺。',
  [im('assets/daily/baiyuche-daily-chess.jpg',D),im('assets/daily/baiyuche-daily-tea.jpg',D)],
  ['nova','noir'],
  [['nova','冬天就是要冷一點才像冬天嘛！'],
   ['noir','……暖氣開了。他會自己去調回來。'],
   ['silas','你們兩個，先把外套穿上。']],
  {loc:'宿舍客廳',reply:'棋盤還沒收。你想下，我讓你先手。'}),
P('mom-silas-3','silas','close',5,'22:31',
  '家裡寄來一盒舊樂譜，是我小時候練琴用的，邊角都捲了。翻到最後一頁，有我當年寫的字：不想練了。現在看，覺得那個小孩其實挺誠實的。',
  [im('assets/selfie/baiyuche/card-selfie-mirror-piano-room.jpg',D),im('assets/scene/scene-005e-bai-vinyl-record-store.jpg',SC)],['pegasus3','delphinus1'],
  [['pegasus3','誠實的小孩，後來寫了很好的歌。'],
   ['delphinus1','我小時候也寫過不想練聲。'],
   ['silas','我們都還是練下來了。']],
  {gate:{affinity:60,chapter:7},reply:'這件事，知道的人不多。你看到就好。'}),
P('mom-silas-4','silas','public',7,'19:00',
  '錄音室的一天結束。謝謝每一位把聲音交給我們的人，我們會把每一首歌都收拾乾淨再送到你們面前。#ASTRAINK',
  [im('assets/daily/baiyuche-daily-studio-desk.jpg',D),im('assets/promo/astra-baiyuche.jpg',PR)],
  ['viren','nova','noir','pegasus1'],
  [['pegasus1','收拾乾淨這四個字，很像你。'],
   ['viren','他收拾的是聲音，我收拾的是爛攤子。']],
  {tag:'營業',reply:'謝謝。下一首也在路上了。'}),

P('mom-nova-1','nova','friends',0,'21:15',
  '睡衣派對開打！今天的遊戲我贏了兩局，陸燼欠我一杯草莓牛奶，記在小本本上了！',
  [im('assets/daily/xiayaoan-daily-pajama-game.jpg',D)],
  ['viren','aquila4','delphinus3'],
  [['viren','小本本拿來，我看看還欠多少。'],
   ['nova','不行！那是我的祕密帳本！','viren'],
   ['aquila4','下次帶我，我遊戲超強。'],
   ['delphinus3','我也要玩！我帶點心！']],
  {loc:'宿舍',reply:'你來啦！下次遊戲夜你也要來，我教你！'}),
P('mom-nova-2','nova','friends',1,'14:08',
  '咖啡廳的草莓塔只剩最後一塊，被我買到了！今天的運氣用在這裡，我覺得很值得。',
  [im('assets/daily/xiayaoan-daily-cafe.jpg',D)],
  ['delphinus3','aquila5'],
  [['delphinus3','分我一口！就一口！'],
   ['nova','照片先給你看，實物下次一起來吃！','delphinus3'],
   ['aquila5','光線很好，這張拍得不錯。']],
  {loc:'咖啡廳',reply:'下次一起去，我請你吃草莓塔！'}),
P('mom-nova-3','nova','close',4,'20:52',
  '家裡寄的草莓到了，一整箱！分給宿舍每個人，沈律衡那份我多放了兩顆，他最近睡得少。想家的時候，吃一顆就好一點。',
  [im('assets/selfie/xiayaoan/card-selfie-today-is-good.jpg',D)],['noir','silas','delphinus2'],
  [['noir','……謝謝。很甜。'],
   ['silas','替我謝謝你家人。'],
   ['nova','他們說下次寄更多！大家都有份！']],
  {gate:{affinity:60,chapter:7},reply:'你的那份我留好了，冰在冰箱第二層，記得拿！'}),
P('mom-nova-4','nova','friends',8,'17:26',
  '書店的漫畫區待了一下午，站著看完一整集。店員沒有趕我，還推薦了下一集，人真好。',
  [im('assets/daily/xiayaoan-daily-bookstore.jpg',D)],
  ['aquila8','delphinus3'],
  [['aquila8','我也在那家買星圖。'],
   ['nova','下次一起去！你看星星，我看漫畫！','aquila8']],
  {loc:'書店',reply:'你喜歡看漫畫嗎？我推薦你我今天看的那本！'}),

P('mom-noir-1','noir','friends',1,'23:58',
  '……琥珀睡了。角落的坐墊是他的，別坐。',
  [im('assets/selfie/shenluheng/card-selfie-nap-on-the-way.jpg',D)],['viren','nova'],
  [['nova','我上次差點坐下去，他瞪我！'],
   ['noir','……他只是看你。沒有瞪。','nova'],
   ['viren','你對貓比對人溫柔。'],
   ['noir','貓不吵。','viren']],
  {loc:'宿舍',reply:'……嗯。輕一點，他剛睡。'}),
P('mom-noir-2','noir','close',3,'02:20',
  '把明天的行程排完了。四個人，六個時段，沒有衝突。這種夜晚，腦子反而最清楚。睡了。',
  [im('assets/selfie/shenluheng/card-selfie-studio-writing.jpg',D)],['silas'],
  [['silas','行程表我看過了，很穩。早點休息。'],
   ['noir','……你也是。','silas']],
  {gate:{affinity:60,chapter:7},reply:'……你還沒睡。早點休息，明天還有行程。'}),
P('mom-noir-3','noir','public',6,'18:40',
  '練習結束。謝謝來看我們的人。#ASTRAINK',
  [im('assets/promo/astra-shenluheng.jpg',PR)],
  ['viren','silas','nova','aquila10'],
  [['nova','今天的你超帥！'],
   ['aquila10','嗯，穩。']],
  {tag:'營業',reply:'……謝謝。'}),
P('mom-noir-4','noir','friends',9,'12:15',
  '午餐的湯太鹹。夏曜安說他加了「愛」，我說下次少加一點。',
  [im('assets/daily/group-daily-hotpot.jpg',D)],
  ['nova','viren','silas'],
  [['nova','愛是不能量化的！'],
   ['viren','鹽可以。下次我盯著他。'],
   ['silas','湯我重新調過了，晚上喝剛好。']],
  {loc:'宿舍餐廳',reply:'……晚上的湯，不鹹了。留了一碗給你。'}),

P('mom-group-1','nova','friends',2,'22:40',
  '天台夜晚！四個人一起看夜景，風好大，頭髮全亂了，可是好開心。這種日子要多一點！',
  [im('assets/daily/group-daily-rooftop.jpg',D),im('assets/cg/art-20261221-01-group-daily-game-room.jpg',CG)],
  ['viren','silas','noir','delphinus2','aquila9'],
  [['viren','頭髮亂的是你一個。'],
   ['silas','夜景的照片，我存好了。'],
   ['noir','……風，確實大。']],
  {loc:'宿舍天台',reply:'下次天台夜，你也要來！位置給你留好了！'}),
P('mom-group-2','viren','public',10,'20:30',
  '遊樂園的那天。難得的休假，謝謝大家陪我們瘋。#ASTRAINK',
  [im('assets/daily/group-daily-amusement.jpg',D),im('assets/promo/astra-four-1.jpg',PR),im('assets/promo/astra-stage.jpg',PR)],
  ['nova','silas','noir','aquila4','delphinus3'],
  [['aquila4','雲霄飛車那張，沈律衡的表情是經典。'],
   ['noir','……刪掉。','aquila4'],
   ['nova','不刪！那是寶藏！']],
  {tag:'營業',reply:'休假結束了，回去寫歌。'}),

/* ---------- Aquila 十人（前輩團，各自團隊與生活） ---------- */
P('mom-aq1-1','aquila1','friends',1,'22:18',
  '排練結束，十個人裡有三個在找水壺，兩個在找手機。隊長的工作，一半是唱歌，一半是失物招領。',
  [im('assets/promo/aquila-1.jpg',PR)],
  ['aquila3','aquila4','noir'],
  [['aquila4','手機找到了！在程燦的帽子裡！'],
   ['aquila3','水壺我這裡有多的，先拿去。'],
   ['noir','……失物招領，我懂。']],
  {loc:'練習室',reply:'謝謝來看。我們這邊吵歸吵，大家都好。'}),
P('mom-aq1-2','aquila1','friends',5,'21:03',
  '那本推理小說看完了。結局比我想的安靜，兇手從頭到尾都在旁邊泡茶。沈律衡，你借我的那本，我下週還你，順便換你上次說的那本。',
  [],['noir','aquila7'],
  [['noir','……第三章的伏筆，看到了？'],
   ['aquila1','看到了。泡茶那段，我看了兩次。','noir'],
   ['aquila7','你們兩個的讀書會，什麼時候開放旁聽？']],
  {reply:'你也喜歡推理小說嗎？下次可以交換看。'}),
P('mom-aq1-3','aquila1','close',8,'23:41',
  '有時候半夜會想，十個人要一起走很久，我這個隊長能做的，就是讓每個人都被看見。想完就睡了，明天還要早起叫他們起床。',
  [],['aquila10','aquila3'],
  [['aquila10','你不用一個人扛。'],
   ['aquila3','明天我叫起床，你多睡十分鐘。']],
  {gate:{chapter:6},reply:'這條就當沒看到吧。謝謝你。'}),

P('mom-aq2-1','aquila2','friends',0,'19:37',
  '說好只練一遍，結果練了五遍。嘴上嫌麻煩的是我，先喊再來一次的也是我。算了，舞台不會騙人。',
  [im('assets/promo/aquila-2.jpg',PR)],
  ['aquila1','viren'],
  [['viren','再來一次這句，我也常說。'],
   ['aquila2','你那是寫歌，我這是被隊形追著跑。','viren'],
   ['aquila1','今天辛苦了，回去好好休息。']],
  {loc:'練習室',reply:'……謝了。練完早點回去休息，你也是。'}),
P('mom-aq2-2','aquila2','friends',4,'13:22',
  '食堂的辣湯麵，辣到出汗。姜綾人說這叫挑戰，我說這叫自討苦吃。吃完還是把湯喝完了，別問。',
  [],['aquila6','aquila9'],
  [['aquila6','下次挑戰加倍辣，敢不敢？'],
   ['aquila2','你先把你那碗吃完再說。','aquila6'],
   ['aquila9','我吃完了！還能再來一碗！']],
  {loc:'公司食堂',reply:'能吃辣嗎？不能的話，食堂有不辣的，別硬撐。'}),
P('mom-aq2-3','aquila2','close',9,'00:47',
  '嗓子有點啞，含了喉糖，沒跟大家說。明天錄音前應該就好了。江春佐要是問起，就說我睡了。',
  [],['aquila3'],
  [['aquila3','喉糖我放你置物櫃了。明天錄音我陪你熱嗓。'],
   ['aquila2','……謝了。別跟隊長說。','aquila3']],
  {gate:{chapter:6},reply:'……小聲點。明天就好了。'}),

P('mom-aq3-1','aquila3','friends',1,'08:15',
  '晨間提醒：今天降溫，出門加外套，水壺帶好。已經有人打噴嚏了，我就不點名了。',
  [im('assets/promo/aquila-3.jpg',PR)],
  ['aquila4','aquila9','nova'],
  [['aquila4','不是我！是許承陽！'],
   ['aquila9','是我……我加外套了！'],
   ['nova','我們宿舍也好冷，暖氣還沒開！']],
  {reply:'你也記得加外套。感冒了，行程再滿也要休息。'}),
P('mom-aq3-2','aquila3','friends',6,'20:19',
  '家裡寄來的藥膳包，分給大家一人一份。母親說，照顧別人之前，先把自己照顧好。這句話，我聽了二十幾年，現在才開始照做。',
  [im('assets/scene/dorm-004-kitchen-dining.jpg',SC)],['aquila1','delphinus4'],
  [['aquila1','謝謝阿姨。你的那份，記得自己喝。'],
   ['delphinus4','藥膳趁熱喝！我跟你說，這家藥膳的典故我可以講十分鐘——']],
  {reply:'藥膳還有多的，你需要的話，我留一份給你。'}),
P('mom-aq3-3','aquila3','close',11,'22:56',
  '今天有人問我，累不累。平常我都說還好，今天我說了實話：有一點。說完反而輕鬆了。原來被照顧，也是一種練習。',
  [],['aquila1','aquila10'],
  [['aquila1','以後累了就說，我們都在。'],
   ['aquila10','嗯。']],
  {gate:{chapter:6},reply:'謝謝你看完。你累的時候，也記得說出來。'}),

P('mom-aq4-1','aquila4','friends',0,'16:02',
  '今日份快樂：唐晴翔教新舞步，我學了三遍，第四遍終於沒同手同腳。他說「還行」，這是他的最高評價，我先收下了！',
  [im('assets/promo/aquila-4.jpg',PR)],
  ['aquila5','nova','delphinus3'],
  [['aquila5','還行。明天再練。'],
   ['nova','「還行」真的很難拿到！恭喜！'],
   ['delphinus3','我學舞步也同手同腳，握手！']],
  {loc:'練習室',reply:'哈哈謝謝！下次教你跳，保證不笑你！'}),
P('mom-aq4-2','aquila4','friends',3,'23:19',
  '半夜睡不著，把今天的糗事在腦子裡重播了一遍。越想越好笑，笑出聲還被隔壁敲牆。對不起，明天請你喝飲料。',
  [],['aquila6','aquila9'],
  [['aquila6','敲牆的是我。飲料我要大杯的。'],
   ['aquila4','成交！再加一份雞排！','aquila6']],
  {reply:'你也會半夜想糗事嗎？想開一點，笑一笑就睡了。'}),
P('mom-aq4-3','aquila4','close',7,'21:44',
  '今天不太想搞笑，就安靜吃完了一頓飯。大家沒問我怎麼了，只是把菜往我這邊推了推。這樣就很好了。',
  [],['aquila1','aquila3'],
  [['aquila1','明天想吃什麼，我請。'],
   ['aquila3','湯還熱著，再喝一碗。']],
  {gate:{chapter:6},reply:'謝謝你沒問為什麼。今天這樣就好。'}),

P('mom-aq5-1','aquila5','friends',2,'18:27',
  '練習室的光線很好，隨手拍了一張隊形。夏曜安的轉身這次沒有糊，站位也整齊。照片我整理好再傳給大家。',
  [im('assets/promo/aquila-5.jpg',PR)],
  ['nova','aquila4'],
  [['nova','哇，拍得好好！這張我要存下來！下次換我拍你！'],
   ['aquila5','可以。先把轉身練穩。','nova'],
   ['aquila4','我的表情管理有及格嗎？'],
   ['aquila5','及格邊緣。','aquila4']],
  {loc:'練習室',reply:'照片整理好了，你要的話我傳你一份。'}),
P('mom-aq5-2','aquila5','friends',6,'07:50',
  '晨練結束。隊形跑了八遍，第八遍最整齊。舞蹈這種事，沒有捷徑，只有重複到身體記住為止。',
  [im('assets/scene/comp-006b-dance-practice-day.jpg',SC)],['aquila9','pegasus4'],
  [['aquila9','第八遍我腿都抖了！'],
   ['pegasus4','第八遍才整齊。前面七遍呢。'],
   ['aquila5','在找整齊的感覺。你也一樣。','pegasus4']],
  {loc:'練習室',reply:'早起的人，運氣不會太差。你也早。'}),
P('mom-aq5-3','aquila5','close',10,'23:08',
  '編舞卡在一段過門，怎麼排都不順。坐在地板上想了半小時，忽然就通了。有些事，急不得，坐下來反而快。',
  [],['aquila1'],
  [['aquila1','通了就好。早點回去，明天再排。']],
  {gate:{chapter:6},reply:'……謝謝。卡住的時候，坐下來想想就好。'}),

P('mom-aq6-1','aquila6','friends',1,'15:46',
  '後台的貼紙是誰貼的？蘇美琴，站出來，我保證不生氣。——我先說，我的置物櫃已經鎖好了。',
  [im('assets/promo/aquila-6.jpg',PR)],
  ['delphinus5','delphinus3'],
  [['delphinus5','猜猜看？下次換我貼你的置物櫃，鎖也沒用。'],
   ['aquila6','那我先把貼紙藏起來。開玩笑的，貼吧。','delphinus5'],
   ['delphinus3','你們兩個又開始了！']],
  {loc:'後台',reply:'你是不是也猜到是誰了？先別說，讓她得意一下。'}),
P('mom-aq6-2','aquila6','friends',5,'00:33',
  '深夜碎念：rap 的詞寫到一半，韻腳卡住了。窗外有貓叫，叫得比我有節奏。輸給一隻貓，我認了，明天再戰。',
  [],['viren','aquila2'],
  [['viren','貓的節奏感，確實不錯。'],
   ['aquila2','明天再戰之前，先睡覺。']],
  {reply:'你還沒睡啊。韻腳這種事，睡醒就通了。'}),
P('mom-aq6-3','aquila6','close',9,'21:17',
  '惡作劇被看穿的那一秒，其實最慌。今天就被看穿了，還被反將一軍。行，這局我輸，心服口服。',
  [],['delphinus5'],
  [['delphinus5','承讓承讓。下次你先出招。'],
   ['aquila6','等著。','delphinus5']],
  {gate:{chapter:6},reply:'看穿我的人不多，你算一個。'}),

P('mom-aq7-1','aquila7','friends',2,'20:41',
  '和聲錄完了。大家以為我在發呆，其實我在聽每個人的呼吸。誰快了半拍，我都記得。只是不說，說了他們會緊張。',
  [im('assets/promo/aquila-7.jpg',PR)],
  ['delphinus1','aquila3'],
  [['delphinus1','呼吸穩一點，聲音才傳得遠。你聽得很準。'],
   ['aquila7','你也是。海潮雙聲，名不虛傳。','delphinus1']],
  {loc:'錄音室',reply:'嗯，你也聽得出來吧，誰快了半拍。'}),
P('mom-aq7-2','aquila7','friends',7,'14:29',
  '下午茶時間，觀察人類：程燦第三次去拿餅乾，許承陽假裝沒看到，姜綾人在數他拿了幾塊。這個團，真的很有趣。',
  [],['aquila4','aquila6'],
  [['aquila4','餅乾是公家的！'],
   ['aquila6','我數了，七塊。'],
   ['aquila7','第八塊，他剛拿走。']],
  {loc:'公司休息區',reply:'你也在觀察嗎？下次一起數。'}),
P('mom-aq7-3','aquila7','close',12,'23:52',
  '漫不經心是保護色。太認真的人，容易受傷；看起來隨便一點，日子好過一點。不過，歌還是要認真唱。',
  [],['aquila1'],
  [['aquila1','認真唱歌的你，我們都看得見。']],
  {gate:{chapter:6},reply:'這條你看過就好，別拆穿我。'}),

P('mom-aq8-1','aquila8','friends',0,'22:57',
  '今晚雲很少。頂樓的風有點大，星圖要等眼睛適應黑暗，我等了。第三顆星的位置，標得很準。',
  [im('assets/scene/dorm-020b-terrace-telescope-night.jpg',SC)],['silas','nova'],
  [['silas','紀錄我看過了，標得很準。'],
   ['aquila8','……嗯。你教我的方法。','silas'],
   ['nova','下次帶我去看！我要許願！']],
  {loc:'頂樓',reply:'你剛剛留言了。……今晚星星很多，你有看到嗎？'}),
P('mom-aq8-2','aquila8','friends',4,'19:12',
  '白天反應慢半拍，晚上看星星倒是很專注。白予澈說這叫把注意力放在對的地方。我覺得他說得對。',
  [im('assets/promo/aquila-8.jpg',PR)],
  ['silas','aquila7'],
  [['silas','專注本身，就是一種天分。'],
   ['aquila7','他白天慢，晚上快，我作證。']],
  {reply:'啊，你也喜歡星星嗎？下次一起看。'}),
P('mom-aq8-3','aquila8','close',9,'01:26',
  '睡不著，上頂樓待了一會兒。城市的燈太亮，星星只剩幾顆。沒關係，幾顆也夠看了。晚安。',
  [],['silas'],
  [['silas','晚安。明天見。']],
  {loc:'頂樓',gate:{chapter:6},reply:'……你也還沒睡。看完星星就回去睡吧。'}),

P('mom-aq9-1','aquila9','friends',1,'07:35',
  '晨跑五公里完成！太陽還沒完全出來，空氣超好。今天也要像太陽一樣，把練習室照亮！',
  [im('assets/promo/aquila-9.jpg',PR)],
  ['nova','aquila4','delphinus2'],
  [['nova','五公里！我跑兩公里就想吃早餐了！'],
   ['aquila4','太陽本陽，早餐請客嗎？'],
   ['delphinus2','下次帶我跑，我也要曬太陽！']],
  {loc:'河濱步道',reply:'早安！今天也要動起來，身體會謝謝你的！'}),
P('mom-aq9-2','aquila9','friends',6,'21:58',
  '今天狀態不太好，舞步錯了兩次。沒關係，低潮也是訓練的一部分。明天早起，再跑一遍就好了。',
  [],['aquila5','aquila1'],
  [['aquila5','錯兩次而已。明天我陪你對拍。'],
   ['aquila1','早點休息，狀態會回來的。']],
  {reply:'謝謝你來看。低潮的時候有人留言，感覺好多了。'}),
P('mom-aq9-3','aquila9','close',11,'20:14',
  '家裡打電話來，問我吃得好不好。我說好，其實今天只吃了便利商店的飯糰。明天一定好好吃飯，這次是真的。',
  [im('assets/scene/scene-convenience-counter.jpg',SC)],['aquila3'],
  [['aquila3','明天食堂，我盯著你吃完。'],
   ['aquila9','好啦好啦，我吃兩碗。','aquila3']],
  {gate:{chapter:6},reply:'你也要好好吃飯，別學我。'}),

P('mom-aq10-1','aquila10','friends',3,'18:09',
  '排練結束。大家都好。',
  [im('assets/promo/gaolijiu-1.jpg',PR)],
  ['aquila1','aquila3'],
  [['aquila1','辛苦了。你總是最後一個走。'],
   ['aquila3','水喝了嗎？']],
  {loc:'練習室',reply:'嗯。謝謝。'}),
P('mom-aq10-2','aquila10','friends',8,'22:23',
  '置物櫃的鎖換好了。姜綾人的貼紙，貼不進來了。',
  [],['aquila6'],
  [['aquila6','貼紙貼外面也行，你等著。'],
   ['aquila10','……隨你。','aquila6']],
  {reply:'……嗯，看到了。'}),
P('mom-aq10-3','aquila10','close',13,'23:37',
  '話少，不代表沒在聽。今天大家說的話，我都記得。晚安。',
  [],['aquila1','noir'],
  [['aquila1','我們知道。晚安。'],
   ['noir','……嗯。']],
  {gate:{chapter:6},reply:'謝謝你看完。晚安。'}),

/* ---------- Pegasus 四人 ---------- */
P('mom-peg1-1','pegasus1','friends',1,'20:26',
  '今天的排練，桐天朗的笑容比燈光還亮。我在旁邊看著，忽然覺得，守護這樣的笑容，就是我站在舞台上的理由。',
  [im('assets/promo/huangfulianang.jpg',PR)],
  ['pegasus4','pegasus3'],
  [['pegasus4','別這樣講。'],
   ['pegasus3','他現在只想睡覺。'],
   ['pegasus4','賀清聆你閉嘴。','pegasus3']],
  {loc:'練習室',reply:'謝謝你的留言。能守護大家的笑容，是我的榮幸。'}),
P('mom-peg1-2','pegasus1','friends',6,'15:41',
  '下午茶自己泡的，茶具是家裡寄來的。禮司說我泡茶的手勢像在行禮，我說，習慣了。有些規矩，離開家也帶著走。',
  [],['pegasus2','delphinus4'],
  [['pegasus2','行禮式的泡茶，也是一種優雅。'],
   ['delphinus4','你做得很好，我可以誇你十分鐘，從茶具開始誇，誇完再誇茶湯——']],
  {reply:'下次請你喝茶。我泡的，應該還能入口。'}),
P('mom-peg1-3','pegasus1','close',10,'23:29',
  '王子這個稱呼，有時候很重。夜裡卸下來的時候，只想當一個普通人，吃一碗熱湯麵，聽天朗抱怨今天的舞步。這樣就很好。',
  [],['pegasus4','pegasus2'],
  [['pegasus4','湯麵我請你。別想太多。'],
   ['pegasus2','普通人的夜晚，我也想要。']],
  {gate:{chapter:6},reply:'這條你看到就好。謝謝你，把我當普通人看。'}),

P('mom-peg2-1','pegasus2','friends',2,'19:54',
  '舞台的燈光很熱，休息室的窗邊很涼。我選窗邊。',
  [im('assets/promo/shenlisi.jpg',PR)],
  ['pegasus1','noir'],
  [['pegasus1','窗邊的位置，我給你留著。'],
   ['noir','……涼的地方，好。']],
  {loc:'休息室',reply:'看到了。謝謝。'}),
P('mom-peg2-2','pegasus2','friends',7,'21:36',
  '憐央今天又把外套借給工作人員了。他的溫柔是教養，我的冷淡也是。我們只是用不同的方式，站在同一個舞台上。',
  [],['pegasus1'],
  [['pegasus1','光與影，缺一不可。'],
   ['pegasus2','……嗯。','pegasus1']],
  {reply:'嗯。我和他，就是這樣。'}),
P('mom-peg2-3','pegasus2','close',12,'00:18',
  '把一個人納入私人世界，需要很久。久到對方以為我不在意。其實，我只是慢。',
  [],['pegasus3'],
  [['pegasus3','慢，不是冷。懂的人會等。']],
  {gate:{chapter:6},reply:'……你看到了。慢慢來，不急。'}),

P('mom-peg3-1','pegasus3','friends',0,'17:48',
  '今天在錄音室聽了一段編曲，管弦的層次很漂亮。和陸燼、白予澈對完副歌，留一點呼吸，聲音更乾淨。',
  [im('assets/cg/pegasus-heqingling-closeup.jpg',CG),im('assets/scene/comp-005-recording-studio.jpg',SC)],
  ['viren','silas'],
  [['viren','副歌那口氣留對了，唱起來舒服。'],
   ['silas','下一版我把鋼琴再收一點。'],
   ['pegasus3','好，我等你的版本。','silas']],
  {loc:'錄音室',reply:'你留言說喜歡那段編曲，謝謝。聲音乾淨，聽起來才舒服。'}),
P('mom-peg3-2','pegasus3','friends',5,'22:07',
  '天朗今天在休息室坐了二十分鐘，一句話沒說。我問他要不要喝水，他說：哦。我把水放在他手邊，他喝了。',
  [],['pegasus4','pegasus1'],
  [['pegasus4','哦就是哦。別想了。'],
   ['pegasus1','水放在他手邊就好。']],
  {reply:'你覺得那個「哦」是什麼意思？我還在想。'}),
P('mom-peg3-3','pegasus3','close',9,'01:39',
  '感情的事，我總是想太多。音樂有理論，喜歡一個人沒有。寫到這裡，忽然覺得，沒理論也挺好的。',
  [],['silas'],
  [['silas','沒理論的部分，才是音樂。']],
  {gate:{chapter:6},reply:'這條別外傳。我還在學，怎麼不想太多。'}),

P('mom-peg4-1','pegasus4','public',0,'18:22',
  '今天的舞台也全力以赴了！謝謝大家的應援，明天也要一起閃閃發亮喔！#Pegasus',
  [im('assets/cards/pegasus-tongtianlang-card.jpg',CD),im('assets/cg/pegasus-tongtianlang-cg-1.jpg',CG)],
  ['pegasus1','pegasus3','nova','delphinus3'],
  [['pegasus1','今天的笑容，一百分。'],
   ['nova','超亮的！我都被閃到了！'],
   ['pegasus3','燈光很亮，你也是。']],
  {tag:'營業',reply:'謝謝應援！舞台上見！'}),
P('mom-peg4-2','pegasus4','friends',1,'23:56',
  '吵。',
  [],['pegasus3','pegasus1'],
  [['pegasus3','誰吵你了？'],
   ['pegasus4','群組。','pegasus3'],
   ['pegasus1','我讓他們小聲點。']],
  {reply:'嗯。'}),
P('mom-peg4-3','pegasus4','close',4,'02:11',
  '舞步練到現在。腳在抖，笑不出來了。別跟憐央說，他會念我。',
  [im('assets/cg/pegasus-tongtianlang-cg-2.jpg',CG),im('assets/scene/comp-006c-dance-practice-dusk.jpg',SC)],
  ['pegasus3'],
  [['pegasus3','看到了。不說。早點睡。'],
   ['pegasus4','謝了。','pegasus3']],
  {loc:'練習室',gate:{chapter:6},reply:'……看到了就好。別吵，我要睡了。'}),
P('mom-peg4-4','pegasus4','friends',7,'13:05',
  '食堂的布丁被拿完了。誰拿的，自己站出來。',
  [],['aquila4','delphinus5'],
  [['aquila4','不是我！我拿的是餅乾！'],
   ['delphinus5','布丁在我這裡，來搶啊。'],
   ['pegasus4','……算了。給你。','delphinus5']],
  {loc:'公司食堂',reply:'布丁沒了。心情也沒了。'}),

/* ---------- Delphinus 五人 ---------- */
P('mom-del1-1','delphinus1','friends',0,'21:42',
  '錄完和聲了。呼吸穩一點，聲音才傳得遠。今天的高音沒有飄，謝謝大家一起呼吸。',
  [im('assets/cards/delphinus-jiangling-stage.jpg',CD)],
  ['delphinus2','delphinus4','pegasus1'],
  [['delphinus2','大聲一點，再放開一點！你做到了！'],
   ['delphinus4','穩一點就好——不對，我要誇妳，妳今天真的做得很好，我憋了很久才忍住沒當場誇妳，現在補上，補好補滿！'],
   ['pegasus1','聲音很清澈，辛苦了。']],
  {loc:'錄音室',reply:'謝謝你的留言。和聲錄完，心情很安靜。'}),
P('mom-del1-2','delphinus1','friends',2,'15:17',
  '街頭的風有海的味道，讓我想起家鄉的港口。媽媽的咖啡店這個時間應該在烤餅乾，爸爸的船還沒回來。想家的時候，就唱一首家鄉的歌。',
  [im('assets/daily/delphinus-jiangling-street.jpg',D),im('assets/daily/delphinus-jiangling-cafe.jpg',D),im('assets/scene/city-002b-celoria-skyline-dusk.jpg',SC)],
  ['delphinus4','nova'],
  [['delphinus4','下次休假一起回去看看！我還要去妳媽媽咖啡店坐一整天，順便把港口那條路走完，妳不准只給我半天喔。'],
   ['nova','我也想家了……草莓的味道！']],
  {loc:'街頭',reply:'你也會想家嗎？唱首歌，會好一點。'}),
P('mom-del1-3','delphinus1','public',5,'19:30',
  '禮服的試裝結束。謝謝造型團隊，舞台上見。#Delphinus',
  [im('assets/cards/delphinus-jiangling-greendress.jpg',CD),im('assets/cards/delphinus-jiangling-fulldress.jpg',CD),im('assets/cg/delphinus-jiangling-closeup.jpg',CG)],
  ['delphinus2','delphinus3','delphinus5'],
  [['delphinus3','好美！墨綠色超適合你！'],
   ['delphinus5','黑西裝那套也帥，什麼時候穿？'],
   ['delphinus1','下次舞台，敬請期待。','delphinus5']],
  {tag:'營業',reply:'謝謝。舞台上見。'}),
P('mom-del1-4','delphinus1','close',8,'23:24',
  '黑西裝的自己，看起來比平常堅定。平常的我，其實沒那麼堅定。唱歌的時候除外——歌裡的我，什麼都敢說。',
  [im('assets/cards/delphinus-jiangling-blacksuit.jpg',CD)],
  ['delphinus4'],
  [['delphinus4','歌裡的妳和平常的妳都是妳啦。平常不敢說的，唱出來就敢了，這點我超懂——我也是坐下來才敢講一堆，講起來還停不下來。']],
  {gate:{chapter:6},reply:'這句話，我只在這裡說。謝謝你看完。'}),

P('mom-del2-1','delphinus2','friends',0,'08:44',
  '晨間練聲完成！太陽曬進練習室，整個人都醒了。今天也要大聲唱，把天花板掀開！',
  [im('assets/daily/delphinus-linxiasheng-2.jpg',D),im('assets/daily/delphinus-linxiasheng-3.jpg',D)],['delphinus1','aquila9'],
  [['delphinus1','天花板掀開之前，先護嗓。'],
   ['aquila9','我晨跑也曬到太陽了！同好！']],
  {loc:'練習室',reply:'早安！今天也要大聲一點，再放開一點！'}),
P('mom-del2-2','delphinus2','friends',3,'20:08',
  '和江澪練和聲，她的高音像海潮，我的聲音像浪花。海潮雙聲，今天也配合得很好。就是我笑場了兩次，對不起。',
  [im('assets/cards/delphinus-linxiasheng-5.jpg',CD)],['delphinus1','delphinus3'],
  [['delphinus1','笑場的部分，也很可愛。'],
   ['delphinus3','我作證，她笑到蹲下！']],
  {loc:'練習室',reply:'下次練和聲，你來聽，保證不笑場……盡量。'}),
P('mom-del2-3','delphinus2','close',9,'22:47',
  '我這個人，太在乎就會怕。怕說錯話，怕傷到人。所以平常大聲一點，好像就沒那麼怕了。今天說出來，感覺好一點。',
  [],['delphinus3','delphinus1'],
  [['delphinus3','你在乎我，我知道的！'],
   ['delphinus1','大聲的你，和怕的你，我們都喜歡。']],
  {gate:{chapter:6},reply:'謝謝你看完。明天我還是會大聲唱的，放心。'}),

P('mom-del3-1','delphinus3','friends',1,'16:35',
  '家裡寄的點心到了！傳統點心店的招牌，一人一塊，不許搶。蘇美琴已經搶了兩塊，我都看到了！',
  [],['delphinus5','nova'],
  [['delphinus5','先下手為強，這是規則。'],
   ['nova','我也要！草莓口味的有嗎？'],
   ['delphinus3','給你留了！明天拿給你！','nova']],
  {reply:'點心還有，你要的話我留一塊給你！'}),
P('mom-del3-2','delphinus3','friends',5,'21:19',
  '今天的舞步又跳錯了方向，全場只有我面對牆壁。大家笑完，陪我重跳了一遍。被陪著的感覺，真好。',
  [],['delphinus2','aquila4'],
  [['delphinus2','面對牆壁的你，也很努力！'],
   ['aquila4','我也跳錯過方向，握手！']],
  {loc:'練習室',reply:'下次我跳對給你看！約好了！'}),
P('mom-del3-3','delphinus3','close',10,'23:15',
  '有時候會怕被忘記。怕大家記得舞台上的我，忘了平常的我。所以要常常發動態，讓大家記得，我在這裡。',
  [],['delphinus2','delphinus5'],
  [['delphinus2','忘不了，你這麼吵。'],
   ['delphinus5','想忘都難，放心。']],
  {gate:{chapter:6},reply:'你要記得我喔。我也會記得你的。'}),

P('mom-del4-1','delphinus4','public',2,'10:26',
  '今日行程結束。謝謝大家。#Delphinus',
  [im('assets/cards/delphinus-shenlan-1.jpg',CD)],['delphinus1','pegasus2'],
  [['delphinus1','今天也辛苦了。'],
   ['pegasus2','氣場很穩。']],
  {reply:'謝謝。'}),
P('mom-del4-2','delphinus4','friends',0,'19:47',
  '圖書館蹲了一下午，把上次那套小說看到最新卷，作者埋的伏筆終於回收了，我差點在安靜區拍桌子！回來路上又買了周邊和零食，今晚誰都別攔我，我要把動畫補到最新集，順便把感想寫滿三頁，寫完還要講給你們聽，誰都不准先睡！',
  [im('assets/daily/delphinus-shenlan-library.jpg',D)],['delphinus1','silas'],
  [['delphinus1','妳一開口就停不下來了。'],
   ['silas','感想三頁，我想看。']],
  {loc:'圖書館',pin:true,reply:'你也看那套？坐下，我從第一卷的伏筆開始跟你講——'}),
P('mom-del4-3','delphinus4','close',11,'22:58',
  '泡麵、漫畫、耳機、毛毯全員到齊，今晚的目標是把積了兩週的番一次補完，誰敲門我都不開——除非你帶布丁。還有，剛剛那集的結尾我必須找人討論，忍到明天會內傷，所以你們幾個，現在，立刻，聽我講完！',
  [im('assets/daily/delphinus-shenlan-practice.jpg',D),im('assets/scene/dorm-013-media-game-room.jpg',SC)],['delphinus1','delphinus3'],
  [['delphinus1','布丁帶了，開門。'],
   ['delphinus3','我帶餅乾！沈蘭妳慢慢講，我聽！']],
  {gate:{chapter:6},reply:'你帶吃的來就可以聽全程。先說好，我講起來停不下來喔。'}),
P('mom-del4-4','delphinus4','friends',4,'23:41',
  '睡前碎念：今天把喜歡的角色生日周邊全排出來擦了一遍，順便重看了一集名場面，哭到枕頭濕一半。感想還沒寫完，誰都別催我睡。晚安——不對，我還沒講完，你們先別睡！',
  [],['delphinus3','delphinus2'],
  [['delphinus3','我不睡！妳講！'],
   ['delphinus2','沈蘭妳真的好吵，哈哈！']],
  {reply:'那我繼續講了喔，講到你睡著為止。'}),

P('mom-del5-1','delphinus5','friends',0,'17:23',
  '後台貼紙大作戰，成功。姜綾人的置物櫃，下一個目標。規則是拿來打破的，鎖也是。',
  [im('assets/cards/delphinus-sumeiqin-2.jpg',CD)],['aquila6','delphinus3'],
  [['aquila6','我鎖好了，你貼不進來。'],
   ['delphinus5','貼外面也行，你等著。','aquila6'],
   ['delphinus3','你們兩個，幼稚！']],
  {loc:'後台',reply:'你站哪一邊？先說好，站錯邊要被貼貼紙。'}),
P('mom-del5-2','delphinus5','friends',4,'21:51',
  '媽媽是劇場演員，爸爸是攝影師。我從小在後台長大，表情管理是家傳的。就是真心話，比較難演。',
  [im('assets/scene/comp-008b-backstage-makeup-lounge.jpg',SC)],['delphinus3','aquila5'],
  [['delphinus3','真心話不用演，說出來就好！'],
   ['aquila5','鏡頭前的你，很穩。']],
  {reply:'真心話這種事，慢慢來。你也是。'}),
P('mom-del5-3','delphinus5','close',8,'00:29',
  '捉弄人是我的樂趣，但真心被當玩笑的時候，會有點難過。今天就有一點。沒事，明天繼續捉弄大家。',
  [],['delphinus3','aquila6'],
  [['delphinus3','你的真心，我都當真！'],
   ['aquila6','……明天我讓你貼兩張。']],
  {gate:{chapter:6},reply:'這條你看過就好。明天我還是那個我。'}),

P('mom-del1-5','delphinus1','friends',6,'23:31',
  '深夜碎念：今天的高音，我自己聽了三遍。第一遍挑毛病，第二遍找呼吸，第三遍，終於聽見歌了。晚安。',
  [],['delphinus4'],
  [['delphinus4','第三遍的妳最像妳！我剛也把新一集重看第三遍，心得寫了滿滿一頁，明天講給妳聽，現在先晚安——講完這句就睡！']],
  {reply:'你也還沒睡。聽完這首就睡，好嗎？'}),

/* ---------- 同一件事，不同視角（小故事延續） ---------- */
P('mom-story-sticker-1','aquila6','friends',1,'15:52',
  '補充：貼紙是星星形狀的，貼在我置物櫃正中間。品味不錯，我承認。',
  [],['delphinus5'],
  [['delphinus5','那是我挑的，當然不錯。']],
  {loc:'後台',reply:'星星貼紙，品味真的不錯。'}),
P('mom-story-noodle-1','delphinus5','friends',4,'13:40',
  '食堂辣湯麵挑戰，我吃完了，沒出汗。韓翔真出汗了，姜綾人還在數餅乾。這一局，我贏。',
  [im('assets/cards/delphinus-sumeiqin-1.jpg',CD)],['aquila2','aquila6'],
  [['aquila2','……下次比不辣的。'],
   ['aquila6','餅乾七塊，麵一碗，我都數了。']],
  {loc:'公司食堂',reply:'能吃辣嗎？下次一起挑戰。'}),
P('mom-story-cat-1','nova','friends',1,'23:59',
  '偷拍失敗：想拍琥珀睡覺，結果拍到沈律衡瞪我。照片太糊就不放了，文字記錄：他護貓的樣子，超認真。',
  [],['noir','viren'],
  [['noir','……沒瞪你。閃光燈，太亮。'],
   ['viren','他對貓的認真，分一點給行程表就好。'],
   ['noir','行程表，也認真。','viren']],
  {loc:'宿舍',reply:'下次偷拍成功，第一個給你看！'}),
P('mom-story-old-1','silas','friends',0,'20:16',
  '翻到舊照：第一次聚餐的合照，四個人都還不熟，站得很開。現在看，覺得那時候的距離，也是一種好看。',
  [im('assets/cg/cg-002-first-dinner.jpg',CG)],
  ['viren','nova','noir'],
  [['viren','那天你西裝筆挺，我差點不敢坐下。'],
   ['nova','現在我們都擠一張沙發了！'],
   ['noir','……進步了。']],
  {tag:'舊照',gate:{chapter:4},reply:'舊照這種東西，越看越有味道。你說呢？'}),
/* MOM-39 練習生時期四人舊照（蓮 2027-01-01 批准生成並選定新版接入） */
P('mom-story-old-trainee','nova','friends',0,'21:08',
  '翻到練習生時期的照片。那天練完，四個人坐在練習室地板上，誰都不太敢先開口，我就先笑出來了。現在看，我們坐得還是有點開——不過水瓶我還拿著，笑也還在。',
  [im('assets/daily/mom-old-trainee.jpg',D)],
  ['viren','silas','noir'],
  [['viren','那天你笑得最大聲，我記得。'],
   ['silas','毛巾還掛在脖子上，練習服也各穿各的。很真實。'],
   ['noir','……我那時候，在看你。'],
   ['nova','被你發現了！下次合照，我們坐近一點！','noir']],
  {tag:'舊照',loc:'練習室',gate:{chapter:4},wide:true,
   reply:'這張我存了好久。你看，我們那時候還不太熟呢。'}),
P('mom-story-deleted-1','pegasus4','friends',3,'02:47',
  '',[],['pegasus3'],[],
  {loc:'練習室'}),
];
/* 已刪除動態：只留痕跡，不留內容（好友曾看見，刪後不可見正文） */
POSTS[POSTS.length-1].deleted = true;

/* 發文頻率參數（每週約幾則）：出貨程式只保留數值，
   不寫任何人物說明文字。不是每個人每天都發。 */
var HABITS = {
  viren:{perWeek:3},
  silas:{perWeek:3},
  nova:{perWeek:6},
  noir:{perWeek:2},
  aquila1:{perWeek:3},
  aquila2:{perWeek:3},
  aquila3:{perWeek:4},
  aquila4:{perWeek:5},
  aquila5:{perWeek:3},
  aquila6:{perWeek:4},
  aquila7:{perWeek:2},
  aquila8:{perWeek:3},
  aquila9:{perWeek:4},
  aquila10:{perWeek:1},
  pegasus1:{perWeek:3},
  pegasus2:{perWeek:2},
  pegasus3:{perWeek:3},
  pegasus4:{perWeek:4},
  delphinus1:{perWeek:3},
  delphinus2:{perWeek:5},
  delphinus3:{perWeek:5},
  delphinus4:{perWeek:5},
  delphinus5:{perWeek:4}
};

/* 朋友圈圖片需求（玩家不可見；2027-01-01 MOM29 替代評估後）。
   替代已接入：MOM-06/08/11/16/19/20/22/23/24/28/34（場景/卡面/食物，
   標 scene/card/daily 不冒充生活照）；其餘多數改純文字已成立（見
   evidence REPORT-mom29-substitute.md）。沈蘭/蘇美琴頭像與白予澈正式圖
   已接線，不再列為缺圖。MOM-39 練習生時期舊照已於 2027-01-01
   經蓮批准生成並選定新版接入（mom-story-old-trainee /
   assets/daily/mom-old-trainee.jpg），不再待生成；舊候選列儲備
   不接入、不刪除（見素材登記註記）。以下其餘為純文字已成立的
   選配項，非阻塞、僅蓮批准生成時才啟動。 */
var IMAGE_NEEDS = [
  {who:'ASTRA:INK四人',need:'MOM-39 練習生時期舊照（已接入 2027-01-01，不再待生成）',count:0,spec:'已接入 assets/daily/mom-old-trainee.jpg，橫式舊照感完整構圖'},
  {who:'沈律衡',need:'MOM-02 爵士唱片/MOM-03 與琥珀（選配：現以純文字成立）',count:2,spec:'非阻塞，純文字已成立'},
  {who:'Aquila',need:'MOM-04/05/07/09/10/12/13 各人生活照（選配：現以純文字碎念成立）',count:7,spec:'非阻塞，純文字已成立'},
  {who:'Pegasus',need:'MOM-14/15/18/37（選配：現以純文字與既有頭像成立）',count:4,spec:'非阻塞，純文字已成立'},
  {who:'沈蘭/蘇美琴',need:'MOM-21/38（選配：現以純文字長文與既有日常圖成立）',count:2,spec:'非阻塞，純文字已成立'},
  {who:'全員通用',need:'MOM-25 辣湯麵/MOM-32 貓爪（選配食物寵物圖：現以純文字成立）',count:2,spec:'非阻塞，純文字已成立'}
];

/* 每日自然更新的碎念池：每人至少6條、去重，依日期與習慣頻率決定誰發，
   id 以日期固定，保留歷史、重入不重複生成、不刷新已看內容。 */
var DAILY_LINES = {
  viren:['新旋律在腦子裡轉了一天，先記下來，免得睡醒就忘。','吉他弦該換了。拖了一週，今天換。','貓又睡在譜架下面，譜先讓給他。','副歌差一句，窗外下雨，剛好。','舊樂團的歌單翻到了，聽完再睡。','錄音室的燈還亮著，我再彈一遍。'],
  silas:['把明天的練習順序排好了。慢工出細活。','窗邊的茶涼了，編曲倒是熱了。','晨間把筆記重抄一遍，字跡整齊，心情也整齊。','鋼琴的低音收了一點，呼吸就出來了。','書房的光線很好，適合把舊樂譜整理完。','今天的練習從慢開始，結束時不要趕。'],
  nova:['今天的早餐是草莓牛奶加吐司，幸福！','練習完好餓，晚餐想吃火鍋！','冰箱裡的草莓還剩三顆，我數過了！','遊戲夜輸了一局，明天討回來！','咖啡廳的草莓塔，今天有貨！','跳完舞全身是汗，洗完澡吃冰最開心！'],
  noir:['……行程表更新了。','貓睡了。我也睡了。','……湯，不鹹了。','明天的時段，排好了。沒有衝突。','……角落的坐墊，別坐。','晚安。明天，準時。'],
  aquila1:['今天大家都準時，值得表揚。','排練結束，記得拉伸。','水壺和手機，今天都找到了。','推理小說看到第三章，伏筆藏得很好。','十個人一起吃飯，桌子有點擠，剛剛好。','明天早起叫大家起床，先睡了。'],
  aquila2:['又練了五遍。嘴上嫌，身體很誠實。','喉糖補貨了，誰需要自己拿。','食堂的辣湯麵，今天也吃完了。別問。','嗓子還行，熱嗓做滿再錄。','說好練一遍的人，是誰。哦，是我。','早點睡，明天舞台不會騙人。'],
  aquila3:['提醒：今天多喝水，冷氣房待久了容易乾。','藥膳包還剩三份，先到先得。','降溫了，外套帶好，水壺也帶好。','母親寄的藥膳到了，一人一份。','有人打噴嚏，我就不點名了。','照顧別人之前，先把自己照顧好。'],
  aquila4:['今天的笑話冷場了，明天再接再厲。','餅乾被數了，我認了。','舞步第四遍，終於沒同手同腳！','半夜想起糗事，笑出聲了，對不起隔壁。','今天安靜吃完一頓飯，菜被推到我面前。','飲料我請，大杯的，說到做到。'],
  aquila5:['隊形跑了六遍，第六遍最整齊。','拍到一張好光線，存起來了。','轉身沒有糊，站位也整齊。','編舞的過門通了，坐下來想果然比較快。','晨練結束，身體記住了。','照片整理好了，要的人自己來拿。'],
  aquila6:['今天沒惡作劇，休息一天。明天不一定。','韻腳通了，貓的功勞。','置物櫃鎖好了，貼紙貼不進來。','rap 寫到一半，窗外又有貓叫。','被反將一軍，這局我輸，心服口服。','猜猜看，我下一步要做什麼？'],
  aquila7:['觀察日記：今天食堂的湯，比昨天好喝。','和聲錄完了，呼吸都對齊了。','下午茶時間，有人第三次去拿餅乾。','誰快了半拍，我都記得，只是不說。','看起來隨便，其實都記得。','歌還是要認真唱，其他隨便一點。'],
  aquila8:['今晚雲有點多，星星躲起來了。','星圖更新了一頁。','頂樓的風有點大，眼睛適應黑暗要等。','第三顆星的位置，標得很準。','城市的燈太亮，星星只剩幾顆，也夠看了。','白天慢半拍，晚上看星星很專注。'],
  aquila9:['晨跑完成，今天也要流汗！','拉伸做滿，身體謝謝我。','五公里跑完，太陽剛好出來！','舞步錯了兩次，明天早起再跑一遍。','今天好好吃飯了，兩碗，真的。','低潮也是訓練的一部分，明天繼續。'],
  aquila10:['嗯，今天也結束了。','大家都好。','排練結束。','鎖換好了。','話少，不代表沒在聽。','晚安。'],
  pegasus1:['今天的舞台，謝謝大家的笑容。','茶泡好了，誰要來一杯？','外套借給工作人員了，他比我需要。','湯麵熱熱的，普通人的夜晚很好。','守護大家的笑容，就是我站上舞台的理由。','泡茶的手勢像行禮，習慣了。'],
  pegasus2:['窗邊的風，很涼。','今天，話就說到這裡。','休息室的窗邊，我的位置。','距離，是一種禮節。','把一個人納入私人世界，需要很久。','光與影，缺一不可。'],
  pegasus3:['編曲改了一版，呼吸感更好了。','想通了一個和弦，開心。','管弦的層次很漂亮，留一點呼吸更好。','感情的事沒有理論，音樂有。','錄音室聽完別人的，才知道自己缺什麼。','先理解，再下判斷。'],
  pegasus4:['吵。','練完了。睡。','布丁沒了。誰。','群組太吵。靜音了。','笑了一天。臉痠。','別標記我。看見了。'],
  delphinus1:['今天的和聲，很安靜，也很遠。','想起港口的風了。','呼吸穩一點，聲音才傳得遠。','媽媽的咖啡店這個時間在烤餅乾。','高音聽了三遍，第三遍聽見歌了。','想家的時候，就唱一首家鄉的歌。'],
  delphinus2:['練聲打卡！今天也要大聲唱！','太陽很好，心情也好！','和江澪練和聲，我笑場了兩次，對不起。','大聲一點，再放開一點！','晨間練聲完成，整個人都醒了。','怕說錯話的時候，就大聲一點。'],
  delphinus3:['點心時間！今天是紅豆口味！','舞步跳對了，給自己鼓掌！','家裡寄的點心到了，一人一塊，不許搶。','今天又跳錯方向，大家陪我重跳了一遍。','要記得我喔，我也會記得你的。','今天的點心，留一口給明天。'],
  delphinus4:['我剛追完最新一集，結尾那個轉折我必須找人講三十分鐘，誰現在有空，坐下，不准跑，我從伏筆開始講——','圖書館新書到了，我已經把清單列好了，今晚誰都別攔我，我要看到閉館，感想寫滿三頁再回來講給你們聽！','周邊全排出來擦了一遍，順便重看了一集名場面，哭到枕頭濕一半，感想還沒寫完，你們先別睡，聽我講完這段！','泡麵、漫畫、耳機、毛毯全員到齊，積了兩週的番今晚一次補完，誰敲門我都不開——除非帶布丁，帶布丁就可以聽全程！','小說最新卷的伏筆終於回收了，我差點在安靜區拍桌子，回來路上又買了零食，今晚的感想必須寫滿三頁，寫完還要講！','喜歡的角色生日周邊到貨了，我排了半小時才排整齊，拍照、擦拭、寫感想全套做完，現在誰來聽我講他的設定，我講三個就好——好啦，五個！'],
  delphinus5:['今天沒貼貼紙，休息。','表情管理，滿分。','後台貼紙大作戰，下一個目標鎖定。','規則是拿來打破的，鎖也是。','真心話比較難演，慢慢來。','捉弄人是樂趣，明天繼續。']
};
var FESTIVALS = {
  '01-01':['新年快樂。今年也要一起走。','nova'],
  '02-14':['情人節的巧克力，分給大家了。甜的東西，分享才好吃。','nova'],
  '08-12':['出道週年。謝謝一路陪我們的人，舞台上見。','viren'],
  '10-31':['萬聖節的造型，唐小葵說今年要低調。我覺得她說的低調，和我想的不一樣。','nova'],
  '12-25':['聖誕快樂。宿舍的樹是夏曜安佈置的，歪了一點，但很溫暖。','silas'],
  '12-31':['跨年夜。把今年的歌聽完，明年繼續寫。','viren']
};
var BIRTHDAY_LINES = {
  viren:['生日。別搞隆重，歌唱完，吃碗麵就好。','nova','阿燼生日快樂！蛋糕我訂好了，草莓的！'],
  silas:['生日。禮物不用特別準備，今天的時間，留一點給我就好。','viren','生日快樂。茶我泡好了，你的那杯。'],
  nova:['生日！今天我是不是可以吃兩塊蛋糕？','noir','……你剛才已經吃了兩塊。生日快樂。'],
  noir:['生日。願望沒有特別的，今天先不安排工作。','silas','生日快樂。行程我排開了，晚上好好休息。']
};

function hashStr(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;}
function pad(n){return (n<10?'0':'')+n;}
function dateStr(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function addDays(ds,n){var d=new Date(ds+'T12:00:00');d.setDate(d.getDate()+n);return dateStr(d);}
function taipeiToday(now){
  try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',
    year:'numeric',month:'2-digit',day:'2-digit'}).format(now||new Date());}
  catch(e){return dateStr(now||new Date());}
}

/* 依日期生成當日動態：習慣頻率決定機率，hash 決定人選與內容，
   同一天重入結果完全相同；過去日期的動態保留在歷史裡。 */
function dynamicPostsFor(ds){
  var out=[],ids=Object.keys(PEOPLE);
  ids.forEach(function(id){
    var h=HABITS[id],seed=hashStr(ds+'|'+id);
    var chance=h.perWeek/7;
    if((seed%100)/100>=chance)return;
    var lines=DAILY_LINES[id];
    var text=lines[seed%lines.length];
    var hour=8+(seed%15),min=seed%60;
    if(id==='noir'||id==='pegasus4')hour=23;
    if(id==='nova'||id==='delphinus2')hour=8+(seed%4);
    out.push({id:'mom-dyn-'+ds+'-'+id,author:id,
      vis:(seed%5===0?'close':'friends'),date:ds,day:0,
      time:pad(hour)+':'+pad(min),text:text,imgs:[],likes:[],
      comments:[],loc:'',gate:null,reply:'',tag:'',dynamic:true});
  });
  var md=ds.slice(5);
  if(FESTIVALS[md]){
    var f=FESTIVALS[md];
    out.push({id:'mom-fest-'+ds,author:f[1],vis:'public',date:ds,day:0,
      time:'20:00',text:f[0],imgs:[],likes:[],comments:[],loc:'',
      gate:null,reply:'',tag:'節日',dynamic:true});
  }
  Object.keys(BIRTHDAYS).forEach(function(id){
    if(BIRTHDAYS[id]!==md)return;
    var b=BIRTHDAY_LINES[id];
    out.push({id:'mom-bday-'+ds+'-'+id,author:id,vis:'public',date:ds,day:0,
      time:'19:00',text:b[0],imgs:[{src:'assets/group/avatar-orbit2Cake.jpg',cat:'daily'}],likes:MAIN4.filter(function(x){return x!==id;}),
      comments:[[b[1],b[2]]],loc:'',gate:null,reply:'',tag:'生日',dynamic:true});
  });
  return out;
}


/* 預設留言（Yoroll 低摩擦參與）：一點就留言，作者依公開/私人
   分支回覆。自由輸入保留；預設留言不給好感、不變任務、同則同選項
   只送一次，避免洗版。不同可見範圍用不同選項與回覆。 */
/* 快捷留言依貼文內容生成：先比對貼文主題（食物/貓/書/舞台…），
   選項直接回應該則貼文，不套通用句；無主題命中時引用貼文首句。
   id 維持 care/warm/join，讓作者回覆分支與防重送存檔相容。 */
var QUICK_TOPIC_RULES=[
  [/圖書館|伏筆|最新卷/,['看到閉館也要早點回家','伏筆回收那段我也想聽','感想寫完先傳我看']],
  [/小說|漫畫|書店|看書|推理/,['看到哪一卷了？','這本我也想借來看','書名傳我，我去找']],
  [/動畫|追完|最新一集|補完.*番|感想/,['講完這集就早點睡','結尾那段我也想聽','感想寫完我要第一個看']],
  [/周邊/,['周邊排得好整齊','這次的周邊好好看','櫃子還放得下嗎']],
  [/琥珀/,['輕一點，別吵醒琥珀','琥珀睡得好香','琥珀的睡臉拍給我看']],
  [/貓/,['貓睡了就小聲一點','被貓佔了也沒辦法','貓佔的位置先讓給牠吧']],
  [/布丁/,['布丁沒了真的很傷','布丁是誰拿的，快自首','兇手抓到記得公布']],
  [/草莓/,['草莓要冰好，別放壞了','草莓看起來好甜','三顆草莓分得完嗎']],
  [/點心|餅乾|蛋糕/,['點心留一口給明天','這塊看起來好好吃','這塊看起來會被搶完']],
  [/辣湯麵|湯麵|火鍋|食堂|午餐|晚餐|湯太鹹|湯，不鹹|飯糰|早餐|吃飯|泡麵/,
    ['吃完早點休息','這一碗看起來好香','湯頭有進步嗎']],
  [/藥膳/,['藥膳趁熱喝','謝謝你分藥膳給大家','藥膳配方可以公開嗎']],
  [/茶|咖啡/,['茶涼了就別喝了','這杯茶看起來很香','這杯拍近一點給我看']],
  [/貼紙|惡作劇|置物櫃/,['貼紙貼完記得收尾','星星貼紙品味不錯','置物櫃本人還好嗎']],
  [/睡衣|遊戲夜|遊戲我贏|輸了一局/,['玩完早點睡','贏了兩局好厲害','輸的那局復盤給我看']],
  [/棋|殘局/,['下完這盤早點休息','殘局也下得這麼認真','這盤最後誰贏了']],
  [/星星|星圖|夜空|頂樓|雲很少|雲有點多/,['看完星星早點回去睡','今晚的星星好清楚','頂樓的風會不會太大']],
  [/天台|夜景|遊樂園/,['風大，記得加外套','夜景好美','夜景原圖傳我一份']],
  [/舊照|合照|第一次聚餐/,['舊照要收好','那時候的大家好青澀','這張合照我要存下來']],
  [/禮服|試裝|西裝/,['試裝辛苦了','這一套好適合你','轉身那一下最適合你']],
  [/晨跑|五公里|運動|流汗|拉伸/,['跑完記得拉伸','五公里好厲害','五公里配速多少']],
  [/喉糖|嗓子|護嗓|熱嗓/,['嗓子要顧好，少說話','喉糖我也備一份給你','喉糖口味選哪一種']],
  [/外套|降溫|打噴嚏|感冒|暖氣/,['記得加外套，別感冒','今天真的好冷','熱湯我請，別硬撐']],
  [/水壺|失物|找手機/,['東西找到了就好','失物招領辛苦了','水壺上要貼名字了']],
  [/行程表|行程|時段|排好了/,['行程排完就早點睡','排得好整齊，沒有衝突','沒有衝突就是勝利']],
  [/港口|家鄉|想家|咖啡店/,['想家就打通電話回去','港口的風聽起來好舒服','家鄉的海風寄一點來']],
  [/窗邊|窗外|風有點大|風，很涼/,['窗邊涼，別著涼了','窗邊的光線真好','窗邊位置先幫我留著']],
  [/照片|光線|拍到|偷拍/,['照片整理好傳我一份','這張光線拍得真好','原圖別修，傳我這張']],
  [/生日/,['生日快樂，今天好好休息','蛋糕看起來好好吃','蛋糕切一塊給我留著']],
  [/應援|舞台上見|全力以赴|閃閃發亮|舞台.*謝謝|謝謝大家/,
    ['今天的舞台辛苦了','應援我都有看到','應援牌我舉最高那個']],
  [/和聲|高音|呼吸/,['錄完和聲早點休息','高音好穩','高音那段我重播三次了']],
  [/編曲|管弦|和弦|鋼琴|樂譜/,['編曲改完早點休息','這段編曲好漂亮','新版編曲先放一小段']],
  [/韻腳|rap|詞寫/,['韻腳通了就早點睡','這段詞寫得好','這句韻腳我唸了兩遍']],
  [/吉他|旋律|新歌|寫歌|錄音/,['錄完就早點休息','新歌好好聽','新歌副歌先哼給我聽']],
  [/舞步|隊形|排練|練習室|練習|轉身|編舞/,['練完早點休息，記得拉伸','隊形好整齊','轉身那拍我學不來']],
  [/群組|靜音|吵/,['吵完了就早點睡','群組真的很吵','靜音鍵是今晚的功臣']],
  [/睡|晚安|深夜|半夜|睡不著/,['早點睡，明天見','晚安，好夢','睡前歌單交出來']],
  [/笑容|笑聲|搞笑|糗事/,['笑完早點休息','被你逗笑了','這段我要存成表情包']]
];
function quickRepliesFor(post){
  if(!post||post.deleted)return [];
  var text=String(post.text||'');
  for(var i=0;i<QUICK_TOPIC_RULES.length;i++){
    if(QUICK_TOPIC_RULES[i][0].test(text)){
      var labels=QUICK_TOPIC_RULES[i][1];
      return [{id:'care',label:labels[0]},{id:'warm',label:labels[1]},
        {id:'join',label:labels[2]}];
    }
  }
  /* 無主題命中：引用貼文首句生成，不回通用句 */
  var head=text.split(/[。！？，、]/)[0].replace(/^[… ]+/,'');
  if(head.length<4)head=text.split(/[。！？]/)[0].replace(/^[… ]+/,'');
  head=head.slice(0,12);
  if(!head)head=PEOPLE[post.author]?PEOPLE[post.author].name:'這則';
  return [{id:'care',label:'「'+head+'」之後有好好休息嗎'},
    {id:'warm',label:'「'+head+'」這句我記住了'},
    {id:'join',label:'「'+head+'」後來怎麼樣了？'}];
}
/* 每人私人回覆三分支（care/warm/join），逐人寫，不共用模板 */
var QUICK_REPLIES={
  viren:{care:'嗯，你也是。歌寫完我就睡。',warm:'這句我收下了。今晚寫歌有力氣了。',join:'好。下次錄音室，椅子給你留著。'},
  silas:{care:'謝謝。你也把今天收拾好，早點休息。',warm:'能讓你心情變好，這則就值得發。',join:'好，茶我多泡一杯，位置留給你。'},
  nova:{care:'你也辛苦了！我們一起早點睡，明天吃好吃的！',warm:'嘿嘿，你開心我就開心！',join:'當然帶你！位置都給你留好了！'},
  noir:{care:'……嗯。你也是，早點休息。',warm:'……看到了就好。謝謝。',join:'……好。安靜一點，跟上就好。'},
  aquila1:{care:'謝謝，你也辛苦了。大家都好，放心。',warm:'那就好。笑一笑，明天繼續。',join:'好啊，下次排練後一起吃飯。'},
  aquila2:{care:'……知道了。你也別熬夜。',warm:'哼，算你有眼光。',join:'帶你？先說好，練五遍不許喊累。'},
  aquila3:{care:'謝謝關心。你也記得喝水、加外套。',warm:'心情好就好，身體也要顧好。',join:'好，我多準備一份藥膳給你。'},
  aquila4:{care:'哈哈謝啦！你也早點休息，明天繼續鬧！',warm:'被我逗笑了？那我今天圓滿了！',join:'來來來，下次遊戲夜算你一個！'},
  aquila5:{care:'謝謝。照片整理好，我傳你一份。',warm:'光線對了，心情自然好。',join:'可以。先站穩，我教你看隊形。'},
  aquila6:{care:'哦？被你關心了。那我今天不惡作劇了……大概。',warm:'嘿嘿，心情變好就對了，猜猜下一步？',join:'帶你？那你就是共犯了，先說好。'},
  aquila7:{care:'嗯，我有看到。你也早點休息。',warm:'你觀察得挺細，心情好就好。',join:'下次下午茶，餅乾分你，別被數到。'},
  aquila8:{care:'啊，謝謝。今晚星星很多，看完就睡。',warm:'星星和好心情，剛好一起到。',join:'好，下次頂樓，你帶外套，我帶星圖。'},
  aquila9:{care:'謝啦！你也早點休息，明天一起流汗！',warm:'太陽曬一曬，心情就亮了！',join:'好！下次晨跑帶你，五公里起跳！'},
  aquila10:{care:'嗯。你也是。',warm:'……謝謝。',join:'好。跟上。'},
  pegasus1:{care:'謝謝你的關心。你也請早點休息。',warm:'能讓你心情變好，是我的榮幸。',join:'好，下次請你喝茶，位置留給你。'},
  pegasus2:{care:'看到了，謝謝。你也是。',warm:'嗯。那就好。',join:'……窗邊還有位置。安靜一點就好。'},
  pegasus3:{care:'謝謝。想通了就休息，你也一樣。',warm:'聲音乾淨，心情也會。謝謝你聽。',join:'好，下次錄音室，你來聽新編曲。'},
  pegasus4:{care:'嗯。吵完了就睡。',warm:'哦。',join:'隨你。別吵。'},
  delphinus1:{care:'謝謝你的留言。你也早點休息，呼吸放慢一點。',warm:'心情安靜下來，就很好。謝謝你。',join:'好，下次一起聽歌，港口的風也分你一點。'},
  delphinus2:{care:'哈哈謝啦！你也早點睡，明天大聲唱！',warm:'太陽很好，心情也好，對吧！',join:'來！下次練聲帶你，大聲一點！'},
  delphinus3:{care:'你也辛苦了！點心留一口給你，早點休息喔！',warm:'耶，你開心我就開心！要記得我喔！',join:'好呀好呀！下次點心時間算你一個！'},
  delphinus4:{care:'你叫我早點休息？可是我最新一集還沒講完、感想還沒寫完、周邊還沒擦完——好啦好啦，講完這段就睡，你監督我！',warm:'真的嗎真的嗎！那我再講三個設定給你聽，保證心情更好，坐下坐下，不准跑！',join:'帶你帶你！下次圖書館加追番之夜全套行程，我列清單給你，你只要帶布丁來就好！'},
  delphinus5:{care:'嘿嘿，被關心了。你也早點休息，別被我貼貼紙。',warm:'心情變好？那我的惡作劇成功了。',join:'帶你？先說好，你站我這邊，不許叛變。'}
};
/* 公開營業回覆：只給已有公開文的人；其餘沿用私人分支 */
var QUICK_REPLIES_PUBLIC={
  viren:{care:'謝謝。舞台上見。',warm:'好，舞台上見。',join:'下一首也在路上了，等我們。'},
  silas:{care:'謝謝。我們會把每一首歌收拾乾淨。',warm:'舞台上見，謝謝你們等。',join:'下一次，也請多指教。'},
  nova:{care:'謝謝！大家也要好好吃飯、早點休息！',warm:'舞台上見！我會全力以赴的！',join:'下一次也要來喔，約好了！'},
  noir:{care:'……謝謝。',warm:'……舞台上見。',join:'……嗯。下次見。'},
  pegasus4:{care:'謝謝大家的應援！今天也全力以赴了，明天也要一起閃閃發亮喔！',warm:'舞台上見！我會用最亮的笑容迎接大家！',join:'下一次舞台也要來喔！約好了，不見不散！'},
  delphinus1:{care:'謝謝大家。今天也辛苦了，舞台上見。',warm:'舞台上見，謝謝你們的等待。',join:'下一次，也請期待。'},
  delphinus4:{care:'謝謝。',warm:'舞台上見。',join:'敬請期待。'}
};
function quickReplyLine(post,optionId){
  var pub=post.vis==='public'&&QUICK_REPLIES_PUBLIC[post.author];
  var table=pub||QUICK_REPLIES[post.author]||{};
  return table[optionId]||'';
}

/* ---------- 存檔：只新增 social.moments，舊欄位原樣保留 ---------- */
function emptyMoments(){return {likes:{},comments:{},favorites:{},
  seenAt:0,deletedOwn:{},rippleSeen:{}};}
function loadStore(storage){
  var s=null;
  try{s=JSON.parse((storage||global.localStorage).getItem(STORE_KEY)||'null');}catch(e){}
  if(!s||typeof s!=='object')s={};
  s.social=s.social||{likes:{},comments:{},dmTriggered:{},playerPosts:[]};
  s.social.likes=s.social.likes||{};s.social.comments=s.social.comments||{};
  s.social.dmTriggered=s.social.dmTriggered||{};
  s.social.playerPosts=s.social.playerPosts||[];
  if(!s.social.moments||typeof s.social.moments!=='object')
    s.social.moments=emptyMoments();
  var m=s.social.moments;
  m.likes=m.likes||{};m.comments=m.comments||{};
  m.favorites=m.favorites||{};m.deletedOwn=m.deletedOwn||{};
  if(!m.rippleSeen||typeof m.rippleSeen!=='object')m.rippleSeen={};
  if(typeof m.seenAt!=='number')m.seenAt=0;
  return s;
}
function saveStore(s,storage){
  try{(storage||global.localStorage).setItem(STORE_KEY,JSON.stringify(s));}catch(e){}
}
function toggleLike(postId,storage){
  var s=loadStore(storage),m=s.social.moments;
  m.likes[postId]=!m.likes[postId];
  if(!m.likes[postId])delete m.likes[postId];
  saveStore(s,storage);return !!m.likes[postId];
}
function toggleFavorite(postId,storage){
  var s=loadStore(storage),m=s.social.moments;
  m.favorites[postId]=!m.favorites[postId];
  if(!m.favorites[postId])delete m.favorites[postId];
  saveStore(s,storage);return !!m.favorites[postId];
}
/* 玩家留言／回覆某條留言；作者依個性回覆（前兩條），存檔保存。
   不給好感獎勵、不變任務，就是普通社交。 */
function addPlayerComment(post,text,replyTo,storage,opts){
  text=String(text||'').trim().slice(0,120);
  if(!text||!post||post.deleted)return null;
  opts=opts||{};
  var s=loadStore(storage),m=s.social.moments;
  var list=m.comments[post.id]=m.comments[post.id]||[];
  if(opts.quick&&list.some(function(c){
    return c.by==='player'&&c.quick===opts.quick;}))return null;
  var mine={by:'player',text:text,at:Date.now(),replyTo:replyTo||''};
  if(opts.quick)mine.quick=opts.quick;
  list.push(mine);
  var playerCount=list.filter(function(c){return c.by==='player';}).length;
  var artistReply=null;
  if(playerCount<=2&&!post.deleted){
    var voice=PEOPLE[post.author].voice;
    var line=opts.quick?quickReplyLine(post,opts.quick)
      :(playerCount===1&&post.reply)?post.reply
      :voice[hashStr(post.id+'|'+playerCount)%voice.length];
    artistReply={by:post.author,text:line,at:Date.now()+1,
      replyTo:'player',auto:true};
    list.push(artistReply);
  }
  saveStore(s,storage);
  return {mine:mine,artistReply:artistReply};
}
/* 預設留言一點送出；同則同選項重複點不重送（回 null） */
function addQuickComment(post,optionId,storage){
  var opt=quickRepliesFor(post).filter(function(o){
    return o.id===optionId;})[0];
  if(!opt)return null;
  return addPlayerComment(post,opt.label,'',storage,{quick:optionId});
}
function deleteOwnComment(postId,at,storage){
  var s=loadStore(storage),m=s.social.moments;
  var list=m.comments[postId]||[];
  m.comments[postId]=list.filter(function(c){
    return !(c.by==='player'&&c.at===at);});
  saveStore(s,storage);
}

/* ---------- 權限：好友／進度／好感 ---------- */
function readContext(storage){
  var ctx={chapter:1,affinity:{},combos:{},readChapter:-1};
  try{
    var g=JSON.parse((storage||global.localStorage)
      .getItem(MAIN_SAVE_KEY)||'null');
    if(g&&g.story&&g.story.unlocked)ctx.chapter=Math.max(ctx.chapter,g.story.unlocked);
    if(g&&g.members)MAIN4.forEach(function(id){
      if(g.members[id]&&typeof g.members[id].affinity==='number')
        ctx.affinity[id]=g.members[id].affinity;});
  }catch(e){}
  try{
    var sn=JSON.parse((storage||global.localStorage)
      .getItem('astra-storynew-progress-v1')||'null');
    var readIds=(sn&&Array.isArray(sn.read))?sn.read:[];
    readIds.forEach(function(id){
      var mm=String(id).match(/^ch(\d{1,2})$/);
      if(mm){var n=parseInt(mm[1],10);
        ctx.readChapter=Math.max(ctx.readChapter,n);
        ctx.chapter=Math.max(ctx.chapter,n);}});
  }catch(e){}
  var s=loadStore(storage);
  ctx.combos=s.combos||{};
  return ctx;
}
function canSee(post,ctx){
  if(post.deleted)return true; /* 只顯示刪除痕跡，無正文 */
  if(post.pin)return true; /* 作者置頂：首屏可見，不被好友門檻擋下 */
  if(post.vis==='public')return true;
  var isMain=MAIN4.indexOf(post.author)>=0;
  if(post.vis==='friends'){
    if(post.gate&&post.gate.chapter&&ctx.chapter<post.gate.chapter)return false;
    if(isMain)return true;
    return ctx.chapter>=3;
  }
  /* close */
  var gate=post.gate||{};
  if(isMain){
    var aff=ctx.affinity[post.author]||0;
    return aff>=(gate.affinity||60)||ctx.chapter>=(gate.chapter||7);
  }
  return ctx.chapter>=(gate.chapter||6);
}
function lockedReason(post){
  if(post.vis==='friends')return '僅公司好友可見・主線推進後開放';
  return '僅親近的人可見・關係更熟後開放';
}
function taipeiNowTime(){
  try{return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',
    hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());}
  catch(e){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes());}
}
/* 社交漣漪（Yoroll 融合提案）：玩家推進主線後，成員在動態裡自然
   反應「最近的變化」，只寫幕後日常與關係，不提劇情內容、不劇透、
   不點名玩家做了什麼選擇。里程碑只看已讀章號；首次解鎖日期存進
   social.moments.rippleSeen，之後日期固定、重入不重複、不每天刷新。
   生日/節日漣漪已由 dynamicPostsFor 處理，此處不重複。 */
var RIPPLES=[
  {id:'ripple-ch01',atChapter:1,author:'nova',time:'21:40',
   text:'最近宿舍的晚餐越來越熱鬧了！以前各吃各的，現在會等大家到齊才開動。這種感覺，我很喜歡！',
   likes:['viren','silas','noir'],
   comments:[['viren','等你洗完手，菜都涼了。'],
     ['nova','那是因為我剛練完舞嘛！','viren'],
     ['noir','……人到齊，再吃。']]},
  {id:'ripple-ch04',atChapter:4,author:'aquila1',time:'22:15',
   text:'最近在走廊常遇到後輩們一起討論排練，吵吵鬧鬧的，但眼神很認真。前輩能做的，就是在旁邊看著，偶爾遞一瓶水。',
   likes:['aquila3','nova','pegasus1'],
   comments:[['aquila3','水我放練習室門口了，記得拿。'],
     ['nova','謝謝前輩！我們會加油的！']]},
  {id:'ripple-ch08',atChapter:8,author:'pegasus3',time:'23:05',
   text:'最近錄音室的氣氛變了。以前大家各錄各的，現在會留下來聽別人唱完。聲音裡的呼吸，好像也跟著變穩了。',
   likes:['silas','viren','delphinus1'],
   comments:[['silas','留下來聽，是很好的習慣。'],
     ['viren','聽完別人的，才知道自己缺什麼。']]},
  {id:'ripple-ch12',atChapter:12,author:'viren',time:'23:52',
   text:'寫了一首新的。不是為了證明什麼，就是想把這段日子寫下來。四個人，一間練習室，歌還沒寫完，人先齊了。',
   likes:['silas','nova','noir','aquila1'],
   comments:[['nova','我先聽為敬！'],
     ['silas','副歌留一口氣，我幫你收。'],
     ['noir','……寫完，叫我。']]}
];
function ripplePosts(ctx,today,seenMap){
  ctx=ctx||{};seenMap=seenMap||{};
  var read=(typeof ctx.readChapter==='number')?ctx.readChapter:-1;
  return RIPPLES.filter(function(r){return read>=r.atChapter;})
    .map(function(r){
      return {id:r.id,author:r.author,vis:'friends',
        date:seenMap[r.id]||today,day:0,time:r.time,text:r.text,
        imgs:[],likes:r.likes.slice(),
        comments:r.comments.map(function(c){return c.slice();}),
        loc:'',gate:null,reply:'',tag:'',dynamic:true,ripple:true};});
}
/* 首次解鎖的漣漪把日期固定下來（只寫 social.moments.rippleSeen） */
function syncRippleSeen(ctx,today,storage){
  var s=loadStore(storage),m=s.social.moments,changed=false;
  ripplePosts(ctx,today,m.rippleSeen).forEach(function(p){
    if(!m.rippleSeen[p.id]){m.rippleSeen[p.id]=today;changed=true;}});
  if(changed)saveStore(s,storage);
  return m.rippleSeen;
}
/* 今日新動態/未讀：只算今日動態與漣漪（靜態貼文日期相對移動，
   不算未讀，避免每天假新）。seenAt 為上次打開時間；不推播、不擾民，
   入口徽章由打包者接 unreadCount，動態頁內顯示「新」標記。 */
function postTimestamp(p){
  var t=new Date(p.date+'T'+p.time+':00+08:00').getTime();
  return isNaN(t)?0:t;
}
function isNewPost(p,prevSeenAt,today){
  return !!(p&&(p.dynamic||p.ripple)&&p.date===today&&
    postTimestamp(p)>(prevSeenAt||0));
}
function unreadCount(today,nowTime,storage){
  today=today||taipeiToday();nowTime=nowTime||taipeiNowTime();
  var ctx=readContext(storage);
  var seenAt=loadStore(storage).social.moments.seenAt||0;
  return allPosts(today,nowTime,ctx,
      loadStore(storage).social.moments.rippleSeen)
    .filter(function(p){
      return canSee(p,ctx)&&isNewPost(p,seenAt,today);}).length;
}
function allPosts(today,nowTime,ctx,rippleSeen){
  today=today||taipeiToday();
  nowTime=nowTime||taipeiNowTime();
  var out=POSTS.map(function(p){
    var c={};for(var k in p)c[k]=p[k];
    c.date=addDays(today,-((p.day||0)+1));return c;});
  for(var i=0;i<14;i++){
    dynamicPostsFor(addDays(today,-i)).forEach(function(p){
      /* 今日動態到發文時間才出現，隨遊戲時間自然更新；歷史不消失 */
      if(i===0&&p.time>nowTime)return;
      out.push(p);});
  }
  if(ctx)ripplePosts(ctx,today,rippleSeen).forEach(function(p){
    if(p.date===today&&p.time>nowTime)return;
    if(p.date<addDays(today,-14))return;
    out.push(p);});
  /* 去重（id 固定，重入不重複）並依日期時間新到舊 */
  var seen={},uniq=[];
  out.forEach(function(p){if(!seen[p.id]){seen[p.id]=1;uniq.push(p);}});
  uniq.sort(function(a,b){
    if(!!a.pin!==!!b.pin)return a.pin?-1:1;
    var ka=a.date+' '+a.time,kb=b.date+' '+b.time;
    return ka<kb?1:ka>kb?-1:0;});
  return uniq;
}
function validate(){
  var errs=[],count={};
  POSTS.forEach(function(p){
    count[p.author]=(count[p.author]||0)+1;
    if(!PEOPLE[p.author])errs.push('unknown-author:'+p.id);
    p.likes.forEach(function(id){if(!PEOPLE[id])errs.push('like:'+p.id+':'+id);});
    p.comments.forEach(function(c){if(!PEOPLE[c[0]])errs.push('comment:'+p.id+':'+c[0]);});
    p.imgs.forEach(function(g){
      if(['daily','cg','card','promo','scene'].indexOf(g.cat)<0)
        errs.push('imgcat:'+p.id+':'+g.cat);});
  });
  Object.keys(PEOPLE).forEach(function(id){
    if(!count[id])errs.push('no-posts:'+id);
    if(!HABITS[id])errs.push('no-habit:'+id);
    if(!DAILY_LINES[id]||DAILY_LINES[id].length<6)errs.push('no-lines:'+id);
  });
  return errs;
}

/* ---------- 介面：私人空間溫暖生活感，時間軸不是卡片堆疊 ---------- */
var CAT_LABEL={daily:'生活照',cg:'劇情CG',card:'卡面',promo:'宣傳圖',scene:'場景圖'};
var VIS_LABEL={public:'營業公開・粉絲也看得到',friends:'好友可見・只有公司好友',close:'親近可見・只有親近的人'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var AVATAR_LOCAL={viren:'assets/group/avatar-viren.jpg',
  silas:'assets/group/avatar-silas.jpg',
  nova:'assets/group/avatar-nova.jpg',
  noir:'assets/group/avatar-noir.jpg',
  aquila1:'assets/group/avatar-aquila1.jpg',
  aquila2:'assets/group/avatar-aquila2.jpg',
  aquila3:'assets/group/avatar-aquila3.jpg',
  aquila4:'assets/group/avatar-aquila4.jpg',
  aquila5:'assets/group/avatar-aquila5.jpg',
  aquila6:'assets/group/avatar-aquila6.jpg',
  aquila7:'assets/group/avatar-aquila7.jpg',
  aquila8:'assets/group/avatar-aquila8.jpg',
  aquila9:'assets/group/avatar-aquila9.jpg',
  aquila10:'assets/group/avatar-aquila10.jpg',
  pegasus1:'assets/group/avatar-pegasus1.jpg',
  pegasus2:'assets/group/avatar-pegasus2.jpg',
  pegasus3:'assets/group/avatar-pegasus3.jpg',
  pegasus4:'assets/group/avatar-pegasus4.jpg',
  delphinus1:'assets/group/avatar-delphinus1.jpg',
  delphinus2:'assets/group/avatar-delphinus2.jpg',
  delphinus3:'assets/group/avatar-delphinus3.jpg',
  delphinus4:'assets/group/avatar-delphinus4.jpg',
  delphinus5:'assets/group/avatar-delphinus5.jpg'};
/* avatar-ae：512自裁大頭本機優先（含沈蘭/蘇美琴自裁） */
function avatarFor(id){
  /* 本機已核准圖優先（候選包自帶）；無本機圖者沿用既有 avatarFor 遠端路徑 */
  return AVATAR_LOCAL[id]||
    ('assets/group/avatar-'+id+'.jpg');
}
var CSS=[
'.mom-overlay{position:fixed;inset:0;z-index:95;background:#171126;display:flex;justify-content:center}',
/* 2027-01-02 蓮指右邊露出主頁：全域 dialog 規則（[role=dialog]＋8 個
   :not(#id)，max-width:430px/92vw＋margin:44px 0 24px）把 overlay 壓成
   左側窄欄。選擇器累計 ID 權重壓過基底，overlay 與 sheet 真滿版
   全寬全高，不露底層主頁與頂部列；內容欄置中不拉伸。 */
'html body div.mom-overlay[role="dialog"]:not(#astra-main-home):not(#astra-chat):not(#astra-ach-card):not(#astra-onboard):not(#astra-staff-guide):not(#astra-chapter-done):not(#astra-badge-modal):not(#astra-report-modal):not(#astra-lock-modal){position:fixed!important;top:0!important;left:0!important;right:0!important;bottom:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-sizing:border-box!important;z-index:2147482300!important}',
'html body div.mom-overlay[role="dialog"] .mom-sheet{width:100%!important;max-width:none!important;height:100dvh!important;margin:0!important;border:0!important;border-radius:0!important}',
'.mom-sheet{width:100%;max-width:none;height:100dvh;box-sizing:border-box;overflow-y:auto;scroll-padding-top:3.4rem;padding-bottom:calc(84px + env(safe-area-inset-bottom,0px));scroll-padding-bottom:calc(84px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(28,19,34,.62),rgba(24,17,30,.76) 240px,rgba(20,14,26,.86)),url(assets/daily/group-daily-rooftop.jpg) center top/cover fixed;background-color:#1d1520;color:#f4eedd;font-family:inherit;-webkit-overflow-scrolling:touch}',
'.mom-sheet .mom-post,.mom-sheet .mom-profile,.mom-sheet .mom-today{max-width:640px;margin-left:auto;margin-right:auto;box-sizing:border-box}',
'.mom-sheet .mom-tabs,.mom-sheet .mom-people,.mom-sheet .mom-sched{padding-left:max(1rem,calc((100% - 640px)/2));padding-right:max(1rem,calc((100% - 640px)/2))}',
'.mom-sheet .mom-head{left:max(1rem,calc((100% - 640px)/2));right:max(1rem,calc((100% - 640px)/2))}',
'html body div.mom-overlay[role="dialog"] .mom-cover img{width:100%!important;max-width:none!important;height:100%!important;object-fit:cover!important}',
'.mom-cover{position:relative;height:96px;overflow:hidden}',
'.mom-cover img{width:100%;height:100%;object-fit:cover;display:block}',
'.mom-cover:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 30%,rgba(23,17,38,.92))}',
'.mom-head{position:absolute;left:1rem;right:1rem;bottom:.7rem;z-index:1;display:flex;align-items:flex-end;gap:.7rem}',
'.mom-head h3{margin:0;font-size:1.5rem;letter-spacing:.06em;color:#fff7e6}',
'.mom-head p{margin:.2rem 0 0;font-size:.82rem;color:#e8dcc0}',
'.mom-close{margin-left:auto;flex:none;width:2.6rem;height:2.6rem;border-radius:999px;border:1px solid rgba(244,238,221,.5);background:rgba(23,17,38,.65);color:#fff7e6;font-size:1.05rem;cursor:pointer}',
'.mom-sched{display:flex;gap:.5rem;overflow-x:auto;padding:.45rem 1rem .1rem;scrollbar-width:none}',
'.mom-sched span{flex:none;font-size:.76rem;color:#e8dcc0;background:rgba(232,196,118,.14);border:1px solid rgba(232,196,118,.35);border-radius:999px;padding:.32rem .7rem}',
'.mom-tabs{display:flex;gap:.45rem;overflow-x:auto;padding:.45rem 1rem;scrollbar-width:none;position:sticky;top:0;background:rgba(30,21,36,.88);backdrop-filter:blur(8px);z-index:2}',
'.mom-tabs button{flex:none;border:1px solid rgba(196,167,255,.4);background:transparent;color:#cfc7ea;border-radius:999px;padding:.5rem .95rem;font:inherit;font-size:.85rem;font-weight:800;cursor:pointer;min-height:2.35rem}',
'.mom-tabs button[aria-selected="true"]{background:#e8c476;color:#2a1a05;border-color:#e8c476}',
'.mom-people{display:flex;gap:.65rem;overflow-x:auto;padding:.1rem 1rem .5rem;scrollbar-width:none}',
'.mom-person{flex:none;width:3.6rem;background:none;border:0;color:#e8dcc0;font:inherit;font-size:.72rem;cursor:pointer;padding:0;text-align:center}',
'.mom-person img{width:2.7rem;height:2.7rem;border-radius:999px;object-fit:cover;border:2px solid rgba(232,196,118,.55);background:#2a2044;display:block;margin:0 auto .25rem}',
'.mom-post{display:flex;gap:.75rem;padding:.8rem 1rem;scroll-margin-top:3.4rem;border-top:1px solid rgba(244,238,221,.12);content-visibility:auto;contain-intrinsic-size:auto 320px}',
'.mom-ava{width:2.9rem;height:2.9rem;border-radius:999px;flex:none;background:#2a2044;cursor:pointer;border:0;padding:0;overflow:hidden}',
'.mom-ava img{width:100%;height:100%;object-fit:cover;display:block;border-radius:999px}',
'.mom-main{flex:1;min-width:0}',
'.mom-name{background:none;border:0;color:#ffe9b8;font:inherit;font-weight:900;font-size:.98rem;cursor:pointer;padding:0;text-align:left}',
'.mom-meta{font-size:.74rem;color:#b9aed6;margin-top:.12rem}',
'.mom-badge{display:inline-block;margin-left:.4rem;padding:.05rem .45rem;border-radius:999px;font-size:.68rem;font-weight:900;background:rgba(196,167,255,.2);color:#d9c8ff;border:1px solid rgba(196,167,255,.4);vertical-align:middle}',
'.mom-badge.pub{background:rgba(232,196,118,.22);color:#ffe9b8;border-color:rgba(232,196,118,.55)}',
'.mom-text{margin:.5rem 0 0;line-height:1.62;font-size:.95rem;color:#f4eedd;white-space:pre-wrap;word-break:break-word}',
'.mom-imgs{display:grid;gap:.4rem;margin-top:.65rem;max-width:430px}',
'.mom-imgs.n1{grid-template-columns:minmax(0,300px)}.mom-imgs.n2{grid-template-columns:1fr 1fr}',
'.mom-imgs.n3,.mom-imgs.n4{grid-template-columns:1fr 1fr}',
'.mom-fig{margin:0;position:relative;border-radius:.7rem;overflow:hidden;background:#0d0a1c}',
'.mom-fig img{width:100%;height:100%;aspect-ratio:4/5;object-fit:cover;display:block;cursor:zoom-in}',
'.mom-imgs.n1 .mom-fig img{aspect-ratio:4/5;max-height:375px;object-fit:cover;object-position:50% 20%;background:#0d0a1c}',
'.mom-imgs.n1.wide{grid-template-columns:minmax(0,430px)}',
'.mom-imgs.n1.wide .mom-fig img{aspect-ratio:auto;height:auto;max-height:none;object-fit:contain}',
'.mom-fig figcaption{position:absolute;left:.4rem;bottom:.4rem;font-size:.66rem;font-weight:900;color:#fff7e6;background:rgba(23,17,38,.72);border-radius:999px;padding:.12rem .5rem}',
'.mom-likes{margin-top:.65rem;font-size:.8rem;color:#e8c476;line-height:1.6}',
'.mom-comments{margin-top:.55rem;background:rgba(244,238,221,.07);border-radius:.7rem;padding:.55rem .75rem}',
'.mom-comment{font-size:.86rem;line-height:1.6;color:#e9e2f5;padding:.18rem 0;word-break:break-word}',
'.mom-comment b{color:#ffe9b8}.mom-comment .to{color:#b9aed6}',
'.mom-comment button{background:none;border:0;color:#b9aed6;font:inherit;font-size:.74rem;cursor:pointer;padding:.15rem .3rem}',
'.mom-actions{display:flex;gap:.5rem;margin-top:.65rem;flex-wrap:wrap}',
'.mom-actions button{border:1px solid rgba(196,167,255,.4);background:transparent;color:#d9c8ff;border-radius:999px;padding:.45rem .9rem;font:inherit;font-size:.83rem;font-weight:800;cursor:pointer;min-height:2.5rem}',
'.mom-actions button[aria-pressed="true"]{background:rgba(232,196,118,.25);color:#ffe9b8;border-color:#e8c476}',
'.mom-quick{display:flex;gap:.45rem;margin-top:.6rem;flex-wrap:wrap}',
'.mom-quick button{border:1px solid rgba(232,196,118,.5);background:rgba(232,196,118,.12);color:#ffe9b8;border-radius:999px;padding:.45rem .85rem;font:inherit;font-size:.83rem;font-weight:800;cursor:pointer;min-height:2.5rem}',
'.mom-badge.new{background:#e8c476;color:#2a1a05;border-color:#e8c476}',
'.mom-today{padding:.45rem 1rem 0;font-size:.85rem;color:#ffe9b8;font-weight:800}',
'.mom-inputrow{display:flex;gap:.5rem;margin-top:.6rem}',
'.mom-input{flex:1;min-width:0;box-sizing:border-box;border-radius:.8rem;border:1px solid rgba(196,167,255,.45);background:rgba(13,10,28,.85);color:#f4eedd;padding:.65rem .8rem;font:inherit;font-size:.92rem}',
'.mom-send{flex:none;border:0;border-radius:.8rem;background:#e8c476;color:#2a1a05;font:inherit;font-weight:900;padding:.65rem 1rem;cursor:pointer;min-height:2.6rem}',
'.mom-locked{color:#b9aed6;font-size:.88rem;line-height:1.65;margin:.5rem 0 0}',
'.mom-deleted{color:#8f86b8;font-size:.86rem;font-style:italic;margin:.5rem 0 0}',
'.mom-more{display:block;margin:1rem auto 2rem;border:1px solid rgba(232,196,118,.55);background:transparent;color:#ffe9b8;border-radius:999px;padding:.7rem 1.6rem;font:inherit;font-weight:900;cursor:pointer;min-height:2.8rem}',
'.mom-profile{padding:1rem;border-top:1px solid rgba(244,238,221,.12)}',
'.mom-profile p{line-height:1.7;color:#e9e2f5;font-size:.9rem;margin:.35rem 0}',
'.mom-back{margin:.8rem 1rem 0;border:1px solid rgba(196,167,255,.45);background:transparent;color:#d9c8ff;border-radius:999px;padding:.5rem 1rem;font:inherit;font-weight:800;cursor:pointer;min-height:2.6rem}',
'.mom-lightbox{position:fixed;inset:0;z-index:99;background:rgba(5,3,12,.94);display:flex;align-items:center;justify-content:center;cursor:zoom-out}',
'.mom-lightbox img{max-width:96vw;max-height:92dvh;object-fit:contain}',
'@media (prefers-reduced-motion:reduce){.mom-overlay *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}',
'.mom-sheet button:focus-visible,.mom-sheet input:focus-visible{outline:2px solid #e8c476;outline-offset:2px}'
].join('\n');

var overlay=null,state={tab:'all',person:null,limit:30,replyTo:{},prevSeenAt:0};
function closeMoments(){if(overlay){overlay.remove();overlay=null;}}
function fmtDate(ds,today){
  if(ds===today)return '今天';
  if(ds===addDays(today,-1))return '昨天';
  return ds.slice(5).replace('-','/');
}
function openMoments(){
  if(typeof document==='undefined')return null;
  closeMoments();
  if(!document.getElementById('astra-moments-css')){
    var st=document.createElement('style');st.id='astra-moments-css';
    st.textContent=CSS;document.head.appendChild(st);
  }
  overlay=document.createElement('div');
  overlay.className='mom-overlay';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','私人動態');
  document.body.appendChild(overlay);
  var before=loadStore();
  state={tab:'all',person:null,limit:30,replyTo:{},
    prevSeenAt:before.social.moments.seenAt||0};
  syncRippleSeen(readContext(),taipeiToday());
  render();
  var s=loadStore();s.social.moments.seenAt=Date.now();saveStore(s);
  return overlay;
}
function scheduleStrip(){
  try{
    var b=global.__astraChatBridge;
    if(b&&b.allSchedules){
      var list=b.allSchedules().filter(function(p){
        return MAIN4.indexOf(p.internalId)>=0;});
      if(list.length)return '<div class="mom-sched" aria-label="今日行程">'+
        list.map(function(p){return '<span>'+esc(p.displayName)+'・'+
          esc(p.activity)+'</span>';}).join('')+'</div>';
    }
  }catch(e){}
  return '';
}
function render(){
  if(!overlay)return;
  var today=taipeiToday(),ctx=readContext(),store=loadStore();
  var m=store.social.moments;
  var all=allPosts(today,null,ctx,m.rippleSeen);
  var newCount=all.filter(function(p){
    return canSee(p,ctx)&&isNewPost(p,state.prevSeenAt,today);}).length;
  var posts=all;
  if(state.person)posts=posts.filter(function(p){return p.author===state.person;});
  else if(state.tab==='public')posts=posts.filter(function(p){return p.vis==='public';});
  else if(state.tab==='fav')posts=posts.filter(function(p){return m.favorites[p.id];});
  else if(['ASTRA:INK','Aquila','Pegasus','Delphinus'].indexOf(state.tab)>=0)
    posts=posts.filter(function(p){return PEOPLE[p.author].group===state.tab;});
  var total=posts.length,shown=posts.slice(0,state.limit);
  var tabs=[['all','全部'],['ASTRA:INK','ASTRA:INK'],['Aquila','Aquila'],
    ['Pegasus','Pegasus'],['Delphinus','Delphinus'],['public','公開營業'],
    ['fav','我的收藏']];
  var personHead='';
  if(state.person){
    var pp=PEOPLE[state.person];
    personHead='<button type="button" class="mom-back" data-act="back">← 回動態牆</button>'+
      '<div class="mom-profile"><b style="color:#ffe9b8;font-size:1.1rem">'+
      esc(pp.name)+'</b> <span class="mom-badge">'+esc(pp.group)+'・'+esc(pp.role)+'</span>'+
      '<p>「'+esc(pp.sign)+'」</p></div>';
  }
  var playerPosts='';
  if(!state.person&&state.tab==='all'&&store.social.playerPosts.length){
    playerPosts=store.social.playerPosts.slice(0,3).map(function(p){
      return '<article class="mom-post"><div class="mom-main">'+
        '<b style="color:#ffe9b8">你分享的照片</b>'+
        '<div class="mom-meta">ARK STUDIO 方舟攝影棚</div>'+
        '<p class="mom-text">'+esc(p.text||'')+'</p></div></article>';}).join('');
  }
  overlay.innerHTML='<div class="mom-sheet">'+
    '<div class="mom-cover"><img src="assets/daily/group-daily-rooftop.jpg" alt="">'+
    '<div class="mom-head"><div><h3>私人動態</h3>'+
    '</div>'+
    '<button type="button" class="mom-close" data-act="close" aria-label="關閉">✕</button></div></div>'+
    scheduleStrip()+
    (newCount>0&&!state.person?'<div class="mom-today">今天有 '+newCount+' 則新動態</div>':'')+
    (state.person?personHead:
      '<div class="mom-tabs" role="tablist">'+tabs.map(function(t){
        return '<button type="button" role="tab" data-tab="'+t[0]+
          '" aria-selected="'+(state.tab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div>'+
      '<div class="mom-people">'+Object.keys(PEOPLE).map(function(id){
        return '<button type="button" class="mom-person" data-person="'+id+
          '" aria-label="看'+esc(PEOPLE[id].name)+'的動態"><img src="'+
          avatarFor(id)+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'+
          esc(PEOPLE[id].name)+'</button>';}).join('')+'</div>')+
    playerPosts+
    shown.map(function(p){return postHtml(p,today,ctx,m);}).join('')+
    (total>state.limit?'<button type="button" class="mom-more" data-act="more">載入更多（還有 '+(total-state.limit)+' 則）</button>':'')+
    (total===0?'<p class="mom-locked" style="padding:1rem">這裡還沒有動態。去別的團看看，或收藏幾則喜歡的。</p>':'')+
    '<div style="height:2rem"></div></div>';
  bind(posts);
}
function postHtml(p,today,ctx,m){
  var who=PEOPLE[p.author],seen=canSee(p,ctx);
  var head='<button type="button" class="mom-ava" data-person="'+p.author+
    '" aria-label="看'+esc(who.name)+'的動態"><img src="'+avatarFor(p.author)+'" alt="" loading="lazy"></button>'+
    '<div class="mom-main"><button type="button" class="mom-name" data-person="'+
    p.author+'">'+esc(who.name)+'</button>'+
    '<span class="mom-badge'+(p.vis==='public'?' pub':'')+'">'+VIS_LABEL[p.vis]+'</span>'+
    (p.pin&&!p.deleted?'<span class="mom-badge pub">置頂</span>':'')+
    (p.tag&&!p.deleted?'<span class="mom-badge">'+esc(p.tag)+'</span>':'')+
    (isNewPost(p,state.prevSeenAt,today)?'<span class="mom-badge new">新</span>':'')+
    '<div class="mom-meta">'+esc(who.group)+'・'+esc(who.role)+'・'+
    fmtDate(p.date,today)+' '+esc(p.time)+
    (p.loc&&!p.deleted?'・'+esc(p.loc):'')+'</div>';
  if(p.deleted){
    return '<article class="mom-post" data-post="'+p.id+'">'+head+
      '<p class="mom-deleted">這條動態已被刪除。</p></div></article>';
  }
  if(!seen){
    return '<article class="mom-post" data-post="'+p.id+'">'+head+
      '<p class="mom-locked">🔒 '+lockedReason(p)+'</p></div></article>';
  }
  var liked=!!m.likes[p.id],fav=!!m.favorites[p.id];
  var likeNames=p.likes.map(function(id){return PEOPLE[id].name;});
  if(liked)likeNames.push('你');
  var myComments=m.comments[p.id]||[];
  var comments=p.comments.map(function(c){
    return {by:c[0],text:c[1],replyTo:c[2]||''};}).concat(myComments);
  var imgs='';
  if(p.imgs.length){
    imgs='<div class="mom-imgs n'+Math.min(4,p.imgs.length)+(p.wide?' wide':'')+'">'+
      p.imgs.slice(0,4).map(function(g){
        return '<figure class="mom-fig"><img src="'+esc(g.src)+'" alt="'+
          esc(who.name)+'的'+CAT_LABEL[g.cat]+'" loading="lazy" decoding="async" data-zoom="'+esc(g.src)+'">'+
          '<figcaption>'+CAT_LABEL[g.cat]+'</figcaption></figure>';}).join('')+'</div>';
  }
  var replyTo=state.replyTo[p.id]||'';
  return '<article class="mom-post" data-post="'+p.id+'">'+head+
    '<p class="mom-text">'+esc(p.text)+'</p>'+imgs+
    (likeNames.length?'<div class="mom-likes">♥ '+esc(likeNames.join('、'))+'</div>':'')+
    (comments.length?'<div class="mom-comments">'+comments.map(function(c){
      var name=c.by==='player'?'你':PEOPLE[c.by].name;
      var to=c.replyTo?(' <span class="to">回覆 '+
        esc(c.replyTo==='player'?'你':(PEOPLE[c.replyTo]?PEOPLE[c.replyTo].name:c.replyTo))+'</span>'):'';
      return '<div class="mom-comment"><b>'+esc(name)+'</b>'+to+'：'+esc(c.text)+
        (c.by!=='player'?' <button type="button" data-reply="'+p.id+'|'+c.by+'">回覆</button>':'')+
        (c.by==='player'&&c.at?' <button type="button" data-delcomment="'+p.id+'|'+c.at+'">刪除</button>':'')+
        '</div>';}).join('')+'</div>':'')+
    '<div class="mom-actions">'+
    '<button type="button" data-like="'+p.id+'" aria-pressed="'+liked+'">'+(liked?'♥ 已按讚':'♡ 按讚')+'</button>'+
    '<button type="button" data-fav="'+p.id+'" aria-pressed="'+fav+'">'+(fav?'★ 已收藏':'☆ 收藏')+'</button></div>'+
    '<div class="mom-quick" aria-label="預設留言">'+
    quickRepliesFor(p).map(function(o){
      var used=(m.comments[p.id]||[]).some(function(c){
        return c.by==='player'&&c.quick===o.id;});
      return '<button type="button" data-quick="'+p.id+'|'+o.id+'"'+
        (used?' disabled aria-disabled="true" style="opacity:.45"':'')+'>'+
        esc(o.label)+'</button>';}).join('')+'</div>'+
    '<div class="mom-inputrow"><input class="mom-input" data-input="'+p.id+
    '" maxlength="120" placeholder="'+(replyTo?('回覆 '+esc(PEOPLE[replyTo].name)+'…'):('留言給'+esc(who.name)+'…'))+
    '" aria-label="留言給'+esc(who.name)+'">'+
    '<button type="button" class="mom-send" data-send="'+p.id+'">送出</button></div>'+
    '</div></article>';
}
function bind(posts){
  var byId={};posts.forEach(function(p){byId[p.id]=p;});
  overlay.querySelector('[data-act="close"]').addEventListener('click',closeMoments);
  overlay.addEventListener('click',function(ev){
    if(ev.target===overlay)closeMoments();});
  overlay.querySelectorAll('[data-tab]').forEach(function(b){
    b.addEventListener('click',function(){
      state.tab=b.getAttribute('data-tab');state.limit=30;render();
      overlay.querySelector('.mom-sheet').scrollTop=0;});});
  overlay.querySelectorAll('[data-person]').forEach(function(b){
    b.addEventListener('click',function(){
      state.person=b.getAttribute('data-person');state.limit=30;render();
      overlay.querySelector('.mom-sheet').scrollTop=0;});});
  var back=overlay.querySelector('[data-act="back"]');
  if(back)back.addEventListener('click',function(){
    state.person=null;render();});
  var more=overlay.querySelector('[data-act="more"]');
  if(more)more.addEventListener('click',function(){
    state.limit+=30;render();});
  overlay.querySelectorAll('[data-like]').forEach(function(b){
    b.addEventListener('click',function(){
      toggleLike(b.getAttribute('data-like'));renderKeepScroll();});});
  overlay.querySelectorAll('[data-fav]').forEach(function(b){
    b.addEventListener('click',function(){
      toggleFavorite(b.getAttribute('data-fav'));renderKeepScroll();});});
  overlay.querySelectorAll('[data-reply]').forEach(function(b){
    b.addEventListener('click',function(){
      var parts=b.getAttribute('data-reply').split('|');
      state.replyTo[parts[0]]=parts[1];renderKeepScroll();
      var inp=overlay.querySelector('[data-input="'+parts[0]+'"]');
      if(inp)inp.focus();});});
  overlay.querySelectorAll('[data-delcomment]').forEach(function(b){
    b.addEventListener('click',function(){
      var parts=b.getAttribute('data-delcomment').split('|');
      deleteOwnComment(parts[0],Number(parts[1]));renderKeepScroll();});});
  overlay.querySelectorAll('[data-quick]').forEach(function(b){
    b.addEventListener('click',function(){
      var parts=b.getAttribute('data-quick').split('|');
      if(addQuickComment(byId[parts[0]],parts[1]))renderKeepScroll();});});
  overlay.querySelectorAll('[data-send]').forEach(function(b){
    b.addEventListener('click',function(){
      var id=b.getAttribute('data-send');
      var inp=overlay.querySelector('[data-input="'+id+'"]');
      if(!inp||!inp.value.trim())return;
      addPlayerComment(byId[id],inp.value,state.replyTo[id]||'');
      delete state.replyTo[id];renderKeepScroll();});});
  overlay.querySelectorAll('[data-input]').forEach(function(inp){
    inp.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'){
        var id=inp.getAttribute('data-input');
        if(!inp.value.trim())return;
        addPlayerComment(byId[id],inp.value,state.replyTo[id]||'');
        delete state.replyTo[id];renderKeepScroll();}});});
  overlay.querySelectorAll('[data-zoom]').forEach(function(img){
    img.addEventListener('click',function(){
      var lb=document.createElement('div');lb.className='mom-lightbox';
      lb.innerHTML='<img src="'+esc(img.getAttribute('data-zoom'))+'" alt="">';
      lb.addEventListener('click',function(){lb.remove();});
      document.body.appendChild(lb);});});
}
function renderKeepScroll(){
  var sheet=overlay&&overlay.querySelector('.mom-sheet');
  var top=sheet?sheet.scrollTop:0;
  render();
  sheet=overlay&&overlay.querySelector('.mom-sheet');
  if(sheet)sheet.scrollTop=top;
}

var api={PEOPLE:PEOPLE,HABITS:HABITS,POSTS:POSTS,IMAGE_NEEDS:IMAGE_NEEDS,
  BIRTHDAYS:BIRTHDAYS,DAILY_LINES:DAILY_LINES,allPosts:allPosts,
  dynamicPostsFor:dynamicPostsFor,canSee:canSee,readContext:readContext,
  loadStore:loadStore,toggleLike:toggleLike,toggleFavorite:toggleFavorite,
  addPlayerComment:addPlayerComment,addQuickComment:addQuickComment,
  quickRepliesFor:quickRepliesFor,quickReplyLine:quickReplyLine,
  QUICK_REPLIES:QUICK_REPLIES,QUICK_REPLIES_PUBLIC:QUICK_REPLIES_PUBLIC,
  RIPPLES:RIPPLES,ripplePosts:ripplePosts,syncRippleSeen:syncRippleSeen,
  isNewPost:isNewPost,unreadCount:unreadCount,
  deleteOwnComment:deleteOwnComment,
  validate:validate,open:openMoments,close:closeMoments,
  taipeiToday:taipeiToday};
global.AstraMoments=api;
/* 擴充既有入口：hub「跨團社交」與 __astraMemberGames.openSocial
   改開私人動態，舊 openSocial 保留作 fallback（index 委派判斷）。 */
if(global.__astraMemberGames)
  global.__astraMemberGames.openMoments=openMoments;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
