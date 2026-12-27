/* ASTRA:INK 卡 registry（2026-12-22 萃取產生，勿手改數字）
   產生器：deploy/security-v3-20261221/extract-card-registry.mjs
   來源：astra-main-bundle.js 現行卡表/卡池窗口。後端 seed 同源：
   deploy/security-v3-20261221/11-seed-card-registry.sql（全停用）。
   限定團卡 ART-20261221-02 檔期未批准：pendingLimited 只登記、
   不進任何池、不進玩家展示（總表 D3，批准後另批）。 */
(function (global) {
'use strict';
var REGISTRY = {
 "version": "2026-12-22",
 "source": "astra-main-bundle.js gu/b1 萃取（extract-card-registry.mjs）",
 "memberMap": {
  "viren": "lujin",
  "silas": "baiyuche",
  "nova": "xiayaoan",
  "noir": "shenluheng",
  "group": "group"
 },
 "pools": [
  {
   "poolId": "christmas",
   "label": "雪國星鈴夜",
   "kind": "聖誕限定",
   "windowStart": "12-01",
   "windowEnd": "12-26",
   "windowLabel": "12/1–12/26",
   "costSingle": 100,
   "costTen": 1000,
   "ssrBp": 300,
   "srBp": 1700,
   "pitySsr": 50,
   "enabled": false,
   "cardCount": 15,
   "byRarity": {
    "SSR": 9,
    "SR": 4,
    "R": 2
   }
  },
  {
   "poolId": "gufeng",
   "label": "月下江湖",
   "kind": "古風限定",
   "windowStart": "01-01",
   "windowEnd": "12-31",
   "windowLabel": "全年開放",
   "costSingle": 100,
   "costTen": 1000,
   "ssrBp": 300,
   "srBp": 9700,
   "pitySsr": 50,
   "enabled": false,
   "cardCount": 10,
   "byRarity": {
    "SSR": 2,
    "SR": 8,
    "R": 0
   }
  },
  {
   "poolId": "newyear",
   "label": "零點星軌",
   "kind": "跨年限定",
   "windowStart": "12-27",
   "windowEnd": "01-03",
   "windowLabel": "12/27–1/3",
   "costSingle": 100,
   "costTen": 1000,
   "ssrBp": 300,
   "srBp": 1700,
   "pitySsr": 50,
   "enabled": false,
   "cardCount": 9,
   "byRarity": {
    "SSR": 4,
    "SR": 1,
    "R": 4
   }
  },
  {
   "poolId": "standard",
   "label": "初軌星圖",
   "kind": "常駐池",
   "windowStart": "01-01",
   "windowEnd": "12-31",
   "windowLabel": "全年開放",
   "costSingle": 100,
   "costTen": 1000,
   "ssrBp": 300,
   "srBp": 1700,
   "pitySsr": 50,
   "enabled": false,
   "cardCount": 119,
   "byRarity": {
    "SSR": 27,
    "SR": 73,
    "R": 19
   }
  },
  {
   "poolId": "wide",
   "label": "星幕橫軌",
   "kind": "橫向卡・常駐池",
   "windowStart": "01-01",
   "windowEnd": "12-31",
   "windowLabel": "全年開放",
   "costSingle": 100,
   "costTen": 1000,
   "ssrBp": 300,
   "srBp": 1700,
   "pitySsr": 50,
   "enabled": false,
   "cardCount": 11,
   "byRarity": {
    "SSR": 3,
    "SR": 3,
    "R": 5
   }
  }
 ],
 "emptyPoolsNotSeeded": [
  "summer",
  "valentine"
 ],
 "cards": [
  {
   "cardId": "ssr-viren-velvet",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-lunar",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-nova-shine",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-crown",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-group-orbit",
   "rarity": "SSR",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "sr-viren-main",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-silas-main",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-main",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-main",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-viren-rain-cat",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-silas-snow-tea",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-strawberry",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-jazz-cat",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-group-rooftop",
   "rarity": "SR",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "sr-group-meeting",
   "rarity": "SR",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "r-viren-chibi",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-silas-chibi",
   "rarity": "R",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-nova-chibi",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-noir-chibi",
   "rarity": "R",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "r-viren-coffee",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-silas-meeting",
   "rarity": "R",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-nova-practice",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-noir-backstage",
   "rarity": "R",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "r-group-chibi-stage",
   "rarity": "R",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "r-group-chibi-dorm",
   "rarity": "R",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "r-group-convenience",
   "rarity": "R",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "r-group-amusement",
   "rarity": "R",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "ssr-xmas-viren",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "christmas",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-xmas-silas",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "christmas",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-xmas-nova",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-xmas-noir",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "christmas",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-nova-sakura-hanfu",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-beach-reach",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-nova-hanfu-window",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-beach-sunset",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-nova-palace",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-hanfu-bunny",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-nova-shopping",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-cafe-cake",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-nova-pajama-game",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-bowling",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-nightmarket",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-nova-bookstore",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-nova-park-headphones",
   "rarity": "R",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-nova-xmas-gift",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-xmas-tree",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-pajama-switch",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-xmas-fireplace",
   "rarity": "R",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-nova-xmas-mage",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-xmas-snowman",
   "rarity": "R",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-viren-window-book",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-sunset-street",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-solo-cover",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-hanfu-plum",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-viren-hanfu-window",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-hanfu-maple",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-seaside-harmonica",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-viren-backstage-guitar",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-cat-lap",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-spider-lily",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-stage-guitar",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-viren-studio-writing",
   "rarity": "R",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-pocket-watch",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-rain-umbrella",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-xmas-mic",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "christmas",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-xmas-gift",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "christmas",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-viren-blood-moon",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-nova-watercolor-osmanthus",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-watercolor-lily",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-silas-watercolor-violet",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-viren-watercolor-spider-lily",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-hanfu-blossom",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-city-window",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-silas-stage-cuff",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-silas-moon-full",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-backstage-glove",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-silas-piano-moon",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "wide",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-studio-desk",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-silas-library-snow",
   "rarity": "R",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-chess-purple",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-silas-chess-brown",
   "rarity": "R",
   "memberId": "silas",
   "pool": "wide",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-silas-reading-cream",
   "rarity": "R",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-tea-window",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-silas-concert-hall",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-group-night-city",
   "rarity": "SSR",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "sr-group-day-street",
   "rarity": "SR",
   "memberId": "group",
   "pool": "wide",
   "authorityMemberId": "group"
  },
  {
   "cardId": "ssr-group-concept-album",
   "rarity": "SSR",
   "memberId": "group",
   "pool": "standard",
   "authorityMemberId": "group"
  },
  {
   "cardId": "ssr-viren-daily-coffee",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-daily-cuff",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-nova-daily-tart",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-daily-night",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-viren-stage-highnote",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-stage-piano",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-nova-stage-dance",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-stage-throne",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-viren-private-guitar",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-silas-private-magazine",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-private-practice",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-private-sleep",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-viren-heart-umbrella",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-heart-snowtea",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-nova-heart-balloon",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-heart-cat",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-noir-heart-cat-alt",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-xmas-gift-viren",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "christmas",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-xmas-gift-silas",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "christmas",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-xmas-gift-nova",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "christmas",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-xmas-gift-noir",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "christmas",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-viren-magazine-inner",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-silas-magazine-inner",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-magazine-inner",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-magazine-inner",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-group-magazine-collage",
   "rarity": "SSR",
   "memberId": "group",
   "pool": "standard",
   "authorityMemberId": "group"
  },
  {
   "cardId": "ssr-viren-newyear-titled",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "newyear",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-newyear-titled",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "newyear",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "ssr-nova-newyear-titled",
   "rarity": "SSR",
   "memberId": "nova",
   "pool": "newyear",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "ssr-noir-newyear-titled",
   "rarity": "SSR",
   "memberId": "noir",
   "pool": "newyear",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "r-viren-newyear-plain",
   "rarity": "R",
   "memberId": "viren",
   "pool": "newyear",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "r-silas-newyear-plain",
   "rarity": "R",
   "memberId": "silas",
   "pool": "newyear",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "r-nova-newyear-plain",
   "rarity": "R",
   "memberId": "nova",
   "pool": "newyear",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "r-noir-newyear-plain",
   "rarity": "R",
   "memberId": "noir",
   "pool": "newyear",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-silas-newyear-rooftop",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "newyear",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-viren-selfie-still-awake",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-fireworks",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-wet-hair",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-not-awake",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-after-shower",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-after-workout",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-window-seat",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-studio-break",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-selfie-cat-asleep",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "standard",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-silas-selfie-before-going-out",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-this-book",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-seaside-wind",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-sit-a-while",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-mirror",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-backstage",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-practice-peace",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-night-city",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-cafe-afternoon",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-selfie-snow-coffee",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "standard",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-selfie-today-is-good",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-sunbathing",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-share-a-sip",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-ice-melting",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-come-pull",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-won",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-selfie-beach-sunset",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "standard",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-selfie-coffee-warm",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-selfie-peace-once",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-selfie-nap",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-selfie-messy-hair",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-selfie-wait-for-you",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-selfie-still-working",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "standard",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "ssr-viren-gufeng-maple-night",
   "rarity": "SSR",
   "memberId": "viren",
   "pool": "gufeng",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-gufeng-lamp-cup",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "gufeng",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "sr-viren-gufeng-moon-glance",
   "rarity": "SR",
   "memberId": "viren",
   "pool": "gufeng",
   "authorityMemberId": "lujin"
  },
  {
   "cardId": "ssr-silas-gufeng-wisteria-tea",
   "rarity": "SSR",
   "memberId": "silas",
   "pool": "gufeng",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-gufeng-moon-qin",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "gufeng",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-silas-gufeng-bridge-fan",
   "rarity": "SR",
   "memberId": "silas",
   "pool": "gufeng",
   "authorityMemberId": "baiyuche"
  },
  {
   "cardId": "sr-nova-gufeng-lantern",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "gufeng",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-nova-gufeng-lake-spring",
   "rarity": "SR",
   "memberId": "nova",
   "pool": "gufeng",
   "authorityMemberId": "xiayaoan"
  },
  {
   "cardId": "sr-noir-gufeng-snow-bamboo",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "gufeng",
   "authorityMemberId": "shenluheng"
  },
  {
   "cardId": "sr-noir-gufeng-snow-tassel",
   "rarity": "SR",
   "memberId": "noir",
   "pool": "gufeng",
   "authorityMemberId": "shenluheng"
  }
 ],
 "pendingLimited": []
};
var byId = {};
REGISTRY.cards.forEach(function (c) { byId[c.cardId] = c; });
var poolById = {};
REGISTRY.pools.forEach(function (p) { poolById[p.poolId] = p; });
function cardOf(cardId) { return byId[cardId] || null; }
function poolOf(poolId) { return poolById[poolId] || null; }
/* 年度窗口判定（MM-DD，跨年窗口 start>end）；與 bundle u3 同語意 */
function poolOpenOn(poolId, mmdd) {
  var p = poolById[poolId];
  if (!p) return false;
  if (p.windowStart <= p.windowEnd)
    return mmdd >= p.windowStart && mmdd <= p.windowEnd;
  return mmdd >= p.windowStart || mmdd <= p.windowEnd;
}
var api = { registry: REGISTRY, cards: REGISTRY.cards, pools: REGISTRY.pools,
  pendingLimited: REGISTRY.pendingLimited, cardOf: cardOf, poolOf: poolOf,
  poolOpenOn: poolOpenOn };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.AstraCardRegistry = api;
})(typeof window !== 'undefined' ? window : globalThis);
