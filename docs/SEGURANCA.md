# Segurança no Racha

Este documento explica **o que** protege o app, **onde** está no código e
**como foi testado**. A organização segue as categorias do
[OWASP Top 10](https://owasp.org/www-project-top-ten/), a lista de referência
das falhas mais comuns em aplicações web.

## Controle de acesso (a falha nº 1 da web)

| Proteção | Onde |
| --- | --- |
| Páginas de grupo exigem login (checagem rápida) | `src/proxy.ts` |
| Toda leitura/escrita confere sessão e se a pessoa é membro do grupo | `src/lib/dal.ts` |
| Quem não é do grupo recebe "não encontrado", não "acesso negado" (não revela que o grupo existe) | `requireGroupMember` em `src/lib/dal.ts` |
| Uma despesa só pode ser apagada se for **do grupo informado** (anti-IDOR) e por quem a lançou ou pelo dono | `deleteExpense` em `src/app/grupos/actions.ts` |
| Quem pagou e quem divide uma despesa precisam ser membros do grupo | `addExpense` |
| Só quem paga ou recebe pode registrar um pagamento | `recordSettlement` |
| Só o dono pode gerar um novo link de convite | `regenerateInvite` |

**Testado:** um terceiro usuário, logado mas fora do grupo, abriu a URL do
grupo e recebeu a página "não encontrada", sem nenhum dado do grupo.

## Autenticação

| Proteção | Onde |
| --- | --- |
| Biblioteca consagrada (Better Auth) em vez de login caseiro | `src/lib/auth.ts` |
| Senha guardada só como hash scrypt | Better Auth, tabela `account` |
| Senha de 8 a 128 caracteres | `emailAndPassword` em `src/lib/auth.ts` |
| Rate limit: 5 logins e 3 cadastros por minuto por IP | `rateLimit` em `src/lib/auth.ts` |
| Mensagem de erro genérica ("e-mail ou senha incorretos") | `src/components/auth-form.tsx` |
| Sessão em cookie `httpOnly`, expira em 7 dias | Better Auth + `session` em `src/lib/auth.ts` |

**Testado:** 7 tentativas seguidas de senha errada → as 5 primeiras deram 401 e
as seguintes, **429 (Too Many Requests)**. No banco, a coluna de senha contém
apenas o hash.

## CSRF (requisição forjada a partir de outro site)

O Better Auth recusa requisições cuja origem não é o próprio app, e as Server
Actions do Next.js também comparam a origem da requisição.

**Testado:** um login com a senha **correta**, mas com
`Origin: https://site-malicioso.com`, recebeu **403 Invalid origin**.

## Injeção (SQL injection) e validação de entrada

- Todas as consultas usam o Prisma, que envia os valores separados do SQL
  (consultas parametrizadas). Não existe SQL montado com texto do usuário.
- Todo formulário passa por um schema Zod (`src/lib/validation.ts`): tamanho
  máximo de texto, valores positivos, teto de R$ 1.000.000, datas válidas.
- O React escapa automaticamente o que é exibido na tela, o que evita XSS.

## Criptografia e segredos

- `BETTER_AUTH_SECRET` fica só no `.env`, que está no `.gitignore`.
- As variáveis de ambiente são validadas na subida do servidor (`src/lib/env.ts`).
- Arquivos com segredos usam `import "server-only"`: se alguém importar por
  engano num componente do navegador, o build falha.
- Código de convite com 128 bits do gerador criptográfico (`src/lib/invite.ts`).
  `Math.random()` não serve para isso, porque é previsível.

## Configuração do servidor

Cabeçalhos enviados em toda resposta (`next.config.ts`):

| Cabeçalho | Para quê |
| --- | --- |
| `X-Frame-Options: DENY` + `frame-ancestors 'none'` | Impede clickjacking (o app embutido escondido em outro site) |
| `X-Content-Type-Options: nosniff` | O navegador não "adivinha" o tipo de arquivo |
| `Referrer-Policy: strict-origin-when-cross-origin` | Não vaza a URL completa para sites externos |
| `Permissions-Policy` | Bloqueia câmera, microfone e localização |
| sem `X-Powered-By` | Não anuncia a tecnologia usada |

## Redirecionamento aberto (open redirect)

Depois do login a pessoa volta para `?next=...`. Só aceitamos caminhos
internos: `https://...`, `//site.com` e `/\site.com` são recusados
(`src/lib/safe-redirect.ts`, com testes em `src/lib/validation.test.ts`).

## Dependências (cadeia de suprimentos)

- `npm audit` sem vulnerabilidades. Duas dependências indiretas com falha
  conhecida (`mysql2` e `effect`) foram forçadas para versões corrigidas via
  `overrides` no `package.json`.
- O npm bloqueia scripts de instalação por padrão. Só foram liberados os do
  Prisma e do driver SQLite (`allowScripts` no `package.json`).
- Dependabot abre PRs semanais de atualização (`.github/dependabot.yml`).
- O workflow de CI roda com permissão somente de leitura.

## Limitações conhecidas

Ser honesto sobre o que falta também é segurança:

- **Sem verificação de e-mail nem recuperação de senha** (precisa de um
  serviço de envio de e-mail).
- **O rate limit fica na memória do servidor**: zera quando o servidor
  reinicia e não é compartilhado entre várias instâncias. Em produção com
  várias instâncias, o ideal é guardar no banco ou num Redis.
- **Página de grupo alheio responde HTTP 200** com o conteúdo de "não
  encontrado". Como a página é enviada em streaming, o código de status já
  saiu quando a checagem termina. Nenhum dado é exposto.
- **A tela de cadastro informa se o e-mail já tem conta**, o que permite
  descobrir quem usa o app. É uma troca comum entre segurança e usabilidade.
