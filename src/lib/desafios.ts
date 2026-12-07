// Desafios com prêmio (criados pelo admin). Regras de quem ganha:
//   meta       → toda aluna que cuidar da árvore em `meta_dias` dias do desafio
//   ranking    → as `top_n` com mais dias cuidados (empate: mais folhas)
//   sem_premio → só a jornada, sem prêmio
// "Dia cuidado" = dia com pelo menos 1 hábito marcado (a régua da árvore).

import { pesoDoHabito } from "./jardim";
import { supa, type Challenge } from "./db";
import { ADMIN_EMAILS } from "./config";

export type Desafio = Challenge & { premio: string | null; regra: "meta" | "ranking" | "sem_premio"; meta_dias: number | null; top_n: number | null };

export async function listarDesafios(): Promise<Desafio[]> {
  const { data, error } = await supa().from("challenges").select("*").order("inicio", { ascending: false });
  if (error) return [];
  return (data ?? []) as Desafio[];
}

export async function desafioAtual(): Promise<Desafio | null> {
  const { data } = await supa().from("challenges").select("*").eq("ativo", true).order("inicio", { ascending: false }).limit(1).maybeSingle();
  return (data as Desafio | null) ?? null;
}

const dia = (iso: string) => iso.slice(0, 10);

export type Classificada = { user_id: string; nome: string; dias: number; folhas: number; ganhou: boolean };

export async function classificacao(d: Desafio): Promise<Classificada[]> {
  const [hab, users] = await Promise.all([
    // "Não fiz" (nivel 1) é registro, não cuidado: fica fora do desafio
    supa().from("habitos").select("user_id, data, nivel").gte("data", dia(d.inicio)).lte("data", dia(d.fim)).or("nivel.is.null,nivel.gte.2"),
    supa().from("users").select("id, nome, email"),
  ]);
  const porAluna = new Map<string, { dias: Set<string>; folhas: number }>();
  for (const h of hab.data ?? []) {
    const k = h.user_id as string;
    if (!porAluna.has(k)) porAluna.set(k, { dias: new Set(), folhas: 0 });
    const a = porAluna.get(k)!;
    a.dias.add(h.data as string);
    a.folhas += pesoDoHabito(h.nivel as number | null);
  }
  const nomes = new Map((users.data ?? []).map((u) => [u.id as string, u.nome as string]));
  const equipe = new Set((users.data ?? []).filter((u) => ADMIN_EMAILS.includes(u.email as string)).map((u) => u.id as string));
  const lista = [...porAluna.entries()]
    .filter(([user_id]) => !equipe.has(user_id))
    .map(([user_id, a]) => ({ user_id, nome: nomes.get(user_id) ?? "Aluna", dias: a.dias.size, folhas: a.folhas, ganhou: false }))
    .sort((a, b) => b.dias - a.dias || b.folhas - a.folhas);
  lista.forEach((c, i) => {
    c.ganhou =
      d.regra === "meta" ? !!d.meta_dias && c.dias >= d.meta_dias : d.regra === "ranking" ? !!d.top_n && i < d.top_n && c.dias > 0 : false;
  });
  return lista;
}

export function regraEmTexto(d: Pick<Desafio, "regra" | "meta_dias" | "top_n" | "premio">): string {
  if (d.regra === "meta" && d.meta_dias) return `Cuidou da árvore em ${d.meta_dias} dias do desafio, ganhou${d.premio ? `: ${d.premio}` : ""}.`;
  if (d.regra === "ranking" && d.top_n)
    return `As ${d.top_n} mais constantes ganham${d.premio ? `: ${d.premio}` : ""}.`;
  return "Desafio de constância, sem prêmio.";
}
