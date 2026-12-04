"use client";

// "Compartilhar no Instagram": botão que abre uma folha (bottom sheet) onde
// a pessoa escolhe o que vai na imagem (chips liga/desliga) e o formato,
// com prévia ao vivo:
//
//   a) Adesivo (sem fundo): PNG transparente com os itens + logo da EVIVA,
//      texto branco com sombra/contorno — para colar em cima da própria foto
//      no Stories. "Copiar adesivo" (clipboard, image/png) → abre o Stories,
//      tira a foto e cola. "Compartilhar" (navigator.share com arquivo) abre
//      a folha do celular, onde o Instagram aparece. "Salvar imagem" baixa.
//   b) Imagem pronta (Stories): 1080x1920 com o fundo da marca. Mesmos
//      botões, menos o copiar (imagem inteira não é adesivo).
//
// Deep link direto para o Stories (instagram-stories://) só existe em app
// nativo; na web o caminho é a folha de compartilhamento ou colar o adesivo.
//
// USO (quem monta os dados: página do atleta, fim do treino no Clube, análise):
//
//   import { CompartilharResultado, type DadosCompartilhar } from "@/components/prova/Compartilhar";
//   const dados: DadosCompartilhar = {
//     nome: "Ana Souza",            // atleta (dupla: "Ana & Bia")
//     treino: "Simulado HYROX",     // nome da prova/treino
//     data: "2026-10-17",           // AAAA-MM-DD (ou já "dd/mm/aaaa")
//     formato: "hyrox",             // "hyrox" | "fortime" | "amrap"
//     tempo_ms: 3_492_000,          // tempo final; null no AMRAP / time cap
//     placar: null,                 // AMRAP ou For Time no cap: "4 rounds + 3 blocos + 25 m"
//     posicao: 3, total: 42,        // posição geral entre os que terminaram (null se não há)
//     categoria: "Feminino · Open",
//     pace: 312_000,                // ms por km (null sem corrida)
//     kcal: 612, fc_max: 182,       // do relógio (null sem relógio)
//     extras: [{ rotulo: "Roxzone est.", valor: "3:12" }], // opcional, chips desligados por padrão
//     selos: ["Melhor tempo do dia"],                       // opcional, faixa acima do número
//     peito: 12,                                            // opcional, só para o nome do arquivo
//   };
//   <CompartilharResultado dados={dados} />
//
// Campo que não existe vai null e o chip some. Tudo que é puro (itens,
// texto, layout, desenho) vive em src/lib/prova/compartilhar.ts, com testes.
//
// Em desenvolvimento, window.__evivaCompartilhar.gerar(formato, ids?)
// devolve o PNG em data URL (para o QA headless olhar o arquivo de verdade).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  itensDisponiveis,
  itensLigados,
  legendaCompartilhar,
  nomeArquivoCompartilhar,
  selecaoPadrao,
  textoCompartilhar,
  type DadosCompartilhar,
  type FontesCompartilhar,
  type FormatoImagem,
} from "@/lib/compartilhar/compartilhar";
import {
  MODELOS,
  OPCOES_PADRAO,
  aplicarModelo,
  candidatosDestaque,
  desenharEstilo,
  itensComDestaque,
  modeloDe,
  normalizarOpcoes,
  type Opcoes,
} from "@/lib/compartilhar/estilo";

export type { DadosCompartilhar } from "@/lib/compartilhar/compartilhar";

type Props = {
  dados: DadosCompartilhar;
  rotulo?: string; // texto do botão (padrão "Compartilhar no Instagram")
  variante?: "cheio" | "ghost" | "compacto";
  className?: string;
  // formato que a folha abre (padrão: adesivo)
  formatoInicial?: FormatoImagem;
  // mostra a legenda pronta com "Copiar legenda" (treino do dia, registro)
  comLegenda?: boolean;
};

type Logo = HTMLImageElement & { width: number; height: number };
type Recursos = { fontes: FontesCompartilhar; logo: Logo | null };

// next/font deixa as famílias resolvidas em variáveis CSS no <html>; o canvas
// aceita a lista como está.
function fontesDoSite(): FontesCompartilhar {
  const css = getComputedStyle(document.documentElement);
  const v = (nome: string, padrao: string) => css.getPropertyValue(nome).trim() || padrao;
  return {
    // números em Montserrat: a serifada tem descendente longo e encosta no rótulo de baixo
    display: v("--font-montserrat", "sans-serif"),
    titulo: v("--font-cormorant", "Georgia, serif"),
    texto: v("--font-montserrat", "sans-serif"),
  };
}

async function carregarImagem(src: string): Promise<Logo | null> {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
    return img.naturalWidth > 0 ? (img as Logo) : null;
  } catch {
    return null;
  }
}

async function carregarRecursos(): Promise<Recursos> {
  const fontes = fontesDoSite();
  // logo da marca (assinatura do kit, transparente); sem ela cai na do cabeçalho
  const logoPronto = carregarImagem("/logo.png");
  try {
    await Promise.all([
      document.fonts.load(`400 300px ${fontes.display}`),
      document.fonts.load(`600 52px ${fontes.titulo}`),
      document.fonts.load(`700 26px ${fontes.texto}`),
      document.fonts.load(`500 26px ${fontes.texto}`),
      document.fonts.load(`600 80px ${fontes.texto}`),
      document.fonts.load(`600 80px ${fontes.titulo}`),
    ]);
    await document.fonts.ready;
  } catch {
    // fonte que não carregou cai no fallback do navegador
  }
  return { fontes, logo: await logoPronto };
}

const paraBlob = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Estilo favorito: fica só neste aparelho (conveniência, nunca dado que
// precise voltar). Leitura e escrita protegidas: aba anônima/bloqueio de
// armazenamento cai no padrão sem quebrar a folha.
const CHAVE_FAVORITO = "eviva-compartilhar-estilo";

function lerFavorito(): Opcoes | null {
  try {
    const t = localStorage.getItem(CHAVE_FAVORITO);
    return t ? normalizarOpcoes(JSON.parse(t)) : null;
  } catch {
    return null;
  }
}

function gravarFavorito(op: Opcoes): boolean {
  try {
    localStorage.setItem(CHAVE_FAVORITO, JSON.stringify({ ...op, fundo: op.fundo === "foto" ? "marca" : op.fundo }));
    return true;
  } catch {
    return false;
  }
}

// O que este navegador consegue fazer (decidido na montagem, no cliente).
type Suporte = { copiar: boolean; compartilhar: boolean };

function detectarSuporte(): Suporte {
  let compartilhar = false;
  try {
    const f = new File([new Uint8Array([137, 80, 78, 71])], "x.png", { type: "image/png" });
    compartilhar = typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [f] });
  } catch {
    compartilhar = false;
  }
  const copiar = typeof ClipboardItem !== "undefined" && !!navigator.clipboard && typeof navigator.clipboard.write === "function";
  return { copiar, compartilhar };
}

export function CompartilharResultado({ dados: dadosProp, rotulo = "Compartilhar no Instagram", variante = "cheio", className = "", formatoInicial = "adesivo", comLegenda = false }: Props) {
  const [aberto, setAberto] = useState(false);
  const [formato, setFormato] = useState<FormatoImagem>(formatoInicial);
  // Quem chama costuma montar `dados` inline, num componente que re-renderiza
  // a cada tick do relógio. Estabilizar por conteúdo evita redesenhar a
  // prévia toda hora (e desenhar duas vezes no mesmo canvas ao mesmo tempo).
  const chave = JSON.stringify(dadosProp);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dados = useMemo(() => dadosProp, [chave]);
  const itens = useMemo(() => itensDisponiveis(dados), [dados]);
  // null = seleção padrão; depois que a pessoa mexe, vira a escolha dela
  // (filtrada pelos ids que ainda existem se os dados mudarem)
  const [escolha, setEscolha] = useState<Set<string> | null>(null);
  const ligados = useMemo(() => {
    if (!escolha) return selecaoPadrao(itens);
    const ids = new Set(itens.map((i) => i.id));
    return new Set([...escolha].filter((id) => ids.has(id)));
  }, [escolha, itens]);
  const [previa, setPrevia] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [suporte, setSuporte] = useState<Suporte>({ copiar: false, compartilhar: false });
  const [op, setOp] = useState<Opcoes>(OPCOES_PADRAO);
  const [personalizar, setPersonalizar] = useState(false);
  const [foto, setFoto] = useState<HTMLImageElement | null>(null);
  const fotoInput = useRef<HTMLInputElement | null>(null);
  const mudar = useCallback(<K extends keyof Opcoes>(k: K, v: Opcoes[K]) => setOp((o) => ({ ...o, [k]: v })), []);
  const recursos = useRef<Promise<Recursos> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const blobAtual = useRef<Blob | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrarAviso = useCallback((texto: string, ms = 4000) => {
    setAviso(texto);
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), ms);
  }, []);

  // Gera a imagem (canvas fora da tela) no formato e seleção pedidos.
  const gerar = useCallback(
    async (fmt: FormatoImagem, sel: Set<string>, opcoes: Opcoes = op): Promise<{ canvas: HTMLCanvasElement; blob: Blob } | null> => {
      const { fontes, logo } = await (recursos.current ??= carregarRecursos());
      const canvas = canvasRef.current ?? (canvasRef.current = document.createElement("canvas"));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      desenharEstilo(ctx, dados, sel, fmt, opcoes, fontes, logo, foto);
      const blob = await paraBlob(canvas);
      return blob ? { canvas, blob } : null;
    },
    [dados, op, foto],
  );

  // prévia ao vivo: redesenha a cada mudança enquanto a folha está aberta
  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    void (async () => {
      const r = await gerar(formato, ligados);
      if (!vivo || !r) return;
      blobAtual.current = r.blob;
      setPrevia((antes) => {
        if (antes) URL.revokeObjectURL(antes);
        return URL.createObjectURL(r.blob);
      });
    })();
    return () => {
      vivo = false;
    };
  }, [aberto, formato, ligados, gerar]);

  // gancho de QA (só em desenvolvimento): devolve o PNG em data URL
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __evivaCompartilhar?: { gerar: (fmt: FormatoImagem, ids?: string[], opcoes?: Partial<Opcoes>) => Promise<string | null>; itens: () => string[] } };
    w.__evivaCompartilhar = {
      gerar: async (fmt, ids, opcoes) => {
        const r = await gerar(fmt, ids ? new Set(ids) : ligados, opcoes ? { ...op, ...opcoes } : op);
        if (!r) return null;
        // do blob (congelado na hora do toBlob), não do canvas, que a prévia
        // pode ter redesenhado nesse meio tempo
        return new Promise<string | null>((res) => {
          const fr = new FileReader();
          fr.onload = () => res(typeof fr.result === "string" ? fr.result : null);
          fr.onerror = () => res(null);
          fr.readAsDataURL(r.blob);
        });
      },
      itens: () => itens.map((i) => i.id),
    };
    return () => {
      delete w.__evivaCompartilhar;
    };
  }, [gerar, ligados, itens, op]);

  // trava a rolagem da página com a folha aberta
  useEffect(() => {
    if (!aberto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, [aberto]);

  function abrir() {
    // o que este navegador sabe fazer é decidido aqui, no toque (cliente),
    // nunca no render: o servidor não tem navigator
    setSuporte(detectarSuporte());
    const fav = lerFavorito();
    if (fav) setOp(fav);
    setAberto(true);
    recursos.current ??= carregarRecursos();
  }

  function alternar(id: string) {
    const n = new Set(ligados);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setEscolha(n);
  }

  // Foto do aluno como fundo da imagem pronta. O iPhone entrega HEIC como
  // JPEG para o <input accept="image/*">; se mesmo assim não abrir, avisa.
  async function escolherFoto(arq: File | undefined) {
    if (!arq) return;
    const url = URL.createObjectURL(arq);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      setFoto(img);
      setFormato("story");
      mudar("fundo", "foto");
    } catch {
      URL.revokeObjectURL(url);
      mostrarAviso("Não deu para abrir essa foto aqui. Tente um print ou outra foto.", 6000);
    }
  }

  function salvarFavorito() {
    mostrarAviso(gravarFavorito(op) ? "Estilo salvo. Da próxima vez já abre assim." : "Não deu para guardar neste navegador.", 4000);
  }

  const indiceModelo = modeloDe(op);
  const destaqueAtual = itensComDestaque(itensLigados(itens, ligados), op.heroi).find((i) => i.heroi)?.id ?? null;
  const opcoesDestaque = candidatosDestaque(itensLigados(itens, ligados));

  // legenda pronta (copiar / ir junto no compartilhar); barata, sem memo
  const legenda = legendaCompartilhar(dados, ligados);

  const arquivo = () => {
    const blob = blobAtual.current;
    return blob ? new File([blob], nomeArquivoCompartilhar(dados, formato), { type: "image/png" }) : null;
  };

  // "Copiar adesivo": no iOS o clipboard.write precisa acontecer dentro do
  // toque — a imagem já está pronta (blobAtual), então é síncrono até o write.
  async function copiar() {
    const blob = blobAtual.current;
    if (!blob || ocupado) return;
    setOcupado(true);
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      mostrarAviso("Adesivo copiado. Abra o Stories, tire sua foto e cole.", 6000);
    } catch {
      mostrarAviso("Não deu para copiar aqui. Use Salvar e cole do rolo da câmera.", 6000);
    } finally {
      setOcupado(false);
    }
  }

  async function compartilhar() {
    const f = arquivo();
    if (!f || ocupado) return;
    setOcupado(true);
    try {
      await navigator.share({ files: [f], title: `${dados.nome} · ${dados.treino}`, text: comLegenda ? legenda : textoCompartilhar(dados, ligados) });
      if (formato === "adesivo") mostrarAviso("No Instagram: Stories, tire a foto e cole o adesivo.", 6000);
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) baixar(f, f.name);
    } finally {
      setOcupado(false);
    }
  }

  async function copiarLegenda() {
    try {
      await navigator.clipboard.writeText(legenda);
      mostrarAviso("Legenda copiada. Cole no Instagram.", 5000);
    } catch {
      mostrarAviso("Não deu para copiar aqui. Segure o texto da legenda e copie.", 6000);
    }
  }

  function salvar() {
    const f = arquivo();
    if (!f) return;
    baixar(f, f.name);
    mostrarAviso(formato === "adesivo" ? "Salvo. No Stories, use o adesivo de foto para colar por cima." : "Salvo. Suba no Stories direto da galeria.", 6000);
  }

  const classeBotao =
    variante === "cheio"
      ? "btn-brand inline-flex w-full items-center justify-center gap-2 py-3 "
      : variante === "ghost"
        ? "btn-ghost inline-flex w-full items-center justify-center gap-2 py-3 "
        : "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:border-brand ";

  return (
    <>
      <button type="button" onClick={abrir} className={classeBotao + className} aria-haspopup="dialog" aria-expanded={aberto}>
        <IconeInstagram />
        <span>{rotulo}</span>
      </button>

      {aberto && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm" onClick={() => setAberto(false)} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Compartilhar no Instagram"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border-t border-line bg-panel shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-3">
              <div className="mx-auto h-1 w-10 rounded-full bg-neutral-700" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-2">
              <h2 className="display text-lg text-white">Compartilhar no Instagram</h2>
              <button type="button" onClick={() => setAberto(false)} className="rounded-md px-2 py-1 text-sm text-neutral-400 hover:text-white" aria-label="Fechar">
                Fechar
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              {/* formato */}
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-black/40 p-1" role="tablist" aria-label="Formato">
                {(
                  [
                    ["adesivo", "Adesivo", "sem fundo, cola na sua foto"],
                    ["story", "Imagem pronta", "1080 x 1920, fundo EVIVA"],
                  ] as const
                ).map(([id, nome, desc]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={formato === id}
                    onClick={() => setFormato(id)}
                    className={`rounded-md px-2 py-2 text-left transition-colors ${formato === id ? "bg-brand text-neutral-950" : "text-neutral-300 hover:bg-white/5"}`}
                  >
                    <span className="block text-sm font-semibold leading-tight">{nome}</span>
                    <span className={`block text-[11px] leading-tight ${formato === id ? "text-neutral-800" : "text-neutral-500"}`}>{desc}</span>
                  </button>
                ))}
              </div>

              {/* prévia num quadro de Stories, com setas para os modelos prontos */}
              <div className="mt-3 flex items-center justify-center gap-2">
                <button type="button" onClick={() => setOp((o) => aplicarModelo(o, (indiceModelo < 0 ? 0 : indiceModelo) - 1))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-xl text-neutral-200 hover:border-brand" aria-label="Modelo anterior">
                  &lsaquo;
                </button>
                <div className="w-[52%] max-w-[220px]">
                  <div
                    className="relative flex aspect-[9/16] items-center justify-center overflow-hidden rounded-xl border border-line bg-black"
                    // adesivo: fundo que imita uma foto (escura ou clara, conforme a cor do texto) só para mostrar que é transparente
                    style={
                      formato === "adesivo"
                        ? { background: op.tinta === "escuro" ? "linear-gradient(160deg, #e9e4dc 0%, #c9c2b6 50%, #f3efe8 100%)" : "linear-gradient(160deg, #6b7c8c 0%, #2b3640 45%, #8a6f4e 100%)" }
                        : undefined
                    }
                    aria-label={formato === "adesivo" ? "Prévia do adesivo sobre uma foto de exemplo" : "Prévia da imagem pronta"}
                  >
                    {previa ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previa} alt="Prévia da imagem que vai ser compartilhada" className="block h-auto max-h-full w-full object-contain" />
                    ) : (
                      <span className="text-xs text-neutral-500">Gerando prévia...</span>
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => setOp((o) => aplicarModelo(o, indiceModelo + 1))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-xl text-neutral-200 hover:border-brand" aria-label="Próximo modelo">
                  &rsaquo;
                </button>
              </div>
              <p className="mt-1.5 text-center text-sm text-neutral-200">
                {indiceModelo >= 0 ? `${indiceModelo + 1} / ${MODELOS.length} · ${MODELOS[indiceModelo].nome}` : "Personalizado"}
              </p>
              <p className="text-center text-[11px] text-neutral-500">
                {formato === "adesivo" ? "Fundo só de exemplo: o adesivo sai transparente." : op.fundo === "foto" ? "Sua foto com os números por cima." : "Imagem 1080 x 1920 pronta para o Stories."}
              </p>

              {/* tamanho: o ajuste mais usado fica sempre à vista */}
              <Opcao titulo="Tamanho">
                <Segmento valor={op.tamanho} onMudar={(v) => mudar("tamanho", v)} opcoes={[["P", "Pequeno"], ["M", "Médio"], ["G", "Grande"]]} />
              </Opcao>

              {/* itens */}
              <Opcao titulo="O que vai na imagem">
                <div className="flex flex-wrap gap-1.5">
                  {itens.map((i) => {
                    const on = ligados.has(i.id);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        role="switch"
                        aria-checked={on}
                        onClick={() => alternar(i.id)}
                        title={i.valor}
                        className={`max-w-full truncate rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          on ? "border-brand bg-brand/15 text-brand" : "border-line bg-black/30 text-neutral-500"
                        }`}
                      >
                        {i.chip}
                      </button>
                    );
                  })}
                </div>
              </Opcao>

              {opcoesDestaque.length > 1 && (
                <Opcao titulo="Número em destaque">
                  <div className="flex flex-wrap gap-1.5">
                    {opcoesDestaque.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() => mudar("heroi", i.id)}
                        aria-pressed={destaqueAtual === i.id}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${destaqueAtual === i.id ? "border-brand bg-brand text-neutral-950" : "border-line bg-black/30 text-neutral-300"}`}
                      >
                        {i.chip}
                      </button>
                    ))}
                  </div>
                </Opcao>
              )}

              {formato === "story" && (
                <>
                  <Opcao titulo="Fundo">
                    <Segmento
                      valor={op.fundo === "foto" && !foto ? "marca" : op.fundo}
                      onMudar={(v) => (v === "foto" && !foto ? fotoInput.current?.click() : mudar("fundo", v))}
                      opcoes={[["marca", "EVIVA"], ["preto", "Preto"], ["foto", foto ? "Sua foto" : "Usar foto"]]}
                    />
                    {foto && op.fundo === "foto" && (
                      <button type="button" onClick={() => fotoInput.current?.click()} className="mt-1.5 text-xs font-semibold text-brand underline-offset-2 hover:underline">
                        Trocar foto
                      </button>
                    )}
                  </Opcao>
                  <Opcao titulo="Posição">
                    <Segmento valor={op.posicao} onMudar={(v) => mudar("posicao", v)} opcoes={[["topo", "Em cima"], ["meio", "Meio"], ["base", "Embaixo"]]} />
                  </Opcao>
                </>
              )}
              <input ref={fotoInput} type="file" accept="image/*" className="hidden" onChange={(e) => { void escolherFoto(e.target.files?.[0]); e.target.value = ""; }} />

              <button
                type="button"
                onClick={() => setPersonalizar((v) => !v)}
                aria-expanded={personalizar}
                className="mt-3 flex w-full items-center justify-between rounded-lg border border-line bg-black/30 px-3 py-2.5 text-left text-sm font-semibold text-neutral-200"
              >
                <span>Personalizar estilo</span>
                <span className="text-neutral-500">{personalizar ? "fechar" : "cor, fonte, cartão..."}</span>
              </button>
              {personalizar && (
                <div className="rounded-b-lg border border-t-0 border-line px-3 pb-3">
                  <Opcao titulo="Arrumação">
                    <Segmento valor={op.arranjo} onMudar={(v) => mudar("arranjo", v)} opcoes={[["pilha", "Número grande"], ["linha", "Em linha"], ["numero", "Só o número"], ["coluna", "Lista"]]} />
                  </Opcao>
                  {(formato === "adesivo" || op.fundo === "foto") && (
                    <Opcao titulo="Cor do texto">
                      <Segmento valor={op.tinta} onMudar={(v) => mudar("tinta", v)} opcoes={[["claro", "Branco (foto escura)"], ["escuro", "Preto (foto clara)"]]} />
                    </Opcao>
                  )}
                  <Opcao titulo="Cor dos rótulos">
                    <Segmento valor={op.destaque} onMudar={(v) => mudar("destaque", v)} opcoes={[["verde", "RosÃ© EVIVA"], ["neutro", "Mesma do texto"]]} />
                  </Opcao>
                  <Opcao titulo="Fonte dos números">
                    <Segmento valor={op.fonte} onMudar={(v) => mudar("fonte", v)} opcoes={[["condensada", "Forte"], ["moderna", "Moderna"], ["leve", "Leve"]]} />
                  </Opcao>
                  <Opcao titulo="Alinhamento">
                    <Segmento valor={op.alinhar} onMudar={(v) => mudar("alinhar", v)} opcoes={[["esquerda", "Esquerda"], ["centro", "Centro"]]} />
                  </Opcao>
                  <Opcao titulo="Assinatura">
                    <Segmento valor={op.assinatura} onMudar={(v) => mudar("assinatura", v)} opcoes={[["logo", "Logo"], ["logo_pequena", "Logo pequena"], ["texto", "Só o @"]]} />
                  </Opcao>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Liga rotulo="Rótulos" ligado={op.rotulos} onMudar={(v) => mudar("rotulos", v)} />
                    <Liga rotulo="Cartão de fundo" ligado={op.cartao} onMudar={(v) => mudar("cartao", v)} />
                  </div>
                </div>
              )}
              <button type="button" onClick={salvarFavorito} className="mt-2 w-full rounded-lg py-2 text-xs font-semibold text-neutral-400 hover:text-white">
                Salvar este estilo como meu padrão
              </button>
              {comLegenda && (
                <div className="mt-3 rounded-lg border border-line bg-black/40 p-3" data-legenda>
                  <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Legenda pronta</p>
                  <p className="mt-1.5 select-all whitespace-pre-line text-sm leading-snug text-neutral-200">{legenda}</p>
                  <button type="button" onClick={() => void copiarLegenda()} className="btn-ghost mt-2 w-full py-2.5 text-sm">
                    Copiar legenda
                  </button>
                </div>
              )}
            </div>

            {/* ações: fixas no pé da folha, sempre à mão por mais que a pessoa role os ajustes */}
            <div className="border-t border-line bg-panel px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
              <p className="mb-2 min-h-[1rem] text-center text-xs text-neutral-400" aria-live="polite">
                {aviso ??
                  (formato === "adesivo"
                    ? suporte.copiar
                      ? "Copie, abra o Stories, tire sua foto e cole."
                      : "Salve, abra o Stories e cole por cima da sua foto com o adesivo de foto."
                    : suporte.compartilhar
                      ? "Compartilhar abre a lista do celular: escolha o Instagram."
                      : "Salve e suba no Stories pela galeria.")}
              </p>
              <div className="flex gap-2">
                {formato === "adesivo" && suporte.copiar ? (
                  <button type="button" onClick={() => void copiar()} disabled={!previa || ocupado} className="btn-brand flex-1 py-3 disabled:opacity-60">
                    Copiar adesivo
                  </button>
                ) : suporte.compartilhar ? (
                  <button type="button" onClick={() => void compartilhar()} disabled={!previa || ocupado} className="btn-brand flex-1 py-3 disabled:opacity-60">
                    Compartilhar
                  </button>
                ) : null}
                {formato === "adesivo" && suporte.copiar && suporte.compartilhar && (
                  <button type="button" onClick={() => void compartilhar()} disabled={!previa || ocupado} className="btn-ghost px-4 py-3 disabled:opacity-60">
                    Enviar
                  </button>
                )}
                <button
                  type="button"
                  onClick={salvar}
                  disabled={!previa || ocupado}
                  className={`${(formato === "adesivo" && suporte.copiar) || suporte.compartilhar ? "btn-ghost px-4" : "btn-brand flex-1"} py-3 disabled:opacity-60`}
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function IconeInstagram() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  );
}

function Opcao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-neutral-400">{titulo}</p>
      {children}
    </div>
  );
}

function Segmento<T extends string>({ valor, onMudar, opcoes }: { valor: T; onMudar: (v: T) => void; opcoes: [T, string][] }) {
  return (
    <div className="flex gap-1 rounded-lg border border-line bg-black/40 p-1" role="radiogroup">
      {opcoes.map(([id, nome]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={valor === id}
          onClick={() => onMudar(id)}
          className={`min-w-0 flex-1 rounded-md px-1.5 py-1.5 text-xs font-semibold leading-tight transition-colors ${valor === id ? "bg-brand text-neutral-950" : "text-neutral-300 hover:bg-white/5"}`}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}

function Liga({ rotulo, ligado, onMudar }: { rotulo: string; ligado: boolean; onMudar: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => onMudar(!ligado)}
      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${ligado ? "border-brand bg-brand/15 text-brand" : "border-line bg-black/30 text-neutral-500"}`}
    >
      {rotulo}: {ligado ? "sim" : "não"}
    </button>
  );
}
