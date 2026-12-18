-- ASTRA:INK 測試服雲端存檔 rev（強一致 CAS）— 部署準備，未執行
-- 只在測試專案 astra-ink-test 執行；正式服另批。
-- 前端目前用 save_data.__astraSync 信封做客戶端 rev 協調；
-- 本 SQL 部署並驗證後，前端才切換呼叫 save_player_save RPC。

alter table public.player_saves
  add column if not exists rev bigint not null default 0;

-- 以 expected_rev 做 compare-and-swap：
--   成功回 (新 rev, false)；rev 已被其他裝置推進回 (目前 rev, true)，
--   前端應先下載合併再以新 rev 重試，不可盲目覆蓋。
create or replace function public.save_player_save(
  p_expected_rev bigint,
  p_save_data jsonb
)
returns table (rev bigint, conflict boolean)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rev bigint;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;

  update public.player_saves
     set save_data = p_save_data,
         rev = rev + 1,
         updated_at = now()
   where user_id = v_uid
     and rev = p_expected_rev
  returning rev into v_rev;

  if v_rev is not null then
    return query select v_rev, false;
    return;
  end if;

  -- 列不存在且 expected_rev=0：首次建立
  if p_expected_rev = 0 then
    insert into public.player_saves (user_id, save_data, rev, updated_at)
    values (v_uid, p_save_data, 1, now())
    on conflict (user_id) do nothing
    returning rev into v_rev;
    if v_rev is not null then
      return query select v_rev, false;
      return;
    end if;
  end if;

  select ps.rev into v_rev
    from public.player_saves ps
   where ps.user_id = v_uid;
  return query select coalesce(v_rev, 0), true;
end;
$$;

revoke all on function public.save_player_save(bigint, jsonb) from public;
grant execute on function public.save_player_save(bigint, jsonb) to authenticated;

-- 驗證（部署後用測試帳號 JWT 執行，勿用 service role）：
-- 1. select * from public.save_player_save(0, '{"probe":1}'::jsonb);
--    -> 首次 (1,false)；再跑一次同參數 -> (1,true) conflict。
-- 2. select * from public.save_player_save(1, '{"probe":2}'::jsonb);
--    -> (2,false)。
-- 3. 換另一測試帳號查/改本列 -> RLS 應擋下（0 列或被拒）。
-- 回滾：drop function public.save_player_save(bigint, jsonb);
--       alter table public.player_saves drop column rev;
