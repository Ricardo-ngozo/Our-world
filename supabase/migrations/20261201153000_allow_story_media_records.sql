alter table public.records drop constraint if exists records_kind_check;
alter table public.records add constraint records_kind_check
check (kind in ('memory','milestone','song','letter','journal','bucket','date','game','mood','location','compliment','notification','question','story_media'));
