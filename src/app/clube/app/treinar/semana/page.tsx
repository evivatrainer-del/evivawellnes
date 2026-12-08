// Treino da comunidade (para todas): cópia EVIVA da página do módulo tvbox.
import { PaginaSemana } from "@/components/eviva/PaginaSemana";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";
import { usuarioAtual } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export default async function Page(props: Parameters<typeof PaginaSemana>[0]) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Treino da comunidade" />;
  return <PaginaSemana {...props} />;
}
