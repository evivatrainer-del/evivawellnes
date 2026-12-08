// Treino do dia da comunidade para aluna: cópia EVIVA da página do módulo tvbox.
import { PaginaAula } from "@/components/eviva/PaginaAula";
import { temPlano } from "@/lib/acesso";
import { Bloqueado } from "@/components/clube/Bloqueado";
import { usuarioAtual } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export default async function Page(props: Parameters<typeof PaginaAula>[0]) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  if (!temPlano(user)) return <Bloqueado user={user} area="Treino da comunidade" />;
  return <PaginaAula {...props} />;
}
