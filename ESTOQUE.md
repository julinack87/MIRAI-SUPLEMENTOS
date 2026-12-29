# Controle de Estoque Mirai (área /estoque)

Port do espaço Muse **Controle de Estoque Mirai** para dentro deste
projeto Next.js, para rodar na Vercel junto com a página da Mirai
(a página inicial não foi alterada).

- **Tela:** `/estoque` — somente leitura, com as abas Estoque, Clientes,
  Fornecedora e Dízimo e lucro, no visual branco/preto/vinho da Mirai.
  Login simples por senha; sem senha configurada, nenhum dado aparece.
- **Atualizações:** quem atualiza é o Muse, a partir das mensagens do
  Anderson no chat, chamando a API protegida por token.
- **Dados reais nunca entram no git.** O repositório não contém nomes de
  clientes nem valores do controle; eles vivem só no banco de dados.

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon ou Vercel Postgres). A tabela `estoque_estado` é criada sozinha. |
| `ESTOQUE_PASSWORD` | Senha da tela `/estoque` (Anderson e Deyse). |
| `ESTOQUE_SECRET` | Segredo que assina o cookie de login (texto longo e aleatório). |
| `ESTOQUE_API_TOKEN` | Token que o Muse usa na API (texto longo e aleatório). |

Sem `DATABASE_URL` em desenvolvimento local, o estado fica num arquivo
JSON fora do git (`.estoque-dev.json`, ou o caminho em `ESTOQUE_DEV_FILE`).
Na Vercel sem `DATABASE_URL` o controle se recusa a rodar.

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
