"use client";

// MÓDULO COMPARTILHADO (academia-modulos/tvbox) — não editar no site.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Cliente do navegador com a chave PÚBLICA (anon). Só lê as tabelas race_*
// (policy de select aberta); não escreve nada. URL e chave chegam por props
// do layout de /prova, lidas do ambiente no servidor.
let instancia: SupabaseClient | null = null;

export function clienteProva(url: string, anon: string): SupabaseClient {
  if (!instancia) {
    instancia = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
  }
  return instancia;
}
