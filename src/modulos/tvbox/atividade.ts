// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.
// Regras puras das atividades do aluno (tabela `atividades`, migração 24):
// tipos aceitos, validação dos campos que vêm do formulário ou do relógio,
// e helpers de data/duração. Sem banco: testável com `npx tsx --test`.

export const TIPOS: readonly string[] = ["treino", "aula", "corrida", "bike", "natacao", "musculacao", "outro"];
export const ORIGENS: readonly string[] = ["manual", "prova", "treino_do_dia"];

// tipos que têm distância (km)
export const TIPOS_COM_DISTANCIA: readonly string[] = ["corrida", "bike", "natacao"];

export const ROTULOS_TIPO: Record<string, string> = {
  treino: "Treino",
  aula: "Aula na academia",
  corrida: "Corrida",
  bike: "Bike",
  natacao: "Natação",
  musculacao: "Musculação",
  outro: "Outro",
};

export type EntradaAtividade = {
  tipo?: unknown;
  origem?: unknown;
  data?: unknown; // AAAA-MM-DD
  titulo?: unknown;
  duracao_s?: unknown;
  distancia_m?: unknown;
  kcal?: unknown;
  fc_max?: unknown;
  fc_media?: unknown;
  obs?: unknown;
  prova_id?: unknown;
  atleta_id?: unknown;
};

export type AtividadeValida = {
  tipo: string;
  origem: string;
  data: string;
  titulo: string | null;
  duracao_s: number | null;
  distancia_m: number | null;
  kcal: number | null;
  fc_max: number | null;
  fc_media: number | null;
  obs: string | null;
  prova_id: string | null;
  atleta_id: string | null;
};

export const ERRO_MIGRACAO_24 = "Falta rodar o SQL do módulo TV Box no Supabase (src/modulos/tvbox/sql/001-tvbox.sql)";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "" / null / undefined → null; número (aceita vírgula) → number; senão NaN
export function numeroOuNulo(v: unknown): number | null {
  if (v == null) return null;
  const s = String(v).trim().replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

// dias entre duas datas AAAA-MM-DD (positivo = `a` depois de `b`)
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);
}

// "h:mm" ou "mm" → segundos; inválido → NaN; vazio → null
export function duracaoDeTexto(v: unknown): number | null {
  if (v == null) return null;
  const s = String(v).trim();
  if (s === "") return null;
  const hm = /^(\d{1,2}):(\d{1,2})$/.exec(s);
  if (hm) {
    const min = Number(hm[2]);
    if (min > 59) return NaN;
    return Number(hm[1]) * 3600 + min * 60;
  }
  if (/^\d{1,3}$/.test(s)) return Number(s) * 60;
  return NaN;
}

// Máscara do campo de duração enquanto digita. O teclado numérico do iPhone
// não tem ":": "45" fica 45 (minutos), "130" vira "1:30", "0045" vira "0:45".
// Sempre a partir dos dígitos: "1:30" digitado no Android dá o mesmo.
export function mascaraHoraMin(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length <= 2 ? d : `${Number(d.slice(0, -2))}:${d.slice(-2)}`;
}

// segundos → "h:mm" para o campo do formulário
export function duracaoParaTexto(s: number | null | undefined): string {
  if (s == null || s <= 0) return "";
  const min = Math.round(s / 60);
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
}

// Valida tudo que chega. `hoje` em AAAA-MM-DD (BRT). Devolve o registro
// pronto para o banco ou a mensagem de erro (uma só, a primeira que achar).
export function validarAtividade(e: EntradaAtividade, hoje: string): { ok: true; valor: AtividadeValida } | { ok: false; erro: string } {
  const tipo = String(e.tipo ?? "").trim().toLowerCase();
  if (!TIPOS.includes(tipo)) return { ok: false, erro: "Escolha o tipo de treino." };
  const origem = String(e.origem ?? "manual").trim().toLowerCase() || "manual";
  if (!ORIGENS.includes(origem)) return { ok: false, erro: "Origem inválida." };

  const data = String(e.data ?? hoje).trim() || hoje;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T00:00:00Z`))) return { ok: false, erro: "Data inválida." };
  const dif = diasEntre(data, hoje);
  if (dif > 0) return { ok: false, erro: "A data não pode ser no futuro." };
  if (dif < -60) return { ok: false, erro: "Só dá para registrar treino dos últimos 60 dias." };

  const titulo = String(e.titulo ?? "").trim().slice(0, 120) || null;
  const obs = String(e.obs ?? "").trim().slice(0, 500) || null;

  const duracao_s = typeof e.duracao_s === "number" ? e.duracao_s : numeroOuNulo(e.duracao_s);
  if (duracao_s != null && (Number.isNaN(duracao_s) || duracao_s < 0 || duracao_s > 24 * 3600)) return { ok: false, erro: "Duração inválida (use h:mm, até 24 h)." };

  const distancia_m = numeroOuNulo(e.distancia_m);
  if (distancia_m != null && (Number.isNaN(distancia_m) || distancia_m < 0 || distancia_m > 1_000_000)) return { ok: false, erro: "Distância inválida." };

  const kcal = numeroOuNulo(e.kcal);
  if (kcal != null && (Number.isNaN(kcal) || kcal < 0 || kcal > 10000)) return { ok: false, erro: "Calorias: entre 0 e 10.000." };

  const fc_max = numeroOuNulo(e.fc_max);
  if (fc_max != null && (Number.isNaN(fc_max) || fc_max < 40 || fc_max > 250)) return { ok: false, erro: "FC máxima: entre 40 e 250 bpm." };

  const fc_media = numeroOuNulo(e.fc_media);
  if (fc_media != null && (Number.isNaN(fc_media) || fc_media < 40 || fc_media > 250)) return { ok: false, erro: "FC média: entre 40 e 250 bpm." };
  if (fc_media != null && fc_max != null && fc_media > fc_max) return { ok: false, erro: "A FC média não pode passar da FC máxima." };

  const prova_id = e.prova_id ? String(e.prova_id) : null;
  const atleta_id = e.atleta_id ? String(e.atleta_id) : null;
  if ((prova_id && !UUID.test(prova_id)) || (atleta_id && !UUID.test(atleta_id))) return { ok: false, erro: "Prova inválida." };

  return {
    ok: true,
    valor: {
      tipo,
      origem,
      data,
      titulo,
      duracao_s: duracao_s == null ? null : Math.round(duracao_s),
      distancia_m: distancia_m == null ? null : Math.round(distancia_m),
      kcal: kcal == null ? null : Math.round(kcal),
      fc_max: fc_max == null ? null : Math.round(fc_max),
      fc_media: fc_media == null ? null : Math.round(fc_media),
      obs,
      prova_id,
      atleta_id,
    },
  };
}

// km digitado ("5,2") → metros; vazio → null; inválido → NaN
export function kmParaMetros(v: unknown): number | null {
  const n = numeroOuNulo(v);
  return n == null || Number.isNaN(n) ? n : Math.round(n * 1000);
}

// Erro do PostgREST por tabela/coluna da migração 24 ausente
const limparNome = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Quem pode salvar o pós-treino de um atleta da prova: o dono da conta ou, na
// dupla (nome "A & B"), o parceiro, pelo nome inteiro ou pelo primeiro nome
// igual ao que o criador digitou. Qualquer outro logado com o link é recusado
// (QA 23/10: ganhava treino e check-in na própria ficha).
export function podeSalvarPosTreino(atleta: { user_id?: string | null; dupla?: boolean | null; nome?: string | null }, user: { id: string; nome: string }): boolean {
  if (!!atleta.user_id && atleta.user_id === user.id) return true;
  if (!atleta.dupla) return false;
  const partes = String(atleta.nome ?? "").split("&").slice(1).map(limparNome).filter(Boolean);
  const meu = limparNome(user.nome);
  const primeiro = meu.split(" ")[0];
  if (!primeiro) return false;
  return partes.some((p) => p === meu || p.split(" ")[0] === primeiro);
}

export function semMigracao24(msg: string | null | undefined): boolean {
  return !!msg && /atividades|treino_do_dia|atividade_id|challenge_id|foto/i.test(msg) && /does not exist|schema cache|not-null|null value/i.test(msg);
}
