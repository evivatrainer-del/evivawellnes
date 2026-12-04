import Link from "next/link";
import Image from "next/image";
import { GA4_ID, STUDIO } from "@/lib/config";

// Política de privacidade. Escrita a partir do que o site REALMENTE coleta —
// tabelas leads, users, checkins, comentarios e parq_respostas. Mexeu em
// coluna de dado pessoal? Atualiza aqui e a data de revisão abaixo.
export const metadata = {
  title: `Política de Privacidade | ${STUDIO.nome}`,
  description:
    `Como a ${STUDIO.nome} coleta, usa e protege os dados pessoais de alunas e visitantes do site.`,
};

const REVISAO = "3 de dezembro de 2026";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="display text-xl text-white">{titulo}</h2>
      <div className="mt-3 flex flex-col gap-3 text-sm leading-relaxed text-neutral-400">
        {children}
      </div>
    </section>
  );
}

function Tabela({
  cabecalho,
  linhas,
}: {
  cabecalho: string[];
  linhas: string[][];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-800">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <thead>
          <tr className="bg-gray-900/60">
            {cabecalho.map((c) => (
              <th key={c} className="px-3 py-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l[0]} className="border-t border-gray-800 align-top">
              {l.map((celula, i) => (
                <td
                  key={i}
                  className={`px-3 py-2 ${i === 0 ? "font-medium text-gray-200" : "text-neutral-400"}`}
                >
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PrivacidadePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Image src="/logo.png" alt="EVIVA Wellness" width={600} height={212} className="h-10 w-auto" />
      </Link>

      <h1 className="display text-3xl text-white">Política de Privacidade</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Última revisão: {REVISAO}
      </p>

      <p className="mt-6 text-sm leading-relaxed text-neutral-400">
        Esta política explica quais dados pessoais a {STUDIO.nome} coleta neste
        site, por que coleta, com quem compartilha e o que você pode exigir da
        gente. Está escrita para ser entendida sem advogado do lado. Se ficar
        alguma dúvida, fala com a gente — o contato está no fim da página.
      </p>

      <Secao titulo="Quem é o responsável pelos seus dados">
        <p>
          O controlador dos dados é a {STUDIO.nomeCompleto}, plataforma de
          treinamento online de Luciane Araujo e Karla Ramos. Para qualquer
          assunto de privacidade, o canal é o e-mail{" "}
          <a href={`mailto:${STUDIO.email}`} className="text-[#dcb3c0] underline">
            {STUDIO.email}
          </a>.
        </p>
      </Secao>

      <Secao titulo="O que coletamos, e por quê">
        <p>
          Só pedimos dado que tem uso concreto. Nada aqui é vendido, e nada é
          usado para finalidade diferente da que está nesta tabela.
        </p>
        <Tabela
          cabecalho={["Situação", "Dados", "Para quê"]}
          linhas={[
            [
              "Você preenche o “Quero fazer parte” ou fala com a gente pelo site",
              "Nome, WhatsApp, e-mail e a faixa de idade (fase da vida).",
              "Entrar em contato, te avisar da abertura da plataforma e montar seu cadastro se você decidir treinar com a gente.",
            ],
            [
              "Você responde as perguntas opcionais do formulário",
              "Objetivo com o treino, experiência anterior e histórico de lesão.",
              "A Lu e a Karla conhecerem o seu momento antes da primeira conversa e pensarem o seu treino.",
            ],
            [
              "Você preenche o PARQ (questionário de prontidão)",
              "Respostas sobre sua saúde, CPF, data de nascimento, nome, WhatsApp, sua assinatura desenhada na tela, além de data, hora, endereço IP e navegador usados no momento da assinatura. Sendo menor de 18: também nome, CPF e parentesco do responsável legal.",
              "Avaliar se você pode treinar sem restrição, orientar cuidado quando alguma resposta pede atenção, e manter o registro assinado dessa declaração.",
            ],
            [
              "Você cria conta no Clube EVIVA",
              "Nome, e-mail, WhatsApp e senha (guardada criptografada, nem nós conseguimos ler). Depois: seus registros de treino com foto, sua equipe, comentários e interações no feed, e o plano individual que a equipe EVIVA escreve para você.",
              "Manter sua conta, seu plano, o ranking e o feed da comunidade funcionando.",
            ],
            [
              "Você comenta num artigo do blog",
              "Nome e o texto do comentário, processados pelo serviço Cusdis.",
              "Publicar o comentário depois de aprovado.",
            ],
          ]}
        />
      </Secao>

      <Secao titulo="Dado de saúde e assinatura: o cuidado extra">
        <p>
          As respostas do PARQ são <strong className="text-gray-200">dado pessoal
          sensível</strong> pela LGPD, e a sua assinatura é o registro de uma
          declaração sua. Por isso esses dois recebem tratamento mais rígido que
          o resto:
        </p>
        <ul className="ml-4 flex list-disc flex-col gap-2">
          <li>
            A base legal é a <strong className="text-gray-200">tutela da saúde</strong> e
            o <strong className="text-gray-200">exercício regular de direitos</strong>{" "}
            (art. 11 da LGPD) — a gente precisa saber se você pode treinar com
            segurança, e precisa poder comprovar que perguntou.
          </li>
          <li>
            Quem vê essas respostas é só quem cuida do seu treino: a Lu e a
            Karla e as coaches da EVIVA. Não vai para marketing e não sai da
            plataforma.
          </li>
          <li>
            Depois de assinado, o PARQ fica{" "}
            <strong className="text-gray-200">travado contra alteração</strong> no
            nosso banco de dados, inclusive por nós. Isso protege você e protege
            a gente: ninguém pode mudar depois o que foi declarado.
          </li>
          <li>
            Cada PARQ assinado ganha um número de protocolo. Você recebe o
            comprovante e pode guardar ou pedir uma cópia quando quiser.
          </li>
        </ul>
      </Secao>

      <Secao titulo="Com quem compartilhamos">
        <p>
          Não vendemos dado pessoal e não passamos seus dados para terceiro usar
          por conta própria. Compartilhamos só com quem opera a estrutura do
          site, e apenas no necessário:
        </p>
        <Tabela
          cabecalho={["Serviço", "Para que serve"]}
          linhas={[
            ["Supabase", "Banco de dados onde os registros ficam guardados."],
            ["Netlify", "Hospedagem do site."],
            ["Cusdis", "Comentários do blog."],
            ["WhatsApp (Meta)", "Canal de atendimento, quando você escolhe falar com a gente por lá."],
          ]}
        />
        <p>
          Compartilhamos também quando a lei ou uma autoridade exigir — e nesse
          caso só o que for exigido.
        </p>
      </Secao>

      <Secao titulo="Quanto tempo guardamos">
        <ul className="ml-4 flex list-disc flex-col gap-2">
          <li>
            <strong className="text-gray-200">Contato que não virou aluna:</strong>{" "}
            até 2 anos desde o último contato, e apagamos antes se você pedir.
          </li>
          <li>
            <strong className="text-gray-200">Dados de aluno e PARQ assinado:</strong>{" "}
            enquanto você treinar com a gente, e por até 5 anos depois de sair.
            Esse prazo existe porque o PARQ é a prova de que a avaliação de
            prontidão foi feita — é o período em que ela pode ser cobrada de nós.
          </li>
          <li>
            <strong className="text-gray-200">Conta do Clube:</strong> enquanto a
            conta existir. Você pode pedir o encerramento quando quiser.
          </li>
        </ul>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          A LGPD te dá direitos que valem aqui sem burocracia. Você pode pedir a
          qualquer momento:
        </p>
        <ul className="ml-4 flex list-disc flex-col gap-2">
          <li>confirmação de que tratamos seus dados, e acesso a eles;</li>
          <li>correção de dado incompleto ou errado;</li>
          <li>
            cópia dos seus dados, inclusive do comprovante do seu PARQ;
          </li>
          <li>
            eliminação dos dados — com uma ressalva honesta: PARQ já assinado e
            registro exigido por lei a gente não pode apagar antes do prazo,
            e vamos te explicar o motivo caso aconteça;
          </li>
          <li>
            informação sobre com quem compartilhamos, e revogação de
            consentimento quando ele for a base do tratamento.
          </li>
        </ul>
        <p>
          Para exercer qualquer um deles, manda um e-mail para{" "}
          <a href={`mailto:${STUDIO.email}`} className="text-[#dcb3c0] underline">
            {STUDIO.email}
          </a>
          . Respondemos em até 15 dias. Se você achar que não resolvemos bem,
          pode reclamar à ANPD (Autoridade Nacional de Proteção de Dados).
        </p>
      </Secao>

      <Secao titulo="Segurança">
        <p>
          Senha é guardada com hash (bcrypt), o site roda todo em HTTPS, o acesso
          administrativo é restrito a e-mails autorizados da equipe, e o registro
          do PARQ assinado é imutável no banco. Nenhum sistema é infalível — se
          acontecer um incidente que possa te trazer risco, avisamos você e a
          ANPD, como a lei manda.
        </p>
      </Secao>

      <Secao titulo="Menores de 18">
        <p>
          A EVIVA é feita para mulheres adultas. Se uma menor de 18 anos for
          aceita, cadastro e PARQ são feitos e assinados pelo responsável legal,
          no melhor interesse da adolescente, como exige o art. 14 da LGPD.
        </p>
      </Secao>

      <Secao titulo="Cookies">
        {/*
          O texto acompanha o interruptor do GA4 (ver GA4_ID no config):
          prometer "sem rastreamento de terceiro" com o Analytics ligado seria
          mentira publicada — e esta política só descreve o que o site faz DE
          VERDADE.
        */}
        {GA4_ID ? (
          <>
            <p>
              Existe um cookie técnico de sessão, criado só quando você entra
              na sua conta do Clube, que serve para te manter logado. Sem ele o
              login não funciona.
            </p>
            <p>
              Usamos também o <strong>Google Analytics</strong> para medir
              visitas: quantas pessoas acessam, de onde vêm e quais páginas
              veem. Esses dados são estatísticos e não incluem nada que você
              digita nos formulários. Se preferir navegar sem essa medição,
              extensões de bloqueio de rastreadores funcionam normalmente aqui.
            </p>
          </>
        ) : (
          <p>
            Não usamos cookie de publicidade nem rastreamento de terceiro no
            site. Existe um cookie técnico de sessão, criado só quando você
            entra na sua conta do Clube, que serve para te manter logado. Sem
            ele o login não funciona.
          </p>
        )}
      </Secao>

      <Secao titulo="Mudanças nesta política">
        <p>
          Se mudar algo relevante no que coletamos ou em como usamos, atualizamos
          esta página e a data de revisão no topo. Mudança que afete dado
          sensível é avisada de forma ativa, não só publicada aqui.
        </p>
      </Secao>

      <div className="mt-10 rounded-2xl border border-gray-800 bg-gray-900/40 p-4">
        <p className="text-sm text-gray-300">
          Ficou com dúvida sobre seus dados?
        </p>
        <p className="mt-1 text-sm text-neutral-400">
          {STUDIO.email} — ou chama a gente no Instagram @{STUDIO.instagram}.
        </p>
      </div>

      <Link href="/" className="mt-8 inline-block text-sm text-neutral-500 underline">
        Voltar para o site
      </Link>
    </main>
  );
}
