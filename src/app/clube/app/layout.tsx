import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { sair } from "@/lib/actions";
import { ADMIN_EMAILS } from "@/lib/config";
import { ClubNav } from "@/components/clube/ClubNav";
import { AvisoInstalar } from "@/components/clube/AvisoInstalar";

export default async function ClubAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await usuarioAtual();
  if (!user) redirect("/clube/entrar");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-gray-800 bg-gray-950/90 px-4 py-3 backdrop-blur">
        <Link href="/clube/app" className="flex items-center gap-2.5">
          <Image
            src="/logo.png"
            alt="EVIVA"
            width={600}
            height={212}
            className="h-6 w-auto"
          />
          <span className="font-nacelle text-sm font-semibold text-gray-200">
            Clube <span className="text-indigo-400">EVIVA</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          {ADMIN_EMAILS.includes(user.email) && (
            <Link
              href="/clube/app/admin"
              className="rounded-lg border border-indigo-500/50 px-2.5 py-1 text-xs font-semibold text-indigo-400 transition hover:bg-indigo-500 hover:text-white"
            >
              Admin
            </Link>
          )}
          <span className="text-xs font-medium text-gray-400">
            {user.nome.split(" ")[0]}
          </span>
          <form action={sair}>
            <button className="cursor-pointer rounded-lg border border-gray-700/60 px-2.5 py-1 text-xs text-gray-400 transition hover:border-red-500/60 hover:text-red-400">
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1 px-4 pb-28 pt-6">{children}</main>
      <AvisoInstalar />
      <ClubNav />
    </div>
  );
}
