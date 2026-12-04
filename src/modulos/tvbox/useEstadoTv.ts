"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

// Estado da TV Box no navegador: lê `tvbox_estado` direto do Supabase com a
// chave pública (sem custo de função), assina o Realtime da linha da tela e
// corrige o relógio pelo do servidor (mesmo padrão do ProvaProvider: três
// amostras, amostra lenta descartada, de novo a cada 5 min). Poll de 20 s
// por cima do Realtime e recarga quando a rede volta. A TV e o controle do
// coach leem daqui.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clienteProva } from "./cliente";
import { medirOffsetServidor, RTT_MAX_MS } from "./relogio-servidor";
import { estadoDaLinha, type EstadoTv } from "./timer";

const POLL_MS = 20_000;

export function useEstadoTv(url: string, anon: string, tela: string) {
  const [estado, setEstado] = useState<EstadoTv | null>(null);
  // null = ainda não sabe; false = tabela não existe (migração 28)
  const [migracao, setMigracao] = useState<boolean | null>(null);
  const [conectado, setConectado] = useState(false);
  const offset = useRef(0);
  const temOffset = useRef(false);
  const sb = useMemo(() => (url && anon ? clienteProva(url, anon) : null), [url, anon]);

  const recarregar = useCallback(async () => {
    if (!sb) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    try {
      const { data, error } = await sb.from("tvbox_estado").select("*").eq("tela", tela).maybeSingle();
      if (error) {
        if (/does not exist|schema cache|could not find/i.test(error.message)) setMigracao(false);
        return;
      }
      setMigracao(true);
      setEstado(estadoDaLinha(data as Record<string, unknown> | null, tela));
    } catch {
      // rede caiu: mantém o que está na tela
    }
  }, [sb, tela]);

  // relógio do servidor
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const sincronizar = async () => {
      const m = await medirOffsetServidor();
      const ok = !!m && m.rtt <= RTT_MAX_MS;
      if (m && (ok || !temOffset.current)) {
        offset.current = m.offset;
        temOffset.current = true;
      }
      timer = setTimeout(sincronizar, ok ? 5 * 60_000 : 30_000);
    };
    const inicio = setTimeout(() => {
      void sincronizar();
      void recarregar();
    }, 0);
    return () => {
      clearTimeout(inicio);
      if (timer) clearTimeout(timer);
    };
  }, [recarregar]);

  useEffect(() => {
    const voltou = () => void recarregar();
    window.addEventListener("online", voltou);
    const poll = setInterval(recarregar, POLL_MS);
    return () => {
      window.removeEventListener("online", voltou);
      clearInterval(poll);
    };
  }, [recarregar]);

  useEffect(() => {
    if (!sb || migracao === false) return;
    const canal = sb
      .channel(`tvbox-${tela}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tvbox_estado", filter: `tela=eq.${tela}` }, (p) => {
        if (p.eventType === "DELETE") setEstado(estadoDaLinha(null, tela));
        else setEstado(estadoDaLinha(p.new as Record<string, unknown>, tela));
      })
      .subscribe((status) => {
        const ok = status === "SUBSCRIBED";
        setConectado(ok);
        if (ok) void recarregar();
      });
    return () => {
      void sb.removeChannel(canal);
    };
  }, [sb, tela, migracao, recarregar]);

  const agora = useCallback(() => Date.now() + offset.current, []);
  // o controle aplica a resposta da rota na hora (sem esperar o Realtime) e
  // usa a hora do servidor que veio junto para acertar o relógio
  const aplicar = useCallback((e: EstadoTv, agoraServidor?: number) => {
    setEstado(e);
    setMigracao(true);
    if (agoraServidor && !temOffset.current) {
      offset.current = agoraServidor - Date.now();
      temOffset.current = true;
    }
  }, []);

  return { estado, migracao, conectado, agora, recarregar, aplicar };
}

// Hora corrigida que bate a cada `intervalo` ms
export function useAgora(agora: () => number, intervalo = 200): number {
  const [t, setT] = useState(() => agora());
  useEffect(() => {
    const id = setInterval(() => setT(agora()), intervalo);
    return () => clearInterval(id);
  }, [agora, intervalo]);
  return t;
}
