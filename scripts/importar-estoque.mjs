// Importa os dados reais do Controle de Estoque Mirai para a versão
// publicada (Vercel), sem que eles passem pelo GitHub.
//
// Uso:
//   ESTOQUE_API_URL=https://SEU-DOMINIO \
//   ESTOQUE_API_TOKEN=<token configurado na Vercel> \
//   node scripts/importar-estoque.mjs [arquivo-seed.json] [--forcar]
//
// O arquivo seed (padrão: .estoque-seed.json na raiz, ignorado pelo git)
// contém o estado bruto exportado do espaço Muse, no formato:
// { "produtos": [...], "pedidos": [...], "pedidosFornecedora": [...],
//   "movimentacoes": [...], "dizimoSeparadoCentavos": 0 }
// Também aceita o JSON direto na variável ESTOQUE_SEED_JSON.
//
// A importação só acontece uma vez; --forcar refaz a migração do zero.

import { readFile } from "fs/promises";
import path from "path";

const argumentos = process.argv.slice(2);
const forcar = argumentos.includes("--forcar");
const arquivo =
  argumentos.find((arg) => !arg.startsWith("--")) ??
  path.join(process.cwd(), ".estoque-seed.json");

const baseUrl = (process.env.ESTOQUE_API_URL ?? "").replace(/\/$/, "");
const token = process.env.ESTOQUE_API_TOKEN ?? "";
if (!baseUrl || !token) {
  console.error(
    "Defina ESTOQUE_API_URL (ex.: https://mirai-suplementos.vercel.app) e ESTOQUE_API_TOKEN.",
  );
  process.exit(1);
}

let estado;
if (process.env.ESTOQUE_SEED_JSON) {
  estado = JSON.parse(process.env.ESTOQUE_SEED_JSON);
} else {
  estado = JSON.parse(await readFile(arquivo, "utf8"));
}

const resposta = await fetch(`${baseUrl}/api/estoque/acoes`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({ acao: "importarEstado", args: { estado, forcar } }),
});
const corpo = await resposta.json().catch(() => ({}));
if (!resposta.ok || corpo.ok !== true) {
  console.error("Importação recusada:", corpo.erro ?? resposta.status);
  process.exit(1);
}
console.log(corpo.resultado?.mensagem ?? "Dados importados.");
console.log("Resumo:", JSON.stringify(corpo.resultado?.resumo ?? {}, null, 2));
