import { PaginaIndicar } from "@/modulos/indicacoes/PaginaIndicar";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";
import { usuarioAtual } from "@/lib/auth";
import { redirect } from "next/navigation";

// Indique um amigo e ganhe: a página mora no módulo compartilhado
// (src/modulos/indicacoes, vem do academia-modulos). Aqui só a rota.
export const dynamic = "force-dynamic";

export default async function IndicarPage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Indicar" />;
  return <PaginaIndicar />;
}
