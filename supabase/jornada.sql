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

-- 08/12/2026: plano LIBERADO pela admin (null = gratuito: só "Cuide da sua árvore").
-- plano_escolhido é o pedido da aluna; plano_ativo é o que a equipe confirmou.
alter table users add column if not exists plano_ativo text;
alter table users add column if not exists plano_ativo_em timestamptz;
-- validade do plano liberado (último dia com acesso); vencido volta ao gratuito
alter table users add column if not exists plano_validade date;
-- acesso pausado pela admin (temporário, sem mexer no plano nem na validade)
alter table users add column if not exists plano_pausado boolean not null default false;
-- histórico de tudo que mexe no plano (manual hoje; o meio de pagamento grava aqui depois)
create table if not exists plano_historico (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  acao text not null,           -- liberar | renovar | pausar | retomar | gratuito
  plano text,
  validade date,
  origem text not null default 'manual',  -- manual | pagamento
  por text,                     -- e-mail da admin (ou o gateway)
  obs text,
  criado_em timestamptz not null default now()
);
create index if not exists idx_plano_historico_user on plano_historico (user_id, criado_em desc);
alter table plano_historico enable row level security;
grant all on plano_historico to service_role;
