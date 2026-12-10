import Link from "next/link";
import Image from "next/image";
import { STUDIO, confirmado } from "@/lib/config";
import { QueroComecar } from "@/components/tpl/QueroComecar";
import { LetreiroParceiros } from "@/components/LetreiroParceiros";

export function Footer() {
  return (
    <footer className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 -z-10 -translate-x-1/2"
        aria-hidden="true"
      >
        <Image
          className="max-w-none"
          src="/images/footer-illustration.svg"
          width={1076}
          height={378}
          alt=""
        />
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 justify-between gap-12 py-12 sm:grid-rows-[auto_auto] md:grid-cols-4 md:grid-rows-[auto_auto] md:py-16">
          <div className="col-span-2 md:col-span-1">
            <Image
              src="/logo.png"
              alt={STUDIO.nome}
              width={146}
              height={100}
              className="h-12 w-auto"
            />
            <p className="mt-4 max-w-xs text-sm text-indigo-200/65">
              Treinamento híbrido para mulheres. Corpo forte, mente
              preparada, em todas as fases da vida.
            </p>
          </div>

          <div className="text-sm">
            <h3 className="pb-3 font-medium text-gray-200">A EVIVA</h3>
            <ul className="space-y-2">
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/#missao">Missão</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/#quem-somos">Quem somos</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/#valores">Valores</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/#plataforma">A plataforma</Link></li>
            </ul>
          </div>

          <div className="text-sm">
            <h3 className="pb-3 font-medium text-gray-200">Clube EVIVA</h3>
            <ul className="space-y-2">
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/clube">Como funciona</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/clube/cadastro">Criar conta</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/clube/entrar">Entrar</Link></li>
              {/* O PARQ não tinha link nenhum no site: existia e ninguém
                  chegava nele. O caminho principal segue sendo o link mandado
                  no WhatsApp, mas quem procura tem que achar. */}
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/parq">Assinar meu PARQ</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/blog">Blog</Link></li>
              <li><Link className="text-indigo-200/65 transition hover:text-indigo-300" href="/privacidade">Privacidade</Link></li>
            </ul>
          </div>

          <div className="text-sm">
            <h3 className="pb-3 font-medium text-gray-200">Fale com a gente</h3>
            <ul className="space-y-2">
              <li>
                <QueroComecar className="text-indigo-200/65 transition hover:text-indigo-300" origem="rodape">
                  Quero fazer parte
                </QueroComecar>
              </li>
              {confirmado(STUDIO.instagram) && (
                <li>
                  <a
                    className="text-indigo-200/65 transition hover:text-indigo-300"
                    href={`https://instagram.com/${STUDIO.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    @{STUDIO.instagram}
                  </a>
                </li>
              )}
              {confirmado(STUDIO.email) && (
                <li>
                  <a
                    className="text-indigo-200/65 transition hover:text-indigo-300"
                    href={`mailto:${STUDIO.email}`}
                  >
                    {STUDIO.email}
                  </a>
                </li>
              )}
              {confirmado(STUDIO.endereco) && (
                <li className="text-indigo-200/65">{STUDIO.endereco}</li>
              )}
            </ul>
          </div>
        </div>
        <LetreiroParceiros className="border-t border-gray-800 py-6" />
        <div className="border-t border-gray-800 py-6 text-center text-xs text-indigo-200/50">
          {STUDIO.nomeCompleto} · Luciane Araujo e Karla Ramos
        </div>
      </div>
    </footer>
  );
}
