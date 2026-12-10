import { supa } from "./db";
import type { Parceiro } from "./parceiros";

export async function listarParceiros(soAtivos = true): Promise<Parceiro[]> {
  let q = supa().from("parceiros").select("id, nome, logo_url, link, silhueta, ordem, ativo").order("ordem").order("criado_em");
  if (soAtivos) q = q.eq("ativo", true);
  const { data, error } = await q;
  if (error) {
    console.error("[PARCEIROS]", error.message);
    return [];
  }
  return (data ?? []) as Parceiro[];
}
