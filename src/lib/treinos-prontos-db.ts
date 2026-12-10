import { supa } from "./db";
import type { TreinoModelo } from "./treinos-prontos";

export async function listarTreinosProntos(): Promise<TreinoModelo[]> {
  const { data, error } = await supa()
    .from("treinos_modelo")
    .select("id, modalidade, nivel, semana, ordem, titulo, conteudo, videos")
    .order("modalidade")
    .order("nivel")
    .order("semana")
    .order("ordem");
  if (error) {
    console.error("[TREINOS_PRONTOS]", error.message);
    return [];
  }
  return (data ?? []) as TreinoModelo[];
}
