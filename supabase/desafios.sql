-- EVIVA — desafio com prêmio, criado pelo admin. Idempotente.
alter table challenges add column if not exists premio text;
alter table challenges add column if not exists regra text not null default 'meta'; -- meta | ranking | sem_premio
alter table challenges add column if not exists meta_dias int;
alter table challenges add column if not exists top_n int;
grant all on challenges to service_role;
