-- MÓDULO TV BOX (academia-modulos) — SQL 001.
-- Treino do dia completo (a semana postada pelo coach), resultado do aluno
-- por bloco, papel de coach e o estado da TV (lido pela TV com a chave
-- pública, via Realtime). Só ACRESCENTA: onde a tabela já existe (sites com
-- prova/treino do dia), entra só a coluna nova. Não mexe em leads.
-- Colar uma vez no SQL editor do Supabase. Pode rodar de novo sem estrago.

-- 1) Coach do Clube (controla a TV e posta a semana)
alter table users add column if not exists coach boolean not null default false;

-- 2) Registro de treino do aluno. Onde já existe, fica como está.
create table if not exists atividades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  data date not null,
  tipo text not null,
  origem text not null default 'manual',
  titulo text,
  prova_id uuid,
  atleta_id uuid,
  duracao_s int check (duracao_s is null or duracao_s >= 0),
  distancia_m int check (distancia_m is null or distancia_m >= 0),
  kcal int check (kcal is null or kcal between 0 and 10000),
  fc_max int check (fc_max is null or fc_max between 40 and 250),
  fc_media int check (fc_media is null or fc_media between 30 and 250),
  obs text,
  criado_em timestamptz not null default now()
);
create index if not exists idx_atividades_user on atividades (user_id, data desc);
alter table atividades enable row level security;
alter table atividades add column if not exists resultado jsonb;
create index if not exists idx_atividades_resultado_dia on atividades (data) where resultado is not null;

-- 3) Treino do dia. `aula` = a aula completa (blocos, tempos, cargas).
create table if not exists treino_do_dia (
  data date primary key,
  titulo text not null,
  formato text not null default 'fortime',
  blocos jsonb,
  time_cap_s int,
  obs text,
  criado_por uuid references users(id) on delete set null,
  atualizado_em timestamptz not null default now()
);
alter table treino_do_dia enable row level security;
alter table treino_do_dia add column if not exists aula jsonb;

-- 4) Estado da TV. Leitura pública (a TV não tem login); escrita só pelo
--    servidor (service_role), que confere se é coach.
create table if not exists tvbox_estado (
  tela text primary key,
  data date,
  modalidade text,
  horario text,
  parte int not null default 0,
  livre boolean not null default false,
  corrida jsonb,
  aula jsonb,
  atualizado_em timestamptz not null default now()
);
alter table tvbox_estado enable row level security;
drop policy if exists "tvbox_estado_leitura" on tvbox_estado;
create policy "tvbox_estado_leitura" on tvbox_estado for select using (true);
grant select on tvbox_estado to anon, authenticated;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tvbox_estado'
  ) then
    alter publication supabase_realtime add table tvbox_estado;
  end if;
end $$;
insert into tvbox_estado (tela) values ('principal') on conflict (tela) do nothing;
