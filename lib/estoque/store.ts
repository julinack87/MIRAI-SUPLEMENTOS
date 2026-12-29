// Persistência do Controle de Estoque Mirai.
//
// Produção (Vercel), caminho principal: Vercel Blob privado, quando
// BLOB_READ_WRITE_TOKEN está presente. O estado inteiro fica num blob
// JSON privado de nome estável (estoque/estado.json), sobrescrito a
// cada gravação. As leituras usam useCache: false para sempre pegar a
// última versão gravada, sem esperar o cache do CDN propagar.
//
// Alternativa: Postgres via DATABASE_URL (Neon / Vercel Postgres),
// usando @neondatabase/serverless. O estado inteiro fica numa linha só
// (tabela estoque_estado, coluna JSONB) — simples, e a tabela é criada
// automaticamente na primeira leitura/escrita.
//
// Desenvolvimento local sem nenhuma das duas: arquivo JSON fora do git
// (.estoque-dev.json na raiz, ou ESTOQUE_DEV_FILE). Na Vercel sem
// persistência configurada o controle se recusa a rodar, para nunca
// expor nem perder dados num sistema de arquivos efêmero.

import { neon } from "@neondatabase/serverless";
import { get, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import { estadoVazio, type EstadoBruto } from "./core";

function normalizarEstado(bruto: unknown): EstadoBruto {
  if (typeof bruto !== "object" || bruto === null) return estadoVazio();
  const parcial = bruto as Partial<EstadoBruto>;
  const vazio = estadoVazio();
  return {
    versao: 1,
    importado: parcial.importado === true,
    produtos: Array.isArray(parcial.produtos) ? parcial.produtos : [],
    pedidos: Array.isArray(parcial.pedidos) ? parcial.pedidos : [],
    pedidosFornecedora: Array.isArray(parcial.pedidosFornecedora)
      ? parcial.pedidosFornecedora
      : [],
    movimentacoes: Array.isArray(parcial.movimentacoes) ? parcial.movimentacoes : [],
    dizimoSeparadoCentavos:
      typeof parcial.dizimoSeparadoCentavos === "number"
        ? parcial.dizimoSeparadoCentavos
        : 0,
    proximosIds: { ...vazio.proximosIds, ...(parcial.proximosIds ?? {}) },
  };
}

const BLOB_ESTADO = "estoque/estado.json";

async function lerDoBlob(token: string): Promise<EstadoBruto> {
  const resultado = await get(BLOB_ESTADO, {
    access: "private",
    token,
    // Sem cache do CDN: a leitura precisa refletir a última gravação
    // (ex.: logo depois de importar o seed ou registrar uma venda).
    useCache: false,
  });
  if (!resultado || resultado.statusCode !== 200 || !resultado.stream) {
    return estadoVazio();
  }
  const texto = await new Response(resultado.stream).text();
  if (!texto.trim()) return estadoVazio();
  return normalizarEstado(JSON.parse(texto));
}

async function gravarNoBlob(token: string, estado: EstadoBruto): Promise<void> {
  await put(BLOB_ESTADO, JSON.stringify(estado), {
    access: "private",
    token,
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    // Mínimo permitido pelo Blob; as leituras ignoram o cache mesmo assim.
    cacheControlMaxAge: 60,
  });
}

async function lerDoPostgres(databaseUrl: string): Promise<EstadoBruto> {
  const sql = neon(databaseUrl);
  await sql`
    CREATE TABLE IF NOT EXISTS estoque_estado (
      id integer PRIMARY KEY,
      dados jsonb NOT NULL,
      atualizado_em timestamptz NOT NULL DEFAULT now()
    )`;
  const linhas = (await sql`
    SELECT dados FROM estoque_estado WHERE id = 1`) as Array<{ dados: unknown }>;
  if (linhas.length === 0) return estadoVazio();
  return normalizarEstado(linhas[0]?.dados);
}

async function gravarNoPostgres(
  databaseUrl: string,
  estado: EstadoBruto,
): Promise<void> {
  const sql = neon(databaseUrl);
  await sql`
    CREATE TABLE IF NOT EXISTS estoque_estado (
      id integer PRIMARY KEY,
      dados jsonb NOT NULL,
      atualizado_em timestamptz NOT NULL DEFAULT now()
    )`;
  await sql`
    INSERT INTO estoque_estado (id, dados, atualizado_em)
    VALUES (1, ${JSON.stringify(estado)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE
      SET dados = EXCLUDED.dados, atualizado_em = now()`;
}

function caminhoArquivoDev(): string {
  return (
    process.env.ESTOQUE_DEV_FILE ??
    path.join(process.cwd(), ".estoque-dev.json")
  );
}

async function lerDoArquivo(): Promise<EstadoBruto> {
  try {
    const texto = await fs.readFile(caminhoArquivoDev(), "utf8");
    return normalizarEstado(JSON.parse(texto));
  } catch {
    return estadoVazio();
  }
}

async function gravarNoArquivo(estado: EstadoBruto): Promise<void> {
  await fs.writeFile(caminhoArquivoDev(), JSON.stringify(estado, null, 2), "utf8");
}

export function bancoConfigurado(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.DATABASE_URL);
}

const ERRO_SEM_PERSISTENCIA =
  "Persistência não configurada na Vercel (defina BLOB_READ_WRITE_TOKEN ou DATABASE_URL): o controle de estoque não roda sem onde guardar os dados.";

export async function lerEstado(): Promise<EstadoBruto> {
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) return lerDoBlob(blobToken);
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) return lerDoPostgres(databaseUrl);
  if (process.env.VERCEL) {
    throw new Error(ERRO_SEM_PERSISTENCIA);
  }
  return lerDoArquivo();
}

export async function gravarEstado(estado: EstadoBruto): Promise<void> {
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) return gravarNoBlob(blobToken, estado);
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) return gravarNoPostgres(databaseUrl, estado);
  if (process.env.VERCEL) {
    throw new Error(ERRO_SEM_PERSISTENCIA);
  }
  return gravarNoArquivo(estado);
}
