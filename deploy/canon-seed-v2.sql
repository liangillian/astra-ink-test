-- ASTRA:INK canon seed v2（2026-12-18 新版 FIRST ORBIT）— 只在測試專案 astra-ink-test 執行
-- 核對結論：舊 seed.json 為舊 canon（企劃助理／出道倒數30天／timeline 14），不可匯入。
-- 本檔依 astra-canon.js（Single Source of Truth v2026-12-18）重建：
-- characters 4、world 1、timeline 6、foreshadows 3，全部 DRAFT（APPROVED DRAFT 方向，
-- 未經蓮最終批准不轉 CANON_APPROVED/PUBLISHED）。冪等：只更新仍為 DRAFT 的列，
-- 已批准/已發布列不覆蓋。正式服禁止執行。
begin;

insert into public.canon_characters (id, name, role, group_id, profile, status, canon_version, migration_source, imported_at)
values
 ('lu-jin','陸燼','主唱、Center','astra-ink','{"birth":"SE104.11.18","height":184,"weight":70,"ages":{"recruit":21,"debut":22,"thirdAnniversary":25},"song":"Velvet Eclipse","recruitOrder":1,"note":"玩家青梅竹馬，第一個招募；只知酒店不知姑姑"}'::jsonb,'DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('bai-yu-che','白予澈','隊長、製作人、副主唱','astra-ink','{"birth":"SE103.01.17","height":183,"weight":67,"ages":{"recruit":23,"debut":24,"thirdAnniversary":27},"song":"Lunar Code","recruitOrder":2,"note":"早知玩家酒店家世不說破，不知與董事長確切關係"}'::jsonb,'DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('shen-lu-heng','沈律衡','主 Rapper、低音','astra-ink','{"birth":"SE103.09.27","height":187,"weight":76,"ages":{"recruit":22,"debut":23,"thirdAnniversary":26},"song":"Silent Crown","recruitOrder":3,"note":"先真正拒絕、最難招募、最後正式確認"}'::jsonb,'DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('xia-yao-an','夏曜安','主舞、門面','astra-ink','{"birth":"SE107.07.18","height":176,"weight":63,"ages":{"recruit":19,"debut":20,"thirdAnniversary":23},"song":"Shine Brighter","recruitOrder":4,"note":"練習生合約協商加入，原公司非反派，條款 PENDING"}'::jsonb,'DRAFT',2,'astra-canon.js 2026-12-18',now())
on conflict (id) do update set
  name=excluded.name, role=excluded.role, group_id=excluded.group_id,
  profile=excluded.profile, canon_version=excluded.canon_version,
  migration_source=excluded.migration_source, imported_at=now(), updated_at=now()
where public.canon_characters.status='DRAFT';

insert into public.canon_world (id, key, title, body, data, status, canon_version, migration_source, imported_at)
values
 ('work-first-orbit','work.first-orbit','FIRST ORBIT 初軌',
  '星瀾國 Astravia、星曆 SE；玩家為逐一招募四人的經紀人（姓顧）；SE126 招募、SE127.08.12 出道、SE130.08.12 三週年序章留座倒敘。家世兩階段揭露：璟庭酒店集團→姑姑裴靜嵐為星蝕方舟創辦人兼董事長。',
  '{"country":"星瀾國 Astravia","era":"SE","cities":[["澄曜","Celoria"],["璟川","Jinsara"],["霽洲","Avelora"],["霧嶺","Mistvale"],["晞和","Solenne"]],"company":"星蝕方舟娛樂 ECLIPSE ARC Entertainment","group":"ASTRA:INK 星墨軌跡","fandom":"ORBIT","debut":"SE127.08.12","album":"FIRST ORBIT／初軌","tracks":["Ink the Stars","Velvet Eclipse","Lunar Code","Shine Brighter","Silent Crown","Orbit Line"]}'::jsonb,
  'DRAFT',2,'astra-canon.js 2026-12-18',now())
on conflict (id) do update set
  key=excluded.key, title=excluded.title, body=excluded.body, data=excluded.data,
  canon_version=excluded.canon_version, migration_source=excluded.migration_source,
  imported_at=now(), updated_at=now()
where public.canon_world.status='DRAFT';

insert into public.canon_timeline (id, chapter_uid, legacy_id, order_index, title, sub, memory, source_status, status, canon_version, migration_source, imported_at)
values
 ('timeline-se125-aquila',null,null,0,'SE125 Aquila 出道','前輩團（月日 PENDING）','','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('timeline-se126-recruit','fo2.ch1',null,1,'SE126 招募成立期','陸燼→白予澈→沈律衡→夏曜安','核心承諾「我會幫你完成你的夢想」','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('timeline-se127-debut',null,null,2,'SE127.08.12 正式出道','《FIRST ORBIT／初軌》','','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('timeline-se128-growth',null,null,3,'SE128 成長期','新人獎相關（AMA 方向）','','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('timeline-se129-development',null,null,4,'SE129 發展期','','','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now()),
 ('timeline-se130-anniversary','fo2.prologue',null,5,'SE130.08.12 三週年大型演唱會','序章留座倒敘','「當你們的經紀人，反而都沒辦法好好看你們表演」','APPROVED DRAFT','DRAFT',2,'astra-canon.js 2026-12-18',now())
on conflict (id) do update set
  chapter_uid=excluded.chapter_uid, order_index=excluded.order_index,
  title=excluded.title, sub=excluded.sub, memory=excluded.memory,
  source_status=excluded.source_status, canon_version=excluded.canon_version,
  migration_source=excluded.migration_source, imported_at=now(), updated_at=now()
where public.canon_timeline.status='DRAFT';

insert into public.canon_foreshadows (id, item, planted_chapter_uid, payoff_chapter_uid, payoff_status, note, source_status, status, canon_version, migration_source, imported_at)
values
 ('foreshadow-seat-prologue','三週年留觀眾席座位呼應經紀人抱怨','fo2.ch1','fo2.prologue','待回收','序章先演、倒敘回收','APPROVED DRAFT','DRAFT',2,'新版主線管理文件 2026-12-18',now()),
 ('foreshadow-dream-murmured','白予澈二樓低聲「夢想嗎？」','fo2.ch1',null,'待回收','回收章節 PENDING，不推論','APPROVED DRAFT','DRAFT',2,'新版主線管理文件 2026-12-18',now()),
 ('foreshadow-family-two-stage','家世兩階段揭露（酒店→董事長親姪女）',null,null,'待回收','知情權限依角色分開，未揭露前不可暗示','APPROVED DRAFT','DRAFT',2,'新版主線管理文件 2026-12-18',now())
on conflict (id) do update set
  item=excluded.item, planted_chapter_uid=excluded.planted_chapter_uid,
  payoff_chapter_uid=excluded.payoff_chapter_uid, payoff_status=excluded.payoff_status,
  note=excluded.note, source_status=excluded.source_status,
  canon_version=excluded.canon_version, migration_source=excluded.migration_source,
  imported_at=now(), updated_at=now()
where public.canon_foreshadows.status='DRAFT';

commit;

-- 驗證（執行後）：
-- select status, count(*) from public.canon_characters group by 1; -- DRAFT 4
-- select status, count(*) from public.canon_world group by 1;      -- DRAFT 1
-- select status, count(*) from public.canon_timeline group by 1;   -- DRAFT 6（舊 timeline-* 14 列若存在仍為舊 canon，確認後另行清理，勿與本檔混用）
-- select status, count(*) from public.canon_foreshadows group by 1;-- DRAFT 3
-- 舊列清理（確認線上確有舊倒數列、且無 FK 引用後才執行，勿盲刪）：
-- delete from public.canon_timeline where id like 'timeline-ch%' or id in ('timeline-prologue','timeline-finale');
-- delete from public.canon_foreshadows where id in ('foreshadow-1','foreshadow-2','foreshadow-3');
