// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Um registro só por WOD (Bruno, 10/11/2026): "Fazer sozinho" (prova solo
// do Clube com os blocos do WOD principal + pós-treino com kcal/FC) e
// "Postar meu resultado" do mesmo WOD viram UMA atividade no dia.
//
// REGRA: a chave é (atleta, dia, WOD principal do treino do dia). Quem chega
// depois atualiza o registro de quem chegou antes, em vez de criar outro:
//   - Postar resultado do WOD principal: procura o registro com o resultado
//     desse bloco; senão, o pós-treino do solo do dia (sem resultado) e
//     preenche o resultado nele.
//   - Pós-treino do solo: procura o registro desse atleta da prova; senão,
//     qualquer registro do mesmo WOD no dia (resultado postado ou outro solo)
//     e liga a prova nele.
//   - O resultado do solo (tempo, rounds) só entra quando o registro não tem
//     resultado postado à mão: o que o atleta digitou nunca é sobrescrito.
// Força e outros blocos seguem um registro por bloco (como antes). O check-in
// automático continua um por dia (checkinAutomatico).
//
// Funções puras: testes em juntar.test.ts.

import type { Bloco, Formato, SituacaoBlocos } from "./blocos";
import { placar as placarBlocos } from "./blocos";
import { fmtTempo } from "./formato";
import { fmtResultado, type Resultado } from "./resultado";

export type RegistroDia = {
  id: string;
  origem: string;
  atleta_id: string | null;
  prova_id: string | null;
  resultado: Resultado | null;
};

const doWod = (r: RegistroDia, wodId: string) => r.resultado?.bloco === wodId || (!r.resultado && r.origem === "treino_do_dia" && !!r.atleta_id);

// Registro que "Postar meu resultado" do bloco deve atualizar (null = criar)
export function registroParaResultado<T extends RegistroDia>(lista: T[], blocoId: string, wodId: string | null): T | null {
  const doBloco = lista.find((r) => r.resultado?.bloco === blocoId);
  if (doBloco) return doBloco;
  if (wodId && blocoId === wodId) return lista.find((r) => doWod(r, wodId)) ?? null;
  return null;
}

// Registro que o pós-treino do solo deve atualizar (null = criar)
export function registroParaSolo<T extends RegistroDia>(lista: T[], atletaId: string, wodId: string | null): T | null {
  const doAtleta = lista.find((r) => r.atleta_id === atletaId);
  if (doAtleta) return doAtleta;
  if (!wodId) return null;
  return lista.find((r) => doWod(r, wodId)) ?? null;
}

// O resultado do solo pode entrar neste registro? (vazio ou já veio de um solo)
export const soloPodePreencher = (r: Pick<RegistroDia, "resultado"> | null): boolean => !r?.resultado || r.resultado.fonte === "solo";

const repsDe = (b: Bloco | undefined) => (b?.unidade === "reps" && typeof b.qtd === "number" ? b.qtd : 0);

// Situação do solo → resultado do WOD. For Time terminado = tempo; no cap =
// reps feitas (soma dos blocos de reps + o que ficou pela metade); AMRAP =
// rounds + reps do round em andamento. O placar do sistema vai no comentário
// (blocos de metros não viram reps).
export function resultadoDoSolo(
  s: Pick<SituacaoBlocos, "feitos" | "total" | "rounds" | "feitosNoRound" | "indices" | "blocoAtual" | "extra" | "noRound">,
  formato: Formato,
  blocos: Bloco[],
  wod: { id: string; titulo: string },
  capS: number | null,
): Resultado | null {
  if (!blocos.length || formato === "hyrox") return null;
  const base = { v: 1 as const, bloco: wod.id, bloco_titulo: wod.titulo.slice(0, 60) || "WOD", nivel: null, turma: null, fonte: "solo" as const };
  const extraReps = s.extra != null && s.extra > 0 && s.blocoAtual != null && blocos[s.blocoAtual]?.unidade === "reps" ? Math.round(s.extra) : 0;
  const texto = `Fazer sozinho: ${placarBlocos(s as SituacaoBlocos, formato, blocos, fmtTempo)}`.slice(0, 200);
  if (formato === "fortime") {
    if (s.feitos >= blocos.length && s.total != null) {
      const t = Math.round(s.total / 1000);
      if (t <= 0 || (capS && t > capS)) return null;
      return { ...base, tipo: "fortime", tempo_s: t, texto: null };
    }
    if (s.feitos === 0 && !extraReps) return null;
    const reps = s.indices.slice(0, s.feitos).reduce((a, i) => a + repsDe(blocos[i]), 0) + extraReps;
    return { ...base, tipo: "fortime", no_cap: true, reps, texto };
  }
  if (s.rounds === 0 && s.noRound === 0 && !extraReps) return null;
  const reps = s.feitosNoRound.reduce((a, i) => a + repsDe(blocos[i]), 0) + extraReps;
  return { ...base, tipo: "amrap", rounds: s.rounds, reps, texto: s.noRound > 0 && reps === 0 ? texto : null };
}

