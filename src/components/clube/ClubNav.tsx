"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/clube/app", rotulo: "Início" },
  { href: "/clube/app/treinos", rotulo: "Treinos" },
  { href: "/clube/app/jardim", rotulo: "Árvore" },
  { href: "/clube/app/comunidade", rotulo: "Comunidade" },
  { href: "/clube/app/perfil", rotulo: "Perfil" },
];

export function ClubNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-800 bg-gray-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl">
        {ABAS.map((aba) => {
          const ativa = aba.href === "/clube/app" ? pathname === aba.href : pathname.startsWith(aba.href);
          return (
            <Link
              key={aba.href}
              href={aba.href}
              className={`min-w-0 flex-1 py-4 text-center text-[11px] font-semibold sm:text-xs transition ${
                ativa ? "text-indigo-400" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {aba.rotulo}
              {ativa && (
                <span className="mx-auto mt-1 block h-0.5 w-8 rounded-full bg-indigo-500" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
