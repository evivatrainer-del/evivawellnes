-- EVIVA — registro de treino: liga o registro (atividades) ao treino
-- prescrito que ela concluiu. Idempotente.
alter table atividades add column if not exists treino_id uuid references treinos(id) on delete set null;
create index if not exists idx_atividades_treino on atividades (treino_id);
grant all on atividades to service_role;
alter table atividades add column if not exists esforco int check (esforco is null or esforco between 1 and 10);
