-- EVIVA — plano individual de cada aluna ("Meu plano").
-- Idempotente: pode rodar de novo sem estrago.
create table if not exists planos (
  user_id uuid primary key references users(id) on delete cascade,
  conteudo text not null default '',
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references users(id) on delete set null
);
alter table planos enable row level security;
-- sem policy de propósito: só o servidor (service_role) lê e escreve
