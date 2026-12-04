-- Módulo INDICAÇÕES, SQL 001 (academia-modulos). INDIQUE UM AMIGO E GANHE.
-- O aluno indica amigos pelo Clube (/clube/app/indicar). Cada amigo vira um
-- lead no CRM (origem "indicacao") e uma linha aqui, ligada a quem indicou.
-- O presente libera depois que o aluno avisa o amigo pelo WhatsApp
-- (avisado_em). O que é o presente e quantos amigos valem um presente ficam
-- em `ajustes` (chave indicacao_presente), editável em Admin → Indicações.
-- Só o servidor lê e grava (service_role). Rodar uma vez no SQL editor.

create table if not exists indicacoes (
  id uuid primary key default gen_random_uuid(),
  indicador_id uuid not null references users(id) on delete cascade,
  nome text not null,
  telefone text not null,
  sobre text not null default '',
  lead_id uuid references leads(id) on delete set null,
  -- false = o telefone já estava no CRM ou já é aluno: entra, mas não conta para o presente
  valida boolean not null default true,
  avisado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (indicador_id, telefone)
);
create index if not exists indicacoes_indicador on indicacoes (indicador_id);
alter table indicacoes enable row level security;

-- quantos presentes cada aluno já retirou (o admin marca na entrega)
create table if not exists indicacao_presentes (
  user_id uuid primary key references users(id) on delete cascade,
  entregues integer not null default 0,
  atualizado_em timestamptz not null default now()
);
alter table indicacao_presentes enable row level security;

-- a tabela de ajustes nasceu na atualização 30; garante aqui também
create table if not exists ajustes (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table ajustes enable row level security;

-- nasce DESLIGADO: a academia define o presente no admin e liga. Site que já
-- tinha a linha não muda (on conflict do nothing).
insert into ajustes (chave, valor) values (
  'indicacao_presente',
  '{"ligado": false, "presente": "", "como_retirar": "Mostre esta tela na recepção.", "a_cada": 1}'::jsonb
) on conflict (chave) do nothing;
