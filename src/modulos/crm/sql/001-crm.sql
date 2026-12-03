-- MÓDULO CRM (academia-modulos) — SQL 001: tempo PARADO dos leads + prazos.
-- Só ACRESCENTA: coluna nova em
-- `leads` (mexido_em), um trigger e uma linha em `ajustes`. Não mexe em
-- status, interesse nem em nada que o CorePV lê.
-- Colar uma vez no SQL editor do Supabase. Pode rodar de novo sem estrago.

-- 1) mexido_em = última mudança de coluna ou de observação.
--    Lead antigo começa contando da chegada.
alter table leads add column if not exists mexido_em timestamptz;
update leads set mexido_em = criado_em where mexido_em is null;
alter table leads alter column mexido_em set default now();

create or replace function leads_marca_mexido() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status
     or coalesce(new.observacao, '') is distinct from coalesce(old.observacao, '') then
    new.mexido_em := now();
  end if;
  return new;
end;
$$;

drop trigger if exists leads_mexido on leads;
create trigger leads_mexido before update on leads
  for each row execute function leads_marca_mexido();

-- 2) Prazos dos selos (amarelo/laranja/vermelho), editáveis no próprio CRM.
create table if not exists ajustes (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table ajustes enable row level security;

insert into ajustes (chave, valor) values ('crm_prazos_parado', '[10, 20, 30]'::jsonb)
  on conflict (chave) do nothing;
