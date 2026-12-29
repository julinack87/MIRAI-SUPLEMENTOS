# Controle de Estoque Mirai (área /estoque)

Port do espaço Muse **Controle de Estoque Mirai** para dentro deste
projeto Next.js, para rodar na Vercel junto com a página da Mirai
(a página inicial não foi alterada).

- **Tela:** `/estoque` — somente leitura, com as abas Estoque, Clientes,
  Fornecedora e Dízimo e lucro, no visual branco/preto/vinho da Mirai.
  Login com conta Google (opção principal), restrito aos e-mails de
  `ESTOQUE_ALLOWED_EMAILS`; login por senha fica como alternativa, só
  se `ESTOQUE_PASSWORD` estiver definida. Sem método de login
  configurado, nenhum dado aparece.
- **Atualizações:** quem atualiza é o Muse, a partir das mensagens do
  Anderson no chat, chamando a API protegida por token.
- **Dados reais nunca entram no git.** O repositório não contém nomes de
  clientes nem valores do controle; eles vivem só no banco de dados.

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Para quê |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | **Caminho principal na Vercel.** Token de um Blob store **privado** ligado ao projeto (Vercel → Storage → Blob, acesso Private). O estado fica no blob privado `estoque/estado.json`, sobrescrito a cada gravação; as leituras ignoram o cache do CDN (`useCache: false`), então refletem a última gravação na hora. |
| `DATABASE_URL` | Alternativa: Postgres (Neon ou Vercel Postgres). A tabela `estoque_estado` é criada sozinha. Se as duas estiverem definidas, o Blob tem prioridade. |
| `GOOGLE_CLIENT_ID` | Client ID do login com Google (ver abaixo). |
| `GOOGLE_CLIENT_SECRET` | Client secret do login com Google. |
| `ESTOQUE_ALLOWED_EMAILS` | E-mails Google com acesso ao controle, separados por vírgula (ex.: o do Anderson e o da Deyse). Conta fora da lista não entra; tirar um e-mail da lista derruba a sessão dele na hora. |
| `ESTOQUE_PASSWORD` | Opcional: senha da tela `/estoque` como alternativa ao Google. Sem ela, só entra pelo Google. |
| `ESTOQUE_SECRET` | Segredo que assina o cookie de login (texto longo e aleatório). |
| `ESTOQUE_API_TOKEN` | Token que o Muse usa na API (texto longo e aleatório). |

### Configurar o login com Google (Google Cloud)

1. Em [console.cloud.google.com](https://console.cloud.google.com), crie
   (ou use) um projeto e configure a **tela de consentimento OAuth**
   (tipo Externo; nome do app "Mirai Suplementos" basta — os escopos
   usados são só `openid email profile`).
2. Em **APIs e serviços → Credenciais → Criar credenciais → ID do
   cliente OAuth**, escolha o tipo **Aplicativo da Web**.
3. Em **URIs de redirecionamento autorizados**, cadastre exatamente
   (a redirect URI é derivada da origem da requisição):

   ```
   https://SEU-DOMINIO/api/estoque/auth/google/callback
   http://localhost:3000/api/estoque/auth/google/callback
   ```

   Troque `SEU-DOMINIO` pelo domínio de produção na Vercel. A segunda
   linha é só para testar local (`npm run dev`). Se o site ganhar
   outro domínio, cadastre também o callback dele.
4. Copie o **Client ID** e o **Client secret** gerados para
   `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` na Vercel, defina
   `ESTOQUE_ALLOWED_EMAILS` com os e-mails autorizados e faça um novo
   deploy.

Sem `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ou
`ESTOQUE_ALLOWED_EMAILS`, o botão "Entrar com Google" não aparece e as
rotas `/api/estoque/auth/google*` recusam o login.

Sem nenhuma persistência em desenvolvimento local, o estado fica num
arquivo JSON fora do git (`.estoque-dev.json`, ou o caminho em
`ESTOQUE_DEV_FILE`). Na Vercel sem `BLOB_READ_WRITE_TOKEN` nem
`DATABASE_URL` o controle se recusa a rodar.

## API (para o Muse)

`POST /api/estoque/acoes` com header `Authorization: Bearer <ESTOQUE_API_TOKEN>`
e corpo `{ "acao": "...", "args": { ... } }`.
`GET /api/estoque/estado` é o atalho de leitura.

Ações (mesma semântica do espaço Muse; valores em reais nas requisições
e em centavos nas respostas):

- `consultarEstado` — estoque, clientes, fornecedora, lucro, dízimo e histórico.
- `marcarClientePago` — `{ cliente }` ou `{ pedidoId }`.
- `marcarEntregaCliente` — `{ cliente }`.
- `registrarVenda` — `{ produto, quantidade?, cliente?, pago?, precoVendaReais? }`;
  baixa o estoque livre e cria/atualiza o cliente com a data da compra.
- `adicionarPedido` — `{ cliente, itens: [{ produto, quantidade, precoVendaReais, custoReais }], baixarEstoque?, pago?, foraDoCalculo?, tipoCliente?, situacaoEntrega?, observacao? }`.
- `adicionarPedidoFornecedora` — `{ mesReferencia, itens: [{ produto, quantidade, custoUnitarioReais }], freteReais?, ... }`;
  só histórico, não deduz estoque/lucro/dízimo.
- `adicionarEstoque` — `{ produto, quantidade, precoVendaReais?, custoReais? }`.
- `corrigirLancamento` — `{ alvo: "pedido" | "produto" | "movimentacao", id, ... }`.
- `marcarDizimoSeparado` — `{ valorReais }` ou `{ tudo: true }`.
- `importarEstado` — migração única dos dados reais (ver abaixo).

Regra de cálculo: sobra = venda − custo − R$ 12,00 por item
(frete + anúncios); lucro real = 90% da sobra; dízimo = 10%.

## Importar os dados atuais (uma única vez, fora do git)

1. O Muse exporta o estado bruto do espaço e salva localmente como
   `.estoque-seed.json` na raiz do projeto (arquivo ignorado pelo git).
2. Com o site publicado e as variáveis configuradas na Vercel:

   ```bash
   ESTOQUE_API_URL=https://SEU-DOMINIO \
   ESTOQUE_API_TOKEN=<token configurado na Vercel> \
   node scripts/importar-estoque.mjs
   ```

3. Conferir em `/estoque` se estoque, clientes e dízimo batem com o
   espaço Muse. A importação é recusada se já tiver sido feita;
   `--forcar` só para refazer a migração do zero.

## Rodar local

```bash
npm install
ESTOQUE_PASSWORD=teste ESTOQUE_SECRET=segredo-local \
ESTOQUE_API_TOKEN=token-local npm run dev
# abrir http://localhost:3000/estoque
```

Para testar o login com Google local, some `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET` e `ESTOQUE_ALLOWED_EMAILS` ao comando, com o
callback `http://localhost:3000/api/estoque/auth/google/callback`
cadastrado no cliente OAuth (ver acima).
