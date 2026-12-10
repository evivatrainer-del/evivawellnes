// Rótulos e utilidades de exibição dos treinos (seguro para o navegador).
export const MODALIDADES = [
  { v: "forca", r: "Força" },
  { v: "corrida", r: "Corrida" },
  { v: "condicionamento", r: "Condicionamento" },
  { v: "hibrido", r: "Híbrido / HYROX" },
  { v: "mobilidade", r: "Mobilidade" },
  { v: "flow", r: "Flow" },
  { v: "meditacao", r: "Meditação e respiração" },
  { v: "bike", r: "Bike" },
  { v: "outro", r: "Outro" },
] as const;

export const rotuloModalidade = (v: string) => MODALIDADES.find((m) => m.v === v)?.r ?? v;

export const dataCurta = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).replace(".", "");
