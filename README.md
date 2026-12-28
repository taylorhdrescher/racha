# 💸 Racha

[![CI](https://github.com/taylorhdrescher/racha/actions/workflows/ci.yml/badge.svg)](https://github.com/taylorhdrescher/racha/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

**Divida as contas com a galera sem treta.** O Racha organiza as despesas de
grupos (república, viagem, churrasco) e calcula exatamente quem deve pagar
quem, com o menor número de transferências possível.

![Tela de um grupo no Racha](docs/tela-grupo.jpg)

## Funcionalidades

- **Cadastro e login** com e-mail e senha
- **Grupos** com convite por link secreto (o dono pode gerar um link novo e invalidar o antigo)
- **Despesas** divididas igualmente entre as pessoas escolhidas, **sem perder nenhum centavo**
- **Saldos** de cada pessoa em tempo real
- **"Como acertar"**: sugestão de pagamentos que zera todas as dívidas em no máximo _N − 1_ transferências
- **Registro de pagamentos** ("marcar como pago")

## Tecnologias

| Camada | Tecnologia | Por quê |
| --- | --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions, Cache Components) | Frontend e backend no mesmo projeto, com renderização no servidor |
| Linguagem | TypeScript (modo `strict`) | Erros pegos antes de rodar |
| Estilo | Tailwind CSS 4 | Estilização rápida e consistente |
| Banco de dados | SQLite + [Prisma 7](https://www.prisma.io) | Consultas com tipos, migrações versionadas |
| Autenticação | [Better Auth](https://www.better-auth.com) | Login seguro sem reinventar a roda |
| Validação | [Zod 4](https://zod.dev) | Nada entra no banco sem ser validado |
| Testes | [Vitest](https://vitest.dev) | 40 testes das regras de negócio e de segurança |
| CI | GitHub Actions + Dependabot | Lint, tipos, testes e build a cada push |

## Como rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
# 1. Baixar o código
git clone https://github.com/taylorhdrescher/racha.git
cd racha

# 2. Instalar as dependências (também gera o cliente do Prisma)
npm install

# 3. Criar o arquivo de configuração a partir do exemplo
cp .env.example .env
#    e trocar BETTER_AUTH_SECRET por uma chave aleatória:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 4. Criar o banco de dados local
npm run db:migrate

# 5. Rodar
npm run dev
```

Abra <http://localhost:3000>, crie uma conta e um grupo. Para testar com mais
de uma pessoa, abra o link de convite numa janela anônima e crie outra conta.

### Scripts úteis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Roda os testes |
| `npm run lint` | Procura problemas no código |
| `npm run typecheck` | Confere os tipos do TypeScript |
| `npm run build` | Build de produção |
| `npm run db:studio` | Abre uma interface visual do banco de dados |

## Estrutura do projeto

```
src/
├── app/                      # Rotas (cada pasta é uma URL)
│   ├── page.tsx              # /            página inicial
│   ├── entrar/ cadastro/     # /entrar e /cadastro
│   ├── grupos/
│   │   ├── page.tsx          # /grupos      lista de grupos
│   │   ├── actions.ts        # Server Actions (todas as escritas no banco)
│   │   └── [id]/page.tsx     # /grupos/:id  página do grupo
│   ├── convite/[code]/       # /convite/:código
│   └── api/auth/[...all]/    # rotas do Better Auth
├── components/               # Componentes reutilizáveis
├── lib/
│   ├── money.ts              # Regras de dinheiro (funções puras + testes)
│   ├── validation.ts         # Schemas do Zod
│   ├── dal.ts                # Data Access Layer: quem é você e o que pode ver
│   ├── groups.ts             # Consultas de leitura
│   ├── auth.ts               # Configuração do login
│   ├── db.ts / env.ts        # Conexão com o banco e variáveis de ambiente
│   └── safe-redirect.ts      # Proteção contra open redirect
└── proxy.ts                  # Redireciona visitantes sem sessão para o login
prisma/
├── schema.prisma             # Desenho do banco de dados
└── migrations/               # Histórico de mudanças do banco
```

## Decisões técnicas

- **Dinheiro em centavos (inteiros).** Em ponto flutuante, `0.1 + 0.2` dá
  `0.30000000000000004`. Guardando centavos como `Int`, a conta sempre fecha.
- **Divisão sem perder centavo.** R$ 10,00 para 3 pessoas vira 3,34 + 3,33 + 3,33.
  Os centavos que sobram são distribuídos, e a soma é sempre igual ao total.
- **Algoritmo guloso para acertar as contas.** Quem mais deve paga quem mais
  tem a receber, até zerar. Com N pessoas, são no máximo N − 1 pagamentos.
- **Regras de negócio em funções puras** (`src/lib/money.ts`). Sem banco e sem
  tela, então são fáceis de testar e de entender.
- **Data Access Layer.** Toda leitura e escrita passa por `src/lib/dal.ts`,
  que confere a sessão e se a pessoa é do grupo. A tela esconder um botão não
  é segurança; o servidor recusar o pedido, sim.

## Segurança

Resumo do que está implementado (detalhes em [docs/SEGURANCA.md](docs/SEGURANCA.md)):

- Senhas guardadas só como **hash** (scrypt), nunca em texto
- Sessão em **cookie httpOnly**, inacessível ao JavaScript da página
- **Limite de tentativas** no login (5/min) e no cadastro (3/min) contra força bruta
- Proteção contra **CSRF** (requisições de outras origens são recusadas)
- **Controle de acesso** em todas as Server Actions, com proteção contra IDOR
- **Validação** de toda entrada com Zod
- Proteção contra **open redirect** no parâmetro `?next=`
- **Cabeçalhos de segurança** (anti-clickjacking, `nosniff`, `Referrer-Policy`, `Permissions-Policy`)
- **Segredos fora do Git** (`.env` ignorado; `.env.example` documentado)
- **Dependências auditadas** (`npm audit` zerado) e Dependabot ativo

## Próximos passos

- [ ] Deploy na Vercel com PostgreSQL (Neon)
- [ ] Verificação de e-mail e recuperação de senha
- [ ] Divisão por valores ou porcentagens diferentes
- [ ] Testes de ponta a ponta com Playwright
- [ ] Modo escuro

## Licença

[MIT](LICENSE)
