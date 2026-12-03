# Site da EVIVA

Site da EVIVA Wellness (captação "Quero fazer parte", blog, PARQ) + Clube
(área da aluna: treino do dia, plano individual, registro de treino com foto,
equipes, ranking e feed) + admin (CRM das interessadas, postar os treinos da
semana, planos individuais, PARQ, senhas). Next 16, T## Dados do negócio ficam num arquivo só

`src/lib/config.ts` — nome, WhatsApp, Instagram, e-mail, admins, colunas do
CRM e pontos do Clube. Nada disso é escrito em componente.

Campo vazio no config não vai pro ar: sem WhatsApp configurado, os botões
levam pro Instagram em vez de abrir um link quebrado.

A EVIVA é plataforma online: não existe grade de horários nem aula
experimental. O treino do dia vem do módulo `tvbox` (admin → "Postar os
treinos da semana") e o plano individual de `src/lib/planos.ts`
(admin → "Planos individuais").

## Deploy

Pela CLI do Netlify, com o token da conta da EVIVA:

```bash
NETLIFY_AUTH_TOKEN=... npx netlify-cli deploy --prod --build --site <SITE_ID>
```

O `.github/workflows/deploy.yml` faz o mesmo pelo GitHub Actions, mas só roda
na mão (workflow_dispatch) até os secrets `NETLIFY_AUTH_TOKEN` e
`NETLIFY_SITE_ID` serem cadastrados no repositório (só a dona do repo
consegue). Depois disso, dá pra voltar o gatilho de push na `main`.

⚠️ Plano free: cada publicação gasta crédito. Junte os ajustes e publique
uma vez por dia.

Depois de publicar, a primeira requisição pode dar 502 por cold start.
**Testar duas vezes antes de achar que quebrou.**

oy --prod --build --site <SITE_ID>
```

Depois de publicar, a primeira requisição pode dar 502 ou travar ~11s por
cold start da função. **Testar duas vezes antes de achar que quebrou.**

## Banco

Os `.sql` de `supabase/` rodam no SQL Editor do Supabase (ou pela Management API), na ordem: `00-instalacao-completa.sql`, as `atualizacao-*.sql`, os SQL dos módulos (`src/modulos/*/sql/`) e `planos.sql`.
DDL não sai por PostgREST — a service_role sozinha não cria tabela.

Depois de aplicar, conferir a RLS **em produção**, não no papel:

```bash
# anon NÃO pode ler (vem []) nem escrever (42501)
curl -s "$SUPABASE_URL/rest/v1/leads?select=*" -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
```
