// Proteção da área /estoque e da API do controle.
//
// Tela: login simples por senha (ESTOQUE_PASSWORD) com cookie assinado
// por HMAC-SHA256 usando ESTOQUE_SECRET. Sem ESTOQUE_PASSWORD ou sem
// ESTOQUE_SECRET configurados, a área não expõe dado nenhum.
//
// API (para o Muse atualizar pelo chat): token ESTOQUE_API_TOKEN no
// header "Authorization: Bearer <token>". Sem token configurado, a API
// responde 503 e não altera nada.

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE_ESTOQUE = "mirai_estoque_sessao";
const DURACAO_SESSAO_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

function compararSeguro(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function loginConfigurado(): boolean {
  return Boolean(process.env.ESTOQUE_PASSWORD && process.env.ESTOQUE_SECRET);
}

export function senhaCorreta(senha: string): boolean {
  const esperada = process.env.ESTOQUE_PASSWORD;
  if (!esperada || !process.env.ESTOQUE_SECRET) return false;
  return compararSeguro(senha, esperada);
}

function assinar(payload: string): string {
  const segredo = process.env.ESTOQUE_SECRET ?? "";
  return createHmac("sha256", segredo).update(payload).digest("base64url");
}

export function criarCookieSessao(): { nome: string; valor: string; maxAge: number } {
  const expiraEm = Date.now() + DURACAO_SESSAO_MS;
  const payload = `estoque.${expiraEm}`;
  return {
    nome: COOKIE_ESTOQUE,
    valor: `${payload}.${assinar(payload)}`,
    maxAge: Math.floor(DURACAO_SESSAO_MS / 1000),
  };
}

function cookieValido(valor: string | undefined): boolean {
  if (!valor || !loginConfigurado()) return false;
  const partes = valor.split(".");
  if (partes.length !== 3) return false;
  const [prefixo, expiraEmTexto, assinatura] = partes as [string, string, string];
  if (prefixo !== "estoque") return false;
  const expiraEm = Number(expiraEmTexto);
  if (!Number.isFinite(expiraEm) || expiraEm < Date.now()) return false;
  return compararSeguro(assinatura, assinar(`${prefixo}.${expiraEmTexto}`));
}

export async function estaLogado(): Promise<boolean> {
  const jar = await cookies();
  return cookieValido(jar.get(COOKIE_ESTOQUE)?.value);
}

export type ResultadoToken = "ok" | "nao_configurado" | "invalido";

export function verificarTokenApi(request: Request): ResultadoToken {
  const esperado = process.env.ESTOQUE_API_TOKEN;
  if (!esperado) return "nao_configurado";
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!token || !compararSeguro(token, esperado)) return "invalido";
  return "ok";
}
