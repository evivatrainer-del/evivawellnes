-- EVIVA — jornada da aluna: anamnese, hábitos do dia (o jardim), repertório
-- de vídeos e treinos individuais. Idempotente. RLS ligada e SEM policy: só o
-- servidor (service_role) acessa.

-- 1) Anamnese (respostas cruas + perfil calculado em src/lib/anamnese.ts)
create table if not exists anamneses (
  user_id uuid primary key references users(id) on delete cascade,
  respostas jsonb not null default '{}'::jsonb,
  perfil jsonb,
  concluida boolean not null default false,
  atualizado_em timestamptz not null default now()
);
alter table anamneses enable row level security;

-- 2) Hábitos do dia: cada marcação é uma semente no jardim
create table if not exists habitos (
  user_id uuid not null references users(id) on delete cascade,
  data date not null,
  tipo text not null,
  criado_em timestamptz not null default now(),
  primary key (user_id, data, tipo)
);
create index if not exists idx_habitos_data on habitos (data);
-- 07/12/2026: hábitos com opções (Treino, Água, Meditação, Sono).
-- nivel 3 = melhor · 2 = no meio · 1 = não fez/ruim · null = hábito simples marcado
alter table habitos add column if not exists nivel smallint check (nivel between 1 and 3);
alter table habitos enable row level security;

-- 3) Repertório de vídeos (YouTube) que as coaches montam no admin
create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null unique,
  titulo text not null,
  categoria text not null default 'outro',
  criado_em timestamptz not null default now()
);
alter table videos enable row level security;

-- 4) Treino individual: vai pra UMA aluna, num dia
create table if not exists treinos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  data date not null,
  modalidade text not null default 'forca',
  titulo text not null,
  conteudo text not null default '',
  videos text[] not null default '{}',
  criado_por uuid references users(id) on delete set null,
  criado_em timestamptz not null default now(),
  concluido_em timestamptz,
  esforco int check (esforco is null or esforco between 1 and 10),
  comentario text
);
create index if not exists idx_treinos_aluna on treinos (user_id, data desc);
alter table treinos enable row level security;

grant all on anamneses, habitos, videos, treinos to service_role;

-- 08/12/2026: plano de investimento escolhido pela aluna (pagamento com a Lu no WhatsApp)
alter table users add column if not exists plano_escolhido text;
alter table users add column if not exists plano_escolhido_em timestamptz;
