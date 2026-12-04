// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// O site expõe em src/app/clube/api/tvbox/route.ts: export { GET, POST }.
// GET = hora do servidor (a TV e o controle acertam o relógio por aqui).
// Controle da TV Box (SQL 001 do módulo): o celular do coach manda a ação, o
// servidor aplica com a HORA DO SERVIDOR e grava em `tvbox_estado`; a TV
// recebe pelo Realtime. Só coach/admin (cookie do Clube, checado aqui).
// Corpo: { tela, acao: {tipo, ...} } · { tela, dia: "AAAA-MM-DD" } · { tela, ler: true }
// `tela`: "principal" é a TV de verdade; teste usa outra chave.

import { ehCoach, SEMANA_TURMAS, usuarioAtual } from "@/modulos/ponte";
import { hojeBrt } from "./grade";
import { aulaDoDia, ERRO_MIGRACAO_28, gravarEstadoTv, lerEstadoTv } from "./db";
import { aplicarAcao, lerAcao, telaValida } from "./timer";
import { estadoVigente } from "./tela";
import { TELA_LETREIRO } from "./letreiro";


const erro = (msg: string, status = 400) => Response.json({ erro: msg }, { status });

export async function POST(req: Request) {
  const user = await usuarioAtual();
  if (!user) return erro("Entre no Clube para continuar.", 401);
  if (!ehCoach(user)) return erro("Só coach controla a TV.", 403);

  let corpo: { tela?: unknown; acao?: unknown; dia?: unknown; ler?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return erro("JSON inválido");
  }
  const tela = telaValida(corpo.tela);
  if (!tela) return erro("Tela inválida.");
  // a linha "letreiro" guarda os avisos do admin, não é uma TV
  if (tela === TELA_LETREIRO) return erro("Tela inválida.");

  const { estado, migracao } = await lerEstadoTv(tela);
  if (!migracao) return erro(ERRO_MIGRACAO_28, 503);
  const agora = Date.now();
  if (corpo.ler) return Response.json({ ok: true, estado, agora });

  // turma da grade virou desde o último toque: a ação parte do começo da aula
  let novo = estadoVigente(estado, agora, SEMANA_TURMAS);
  // sem dia no corpo: estado de outro dia (o coach não mexeu hoje) vira o treino de hoje,
  // senão o primeiro toque do dia caía na aula de ontem
  const mexeuHoje = !!estado.data && !!estado.atualizado_em && new Date(estado.atualizado_em).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) === hojeBrt();
  const dia = corpo.dia != null ? String(corpo.dia) : mexeuHoje ? null : hojeBrt();
  if (dia != null) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return erro("Dia inválido.");
    const { dia: d } = await aulaDoDia(dia);
    novo = aplicarAcao(novo, { tipo: "aula", data: dia, aula: d?.aula ?? null }, agora);
  }
  if (corpo.acao != null) {
    const acao = lerAcao(corpo.acao);
    if (!acao) return erro("Ação desconhecida.");
    novo = aplicarAcao(novo, acao, agora);
  }
  if (novo !== estado && corpo.acao == null && corpo.dia == null) novo = estado; // só "virou a turma", sem ação: nada a gravar
  if (novo !== estado) {
    const r = await gravarEstadoTv(novo);
    if (r.erro) return erro(r.erro, 500);
  }
  return Response.json({ ok: true, estado: novo, agora });
}

// Hora do servidor, para TV e o celular do coach corrigirem o próprio relógio.
export async function GET() {
  return Response.json({ agora: Date.now() }, { headers: { "cache-control": "no-store" } });
}
