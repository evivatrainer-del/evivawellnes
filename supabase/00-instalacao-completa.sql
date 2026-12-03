-- =====================================================================
--  EVIVA WELLNESS — INSTALAÇÃO COMPLETA DO BANCO
--  Cole ISTO INTEIRO no SQL Editor do Supabase e rode uma vez.
--  Dashboard → SQL Editor → New query → colar → Run.
--
--  Por que colar e não aplicar por API: DDL (create table) NÃO sai por
--  PostgREST. A service_role sozinha não cria tabela — precisa do SQL
--  Editor, da senha do Postgres ou de token de management.
--
--  É seguro rodar de novo: tudo é "if not exists" / "on conflict do
--  nothing". Ao final, TODA tabela fica com RLS ligada e SEM policy —
--  ou seja, a chave anônima não lê nem escreve nada. Quem acessa é o
--  servidor do site, com a service_role.
--
--  Base: schema + atualizações 01..11 do padrão de site de academia.
--  Depois deste, rodar os SQL dos módulos (src/modulos/*/sql/) e planos.sql.
-- =====================================================================


-- ============ schema.sql ============
-- Schema do Clube EVIVA no Supabase (Postgres)
-- Rodar no SQL Editor do painel, ou eu aplico com a senha do banco.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,
  whatsapp text not null,
  senha_hash text not null,
  ja_treina boolean not null default false,
  team_id uuid,
  criado_em timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  convite text not null unique,
  capitao_id uuid not null,
  criado_em timestamptz not null default now()
);

create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text not null default '',
  inicio timestamptz not null,
  fim timestamptz not null,
  ativo boolean not null default true
);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  challenge_id uuid not null references challenges(id),
  titulo text not null,
  tipo text not null check (tipo in ('studio','fora')),
  foto text not null,
  pontos int not null,
  criado_em timestamptz not null default now()
);

create table if not exists fistbumps (
  checkin_id uuid not null references checkins(id) on delete cascade,
  user_id uuid not null references users(id),
  primary key (checkin_id, user_id)
);

create index if not exists idx_checkins_challenge on checkins (challenge_id, criado_em desc);
create index if not exists idx_users_team on users (team_id);

-- Acesso só pela service_role (o app faz a própria autenticação);
-- RLS ligada sem policies = chave pública não lê nem escreve nada.
alter table users enable row level security;
alter table teams enable row level security;
alter table challenges enable row level security;
alter table checkins enable row level security;
alter table fistbumps enable row level security;

-- Funções de leitura (feed e rankings)

create or replace function feed_do_desafio(p_challenge uuid, p_user uuid)
returns table (
  id uuid, titulo text, tipo text, foto text, pontos int, criado_em timestamptz,
  atleta text, selecao text, bumps int, eu_bumpei boolean
) language sql stable as $$
  select c.id, c.titulo, c.tipo, c.foto, c.pontos, c.criado_em,
         u.nome as atleta, t.nome as selecao,
         (select count(*) from fistbumps f where f.checkin_id = c.id)::int as bumps,
         exists(select 1 from fistbumps f where f.checkin_id = c.id and f.user_id = p_user) as eu_bumpei
  from checkins c
  join users u on u.id = c.user_id
  left join teams t on t.id = u.team_id
  where c.challenge_id = p_challenge
  order by c.criado_em desc
  limit 100
$$;

create or replace function ranking_selecoes(p_challenge uuid)
returns table (id uuid, nome text, atletas int, pontos int, checkins int)
language sql stable as $$
  select t.id, t.nome,
         count(distinct u.id)::int as atletas,
         coalesce(sum(c.pontos), 0)::int as pontos,
         count(c.id)::int as checkins
  from teams t
  join users u on u.team_id = t.id
  left join checkins c on c.user_id = u.id and c.challenge_id = p_challenge
  group by t.id
  order by pontos desc, checkins desc, min(t.criado_em) asc
$$;

create or replace function ranking_atletas(p_challenge uuid)
returns table (id uuid, nome text, selecao text, pontos int, checkins int)
language sql stable as $$
  select u.id, u.nome, t.nome as selecao,
         coalesce(sum(c.pontos), 0)::int as pontos,
         count(c.id)::int as checkins
  from users u
  left join teams t on t.id = u.team_id
  left join checkins c on c.user_id = u.id and c.challenge_id = p_challenge
  group by u.id, t.nome
  having count(c.id) > 0
  order by pontos desc, checkins desc
  limit 50
$$;

create or replace function membros_da_selecao(p_team uuid)
returns table (id uuid, nome text, ja_treina boolean, pontos int)
language sql stable as $$
  select u.id, u.nome, u.ja_treina,
         coalesce((select sum(c.pontos)::int from checkins c
                   join challenges ch on ch.id = c.challenge_id and ch.ativo
                   where c.user_id = u.id), 0) as pontos
  from users u where u.team_id = p_team
  order by pontos desc
$$;

-- Bucket público pras fotos de check-in
insert into storage.buckets (id, name, public)
values ('checkins', 'checkins', true)
on conflict (id) do nothing;

-- Semente: garante um desafio ativo
insert into challenges (nome, descricao, inicio, fim, ativo)
select 'Desafio de Constância EVIVA',
       '4 semanas. Registre cada treino, monte sua equipe com as amigas e apareça. Aqui ganha quem é constante, e o prêmio a equipe combina.',
       now(), now() + interval '28 days', true
where not exists (select 1 from challenges);


-- ============ atualizacao-01.sql ============
-- Atualização 01: captação de leads + comentários do feed

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  telefone text not null,
  email text not null default '',
  interesse text not null default '',
  origem text not null default 'site',
  criado_em timestamptz not null default now()
);

create table if not exists comentarios (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid not null references checkins(id) on delete cascade,
  user_id uuid not null references users(id),
  texto text not null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_comentarios_checkin on comentarios (checkin_id, criado_em);

alter table leads enable row level security;
alter table comentarios enable row level security;


-- ============ atualizacao-02.sql ============
-- Atualização 02: prêmio da seleção (definido pelo comandante)
alter table teams add column if not exists premio text not null default '';


-- ============ atualizacao-03.sql ============
-- Atualização 03: boletim de visita digital — perguntas opcionais do lead
-- (objetivo, experiência com treino e lesão/limitação, respondidas depois
-- do agendamento essencial)

alter table leads add column if not exists objetivo text not null default '';
alter table leads add column if not exists experiencia text not null default '';
alter table leads add column if not exists lesao text not null default '';


-- ============ atualizacao-04.sql ============
-- Atualização 04: cadastro de coaches no admin — cada lead ganha botão de
-- envio dos dados do atleta pro WhatsApp do coach da turma (manual hoje,
-- base pronta pra automatizar depois via API do WhatsApp)

create table if not exists coaches (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,
  criado_em timestamptz not null default now()
);

alter table coaches enable row level security;


-- ============ atualizacao-05.sql ============
-- Atualização 05: PARQ do aluno já matriculado (chega via link do WhatsApp
-- da régua parq_pendente do CorePV). É registro NOSSO, não escreve na Pacto
-- (o acesso à API deles é só leitura) — o CorePV cruza matrícula/telefone
-- daqui com o cache de PARQ pra parar de cobrar quem já respondeu.

create table if not exists parq_respostas (
  id uuid primary key default gen_random_uuid(),
  matricula text,
  nome text not null,
  telefone text not null,
  respostas jsonb not null default '{}'::jsonb,
  parq_positivo boolean not null default false,
  objetivos text,
  criado_em timestamptz not null default now()
);

create index if not exists idx_parq_matricula on parq_respostas (matricula);

alter table parq_respostas enable row level security;


-- ============ atualizacao-06.sql ============
-- Atualização 06: interesse em avaliação física no formulário de PARQ

alter table parq_respostas
  add column if not exists quer_avaliacao boolean not null default false;


-- ============ atualizacao-07.sql ============
-- Atualização 07: status do lead (kanban simples no admin)
-- novo -> em_contato -> confirmado, ou perdido a qualquer momento

alter table leads add column if not exists status text not null default 'novo';
create index if not exists idx_leads_status on leads (status);


-- ============ atualizacao-08.sql ============
-- Atualização 08: observação do lead (ex.: motivo de "perdido")

alter table leads add column if not exists observacao text;


-- ============ atualizacao-09.sql ============
-- Atualização 09: ficha do lead (CPF, nascimento e CEP) + status novos do kanban
--
-- Os três campos são opcionais no banco de propósito: o lead que vem dos
-- botões do site continua entrando só com nome/telefone/email, e o consultor
-- completa a ficha no kanban. Quem vem da página /experimental já chega com
-- tudo preenchido.

alter table leads add column if not exists cpf text;
alter table leads add column if not exists data_nascimento date;
alter table leads add column if not exists cep text;

-- Kanban passou de 4 pra 7 colunas:
-- novo -> em_contato -> confirmado -> veio -> em_negociacao -> matriculou
-- (perdido a qualquer momento)
comment on column leads.status is
  'novo | em_contato | confirmado | veio | em_negociacao | matriculou | perdido';


-- ============ atualizacao-10.sql ============
-- Atualização 10: assinatura eletrônica do PARQ.
--
-- Assinatura eletrônica simples da Lei 14.063/2020 — não precisa de
-- certificado ICP-Brasil pra declaração de saúde entre particulares. O que dá
-- valor de prova ao registro são as quatro coisas abaixo, e é isso que essas
-- colunas guardam:
--   1. identidade registrada  -> cpf, data_nascimento, nome, user_id
--   2. documento fixado       -> documento_hash, documento_versao,
--                                declaracao_texto (o texto integral assinado)
--   3. ato atribuível e datado-> protocolo, assinado_em, ip, user_agent
--   4. imutabilidade          -> trigger parq_imutavel, no fim do arquivo
--
-- O protocolo (FLK-2607-4821) é ID de documento, NÃO é autenticação: nasce
-- junto com a assinatura e serve pra recepção citar o PARQ no cadastro e
-- anexar o comprovante na Pacto — a API da Pacto é só leitura, esse passo
-- continua sendo pessoa anexando.
--
-- nivel_prova distingue a força de cada registro: 'clube' (assinou logado, com
-- senha e conta) > 'declarado' (CPF auto-declarado) > null (registro antigo,
-- de antes da assinatura existir).

alter table parq_respostas
  add column if not exists protocolo text,
  add column if not exists cpf text,
  add column if not exists data_nascimento date,
  add column if not exists declaracao_texto text,
  add column if not exists documento_versao text,
  add column if not exists documento_hash text,
  add column if not exists assinatura_png text,
  add column if not exists assinado_em timestamptz,
  add column if not exists nivel_prova text,
  add column if not exists user_id uuid references users (id) on delete set null,
  add column if not exists ip text,
  add column if not exists user_agent text,
  add column if not exists menor_de_idade boolean not null default false,
  add column if not exists responsavel_nome text,
  add column if not exists responsavel_cpf text,
  add column if not exists responsavel_parentesco text,
  -- Não existe banco de staging: teste de ponta a ponta grava aqui mesmo.
  -- Linha marcada some do painel e escapa da trava de imutabilidade.
  add column if not exists teste boolean not null default false;

create unique index if not exists idx_parq_protocolo
  on parq_respostas (protocolo) where protocolo is not null;
create index if not exists idx_parq_cpf on parq_respostas (cpf);
create index if not exists idx_parq_assinado on parq_respostas (assinado_em desc);

-- Append-only depois de assinado: PARQ assinado não se altera nem se apaga.
-- Colunas fora da lista (um "já espelhei na Pacto" no futuro) seguem
-- editáveis — a trava é do documento, não da linha inteira.
create or replace function parq_imutavel() returns trigger
language plpgsql as $$
begin
  -- Registro antigo (sem assinatura) e linha de teste passam direto.
  if old.assinado_em is null or old.teste then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    raise exception 'PARQ %: registro assinado nao pode ser apagado', old.protocolo;
  end if;

  if new.protocolo is distinct from old.protocolo
     or new.nome is distinct from old.nome
     or new.cpf is distinct from old.cpf
     or new.data_nascimento is distinct from old.data_nascimento
     or new.telefone is distinct from old.telefone
     or new.respostas::text is distinct from old.respostas::text
     or new.declaracao_texto is distinct from old.declaracao_texto
     or new.documento_hash is distinct from old.documento_hash
     or new.documento_versao is distinct from old.documento_versao
     or new.assinatura_png is distinct from old.assinatura_png
     or new.assinado_em is distinct from old.assinado_em
     or new.menor_de_idade is distinct from old.menor_de_idade
     or new.responsavel_nome is distinct from old.responsavel_nome
     or new.responsavel_cpf is distinct from old.responsavel_cpf
     or new.criado_em is distinct from old.criado_em then
    raise exception 'PARQ %: campos do documento assinado sao imutaveis', old.protocolo;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_parq_imutavel on parq_respostas;
create trigger trg_parq_imutavel
  before update or delete on parq_respostas
  for each row execute function parq_imutavel();


-- ============ atualizacao-11.sql ============
-- Atualização 11: eventos do funil de agendamento.
--
-- COLE ISTO NO SQL EDITOR DO SUPABASE (Dashboard → SQL Editor → New query).
-- É IDEMPOTENTE — rodar de novo não quebra nada e não apaga dado.
--
-- POR QUE EXISTE: sem medição não dá pra dizer se o problema é o modal não
-- ser aberto ou uma tela específica espantando gente. Cada abertura do modal
-- de agendamento ganha uma `sessao` (uuid gerado no navegador) e vai deixando
-- eventos: "abriu" (com a origem do botão), "etapa" a cada tela vista e "zap"
-- no toque final do WhatsApp. O funil sai de uma query:
--
--   select etapa, count(distinct sessao)
--   from eventos_funil group by etapa;
--
-- O site já grava aqui desde o deploy — enquanto esta tabela não existir, o
-- insert falha em silêncio (regra da casa: nada trava o caminho do lead) e
-- só aparece como [EVENTO_FALHOU] no log da Netlify. Colar isto liga a coleta.

create table if not exists public.eventos_funil (
  id uuid primary key default gen_random_uuid(),
  -- Agrupa os eventos de UMA abertura do modal. Não identifica pessoa:
  -- nasce e morre com o modal, sem cookie — não precisa de aviso de consent.
  sessao text not null,
  -- "abriu" | "etapa" | "zap"
  evento text not null,
  -- Qual tela: mod, dia, hora, nome, tel, email, cpf, nascimento, cep,
  -- objetivo, exp, lesao, final
  etapa text,
  -- Qual botão abriu o modal: header, hero, grade, experimental...
  origem text,
  criado_em timestamptz not null default now()
);

create index if not exists eventos_funil_criado_em_idx
  on public.eventos_funil (criado_em desc);
create index if not exists eventos_funil_sessao_idx
  on public.eventos_funil (sessao);

-- Mesmo modelo de acesso do schema inteiro: RLS ligada com ZERO policies.
-- Só a service_role (servidor) escreve e lê; a chave pública não vê nada.
alter table public.eventos_funil enable row level security;



-- ============ permissões da service_role ============
-- Projeto Supabase criado a partir do fim de 2026 NÃO concede mais, por
-- padrão, privilégio nas tabelas criadas por SQL. Sem isto o servidor do site
-- (service_role) leva "permission denied for table users" em tudo. A chave
-- pública (anon) continua sem nada: o site não depende dela pra dado pessoal.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
