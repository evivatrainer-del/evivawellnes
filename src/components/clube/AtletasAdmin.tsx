"use client";

import { useState } from "react";
import { resetarSenhaAtleta } from "@/lib/actions";
import type { Atleta } from "@/lib/db";

// Destravar atleta que esqueceu a senha. O Clube não tem recuperação por
// email (exigiria serviço de envio), então o caminho é esse: o admin gera uma
// senha temporária, passa para o atleta, e o atleta troca no perfil dele.
// A senha aparece UMA vez na tela — não fica salva em lugar nenhum legível.
export function AtletasAdmin({ atletas }: { atletas: Atleta[] }) {
  const [busca, setBusca] = useState("");
  const [gerada, setGerada] = useState<{ id: string; senha: string } | null>(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const filtrados = atletas.filter((a) =>
    `${a.nome} ${a.email}`.toLowerCase().includes(busca.trim().toLowerCase())
  );

  async function resetar(a: Atleta) {
    if (!window.confirm(`Gerar senha nova para ${a.nome}? A senha atual dela para de funcionar na hora.`)) return;
    setCarregando(a.id);
    setErro("");
    setGerada(null);
    setCopiado(false);
    const r = await resetarSenhaAtleta(a.id);
    setCarregando(null);
    if (r.erro) setErro(r.erro);
    else if (r.senha) setGerada({ id: a.id, senha: r.senha });
  }

  function zap(a: Atleta, senha: string) {
    const msg = `Fala, ${a.nome.split(" ")[0]}! Sua senha nova do Clube EVIVA: ${senha}\nEntra em https://www.evivawellness.com.br/clube/entrar e troca por uma sua em Perfil.`;
    return `https://wa.me/55${a.whatsapp.replace(/^55/, "")}?text=${encodeURIComponent(msg)}`;
  }

  // sem casca própria: já vem dentro do painel do admin
  return (
    <div>
      <div>
        <p className="text-sm text-gray-500">
          Aluna esqueceu a senha? Gere uma temporária aqui e mande para ela — ela
          troca por uma dele depois, em Perfil. A senha aparece uma vez só nesta tela.
        </p>

        {atletas.length > 6 && (
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou email"
            className="field mt-3"
          />
        )}

        {erro && <p className="mt-2 text-sm text-red-400">{erro}</p>}

        <ul className="mt-3 flex flex-col gap-2">
          {filtrados.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-2 rounded-xl border border-gray-800 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-200">{a.nome}</p>
                <p className="truncate text-xs text-gray-500">{a.email}</p>
              </div>

              {gerada?.id === a.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 font-mono text-sm tracking-widest text-indigo-300">
                    {gerada.senha}
                  </code>
                  <button
                    onClick={() => {
                      void navigator.clipboard.writeText(gerada.senha);
                      setCopiado(true);
                    }}
                    className="cursor-pointer rounded-full border border-gray-700/60 px-3 py-1.5 text-xs text-gray-300 transition hover:border-indigo-500 hover:text-indigo-300"
                  >
                    {copiado ? "Copiado ✓" : "Copiar"}
                  </button>
                  <a
                    href={zap(a, gerada.senha)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-gray-700/60 px-3 py-1.5 text-xs text-gray-300 transition hover:border-indigo-500 hover:text-indigo-300"
                  >
                    Mandar no WhatsApp
                  </a>
                </div>
              ) : (
                <button
                  onClick={() => resetar(a)}
                  disabled={carregando === a.id}
                  className="shrink-0 cursor-pointer rounded-full border border-gray-700/60 px-3 py-1.5 text-xs text-gray-400 transition hover:border-indigo-500 hover:text-indigo-300 disabled:cursor-wait disabled:opacity-50"
                >
                  {carregando === a.id ? "Gerando..." : "Resetar senha"}
                </button>
              )}
            </li>
          ))}
          {filtrados.length === 0 && (
            <li className="rounded-xl border border-dashed border-gray-800 p-3 text-center text-xs text-gray-600">
              Nenhuma aluna com esse nome.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
