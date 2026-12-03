// MÓDULO COMPARTILHADO (academia-modulos/base) — não editar no site.
//
// CONTRATO COM O CorePV. O CorePV (máquina da academia) lê e escreve no
// Supabase deste site:
//   - tabela `leads`: lê id, nome, telefone, email, interesse, status,
//     origem, observacao, criado_em; busca status 'novo' e grava SÓ
//     status = 'em_contato' (boas-vindas, régua de indicação, aviso do grupo);
//   - `interesse` no formato "Modalidade — Dia, dd/mm — hh:mm": o aviso do
//     grupo tira a data da aula daí;
//   - tabela `painel_pacto` (quando o painel do coach existe): o CorePV escreve.
// Este teste reprova a atualização que quebrar isso. Roda a partir da raiz
// do site (o `sincronizar` faz isso antes de todo deploy).

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const RAIZ = process.cwd();
const COLUNAS = ["id", "nome", "telefone", "email", "interesse", "status", "origem", "observacao", "criado_em"];

function sqls(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (n === "node_modules" || n.startsWith(".")) continue;
    if (statSync(p).isDirectory()) out.push(...sqls(p));
    else if (n.endsWith(".sql")) out.push(p);
  }
  return out;
}

const semComentario = (s: string) => s.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");

test("status 'novo' e 'em_contato' continuam existindo no CRM do site", () => {
  const cfg = readFileSync(join(RAIZ, "src/lib/config.ts"), "utf8");
  assert.match(cfg, /status:\s*"novo"/);
  assert.match(cfg, /status:\s*"em_contato"/);
});

test("nenhum SQL do site apaga ou renomeia o que o CorePV usa", () => {
  const arquivos = [...sqls(join(RAIZ, "supabase")), ...sqls(join(RAIZ, "sql")), ...sqls(join(RAIZ, "src/modulos"))];
  assert.ok(arquivos.length > 0, "nenhum .sql achado — rodar da raiz do site");
  for (const f of arquivos) {
    const s = semComentario(readFileSync(f, "utf8")).toLowerCase();
    assert.doesNotMatch(s, /drop\s+table\s+(if\s+exists\s+)?(public\.)?(leads|painel_pacto)\b/, `${f} apaga tabela do contrato`);
    assert.doesNotMatch(s, /alter\s+table\s+(if\s+exists\s+)?(public\.)?leads\s+rename\b/, `${f} renomeia leads`);
    for (const c of COLUNAS) {
      assert.doesNotMatch(s, new RegExp(`alter\\s+table\\s+(if\\s+exists\\s+)?(public\\.)?leads[^;]*drop\\s+column\\s+(if\\s+exists\\s+)?${c}\\b`), `${f} apaga leads.${c}`);
      assert.doesNotMatch(s, new RegExp(`alter\\s+table\\s+(if\\s+exists\\s+)?(public\\.)?leads[^;]*rename\\s+column\\s+${c}\\b`), `${f} renomeia leads.${c}`);
      assert.doesNotMatch(s, new RegExp(`alter\\s+table\\s+(if\\s+exists\\s+)?(public\\.)?leads[^;]*alter\\s+column\\s+${c}\\s+(set\\s+data\\s+)?type\\b`), `${f} muda o tipo de leads.${c}`);
    }
  }
});

test("SQL de módulo compartilhado só acrescenta", () => {
  for (const f of sqls(join(RAIZ, "src/modulos"))) {
    const s = semComentario(readFileSync(f, "utf8")).toLowerCase();
    assert.doesNotMatch(s, /\bdrop\s+(table|column|type|function|index|schema)\b/, `${f}: módulo não apaga nada`);
    assert.doesNotMatch(s, /\btruncate\b|\bdelete\s+from\b/, `${f}: módulo não apaga dado`);
    assert.doesNotMatch(s, /\brename\b/, `${f}: módulo não renomeia`);
    assert.doesNotMatch(s, /alter\s+column\s+\w+\s+(set\s+data\s+)?type/, `${f}: módulo não muda tipo`);
  }
});
