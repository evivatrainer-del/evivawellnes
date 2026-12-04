// Registro de treino da aluna (no molde do registro livre do padrão das
// academias): o que treinou, quando, quanto tempo, distância, calorias e
// frequência cardíaca do relógio, e como foi. Puro: validação e montagem dos
// dados do adesivo de compartilhar. Grava na tabela `atividades`.

import type { DadosCompartilhar } from "./compartilhar/compartilhar";

export const TIPOS_REGISTRO = [
  { v: "forca", r: "Força / musculação", habito: "treino" },
  { v: "corrida", r: "Corrida", habito: "treino" },
  { v: "hibrido", r: "Híbrido / HYROX", habito: "treino" },
  { v: "bike", r: "Bike / mountain bike", habito: "treino" },
  { v: "trilha", r: "Trail run / trilha", habito: "treino" },
  { v: "natacao", r: "Natação", habito: "treino" },
  { v: "caminhada", r: "Caminhada", habito: "movimento" },
  { v: "mobilidade", r: "Mobilidade / flow", habito: "mobilidade" },
  { v: "yoga", r: "Yoga / pilates", habito: "mobilidade" },
  { v: "outro", r: "Outro", habito: "treino" },
] as const;

export const COM_DISTANCIA = new Set(["corrida", "bike", "trilha", "natacao", "caminhada"]);

export const rotuloRegistro = (v: string) => TIPOS_REGISTRO.find((t) => t.v === v)?.r ?? v;
export const habitoDoRegistro = (v: string) => TIPOS_REGISTRO.find((t) => t.v === v)?.habito ?? "treino";

// modalidade do treino prescrito -> tipo do registro
export const tipoDaModalidade = (m: string) =>
  ({ forca: "forca", corrida: "corrida", hibrido: "hibrido", mobilidade: "mobilidade", flow: "mobilidade", meditacao: "mobilidade", bike: "bike" })[m] ?? "outro";

// "45" (minutos) ou "1:20" (h:mm) -> segundos
export function lerDuracao(t: string): number | null {
  const s = t.trim();
  if (!s) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60;
  if (/^\d{1,3}$/.test(s)) return Number(s) * 60;
  return NaN;
}

// "5,2" ou "5.2" km -> metros
export function lerKm(t: string): number | null {
  const s = t.trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 1000) : NaN;
}

const inteiro = (t: string) => {
  const s = t.trim();
  if (!s) return null;
  return /^\d{1,5}$/.test(s) ? Number(s) : NaN;
};

export type EntradaRegistro = {
  tipo: string;
  data: string;
  titulo: string | null;
  duracao_s: number | null;
  distancia_m: number | null;
  kcal: number | null;
  fc_media: number | null;
  fc_max: number | null;
  obs: string | null;
};

export function validarRegistro(c: Record<string, string>, hoje: string): { ok: true; e: EntradaRegistro } | { ok: false; erro: string } {
  const tipo = c.tipo ?? "";
  if (!TIPOS_REGISTRO.some((t) => t.v === tipo)) return { ok: false, erro: "Escolha o que você treinou." };
  const data = c.data ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data > hoje) return { ok: false, erro: "A data não pode ser no futuro." };
  const duracao_s = lerDuracao(c.duracao ?? "");
  if (Number.isNaN(duracao_s) || (duracao_s != null && (duracao_s < 60 || duracao_s > 12 * 3600)))
    return { ok: false, erro: "Duração: escreva em minutos (45) ou horas (1:20)." };
  const distancia_m = COM_DISTANCIA.has(tipo) ? lerKm(c.km ?? "") : null;
  if (Number.isNaN(distancia_m) || (distancia_m != null && (distancia_m <= 0 || distancia_m > 300000)))
    return { ok: false, erro: "Confira a distância em km." };
  const kcal = inteiro(c.kcal ?? "");
  const fc_media = inteiro(c.fc_media ?? "");
  const fc_max = inteiro(c.fc_max ?? "");
  if (Number.isNaN(kcal) || (kcal != null && kcal > 10000)) return { ok: false, erro: "Confira as calorias." };
  for (const [v, n] of [[fc_media, "média"], [fc_max, "máxima"]] as const)
    if (Number.isNaN(v) || (v != null && (v < 40 || v > 230))) return { ok: false, erro: `Confira a frequência cardíaca ${n}.` };
  if (fc_media != null && fc_max != null && fc_media > fc_max) return { ok: false, erro: "A FC média não pode passar da máxima." };
  return {
    ok: true,
    e: {
      tipo,
      data,
      titulo: (c.titulo ?? "").trim().slice(0, 80) || null,
      duracao_s,
      distancia_m,
      kcal,
      fc_media,
      fc_max,
      obs: (c.obs ?? "").trim().slice(0, 600) || null,
    },
  };
}

export type Registro = EntradaRegistro & { id: string; user_id: string; treino_id: string | null; criado_em: string };

export const fmtKm = (m: number) => `${(Math.round(m / 100) / 10).toString().replace(".", ",")} km`;
export const fmtDuracao = (s: number) => {
  const min = Math.round(s / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
};

// Dados do adesivo: o número grande é a distância (corrida, bike…) ou a duração
export function dadosCompartilharRegistro(r: Registro, nome: string): DadosCompartilhar {
  const d: DadosCompartilhar = {
    nome,
    treino: (r.titulo || rotuloRegistro(r.tipo)).slice(0, 60),
    data: r.data,
    formato: "fortime",
    tempo_ms: null,
    placar: null,
    posicao: null,
    total: null,
    categoria: "",
    pace: null,
    kcal: r.kcal,
    fc_max: r.fc_max,
    fc_media: r.fc_media,
    duracao_s: r.duracao_s,
  };
  if (r.distancia_m) {
    d.placar = fmtKm(r.distancia_m);
    d.rotulo_heroi = "DISTÂNCIA";
    if (r.duracao_s && r.tipo !== "bike") d.pace = (r.duracao_s * 1000 * 1000) / r.distancia_m;
  } else if (r.duracao_s) {
    d.placar = fmtDuracao(r.duracao_s);
    d.rotulo_heroi = "DURAÇÃO";
    d.duracao_s = null;
  }
  return d;
}
