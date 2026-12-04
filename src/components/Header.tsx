import Link from "next/link";
import Image from "next/image";
import { STUDIO } from "@/lib/config";
import { QueroComecar } from "@/components/tpl/QueroComecar";

export function Header() {
  return (
    <header className="z-30 mt-2 w-full md:mt-5">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative flex h-14 items-center justify-between gap-3 rounded-2xl border border-gray-700/60 bg-gray-900/90 px-3 after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:backdrop-blur-xs">
          <div className="flex flex-1 items-center">
            <Link href="/" className="flex items-center">
              <Image
                src="/logo.png"
                alt={STUDIO.nomeCompleto}
                width={600}
                height={212}
                className="h-8 w-auto"
                priority
              />
            </Link>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-gray-300 md:flex">
            <Link href="/#quem-somos" className="transition hover:text-indigo-300">
              Quem somos
            </Link>
            <Link href="/#plataforma" className="transition hover:text-indigo-300">
              Plataforma
            </Link>
            <Link href="/clube" className="transition hover:text-indigo-300">
              Clube
            </Link>
            <Link href="/blog" className="transition hover:text-indigo-300">
              Blog
            </Link>
          </nav>

          <ul className="flex flex-1 items-center justify-end gap-3">
            {/* No celular o canto direito é "Entrar" (quem já é do Clube vai direto
                para o login); o "Quero fazer parte" fica no hero e no rodapé. */}
            <li>
              <Link
                href="/clube/entrar"
                className="btn-sm relative border border-gray-700/60 bg-linear-to-b from-gray-800 to-gray-800/60 py-[5px] font-semibold text-gray-100 transition hover:border-gray-600 sm:font-normal sm:text-gray-300"
              >
                Entrar
              </Link>
            </li>
            <li className="hidden sm:block">
              <QueroComecar
                origem="header"
                className="btn-sm bg-linear-to-t from-indigo-600 to-indigo-500 py-[5px] font-semibold text-white shadow-[inset_0px_1px_0px_0px_--theme(--color-white/.16)]"
              >
                Quero fazer parte
              </QueroComecar>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
