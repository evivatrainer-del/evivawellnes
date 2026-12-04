import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { anamneseDe } from "@/lib/jornada";
import { FormAnamnese } from "@/components/clube/FormAnamnese";

export const dynamic = "force-dynamic";

export default async function AnamnesePage() {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");
  const a = await anamneseDe(user.id);
  return <FormAnamnese nome={user.nome.split(" ")[0]} inicial={a?.respostas ?? {}} jaConcluida={!!a?.concluida} />;
}
