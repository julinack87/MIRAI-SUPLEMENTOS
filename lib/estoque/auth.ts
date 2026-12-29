// Proteção da área /estoque e da API do controle.
//
// Tela: login com conta Google (OAuth 2.0, opção principal) restrito aos
// e-mails de ESTOQUE_ALLOWED_EMAILS, ou login por senha
// (ESTOQUE_PASSWORD) como alternativa. Nos dois casos a sessão é um
// cookie assinado por HMAC-SHA256 usando ESTOQUE_SECRET, carregando o
// e-mail de quem entrou (vazio no login por senha). Sem método de login
// configurado, a área não expõe dado nenhum.
//
// API (para o Muse atualizar pelo chat): token ESTOQUE_API_TOKEN no
// header "Authorization: Bearer <token>". Sem token configurado, a API
// responde 503 e não altera nada.

import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE_ESTOQUE = "mirai_estoque_sessao";
export const COOKIE_ESTADO_GOOGLE = "mirai_estoque_google_state";
const DURACAO_SESSAO_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

function compararSeguro(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function assinar(payload: string): string {
  const segredo = process.env.ESTOQUE_SECRET ?? "";
  return createHmac("sha256", segredo).update(payload).digest("base64url");
}

/** Algum método de login utilizável (Google ou senha) + segredo da sessão. */
export function loginConfigurado(): boolean {
  return loginGoogleConfigurado() || loginSenhaConfigurado();
}

export function loginSenhaConfigurado(): boolean {
  return Boolean(process.env.ESTOQUE_PASSWORD && process.env.ESTOQUE_SECRET);
}

export function senhaCorreta(senha: string): boolean {
  const esperada = process.env.ESTOQUE_PASSWORD;
  if (!esperada || !process.env.ESTOQUE_SECRET) return false;
  return compararSeguro(senha, esperada);
}

// --- Login com Google -------------------------------------------------

export function emailsPermitidos(): string[] {
  return (process.env.ESTOQUE_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function loginGoogleConfigurado(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.ESTOQUE_SECRET &&
      emailsPermitidos().length > 0,
  );
}

export function emailPermitido(email: string): boolean {
  return emailsPermitidos().includes(email.trim().toLowerCase());
}

/**
 * Redirect URI do OAuth, derivada da origem da requisição. É exatamente
 * este endereço que precisa estar cadastrado no Google Cloud:
 * <origem>/api/estoque/auth/google/callback
 */
export function redirectUriGoogle(request: Request): string {
  return new URL("/api/estoque/auth/google/callback", request.url).toString();
}

/** State anti-CSRF do fluxo Google, guardado em cookie assinado. */
export function criarEstadoGoogle(): { estado: string; cookieValor: string } {
  const estado = randomBytes(32).toString("base64url");
  return { estado, cookieValor: `${estado}.${assinar(`google-state.${estado}`)}` };
}

export function estadoGoogleValido(
  estadoRecebido: string | null,
  cookieValor: string | undefined,
): boolean {
  if (!estadoRecebido || !cookieValor) return false;
  const [estado, assinatura] = cookieValor.split(".");
  if (!estado || !assinatura) return false;
  if (!compararSeguro(assinatura, assinar(`google-state.${estado}`))) return false;
  return compararSeguro(estadoRecebido, estado);
}

// --- Sessão -----------------------------------------------------------

export function criarCookieSessao(email = ""): {
  nome: string;
  valor: string;
  maxAge: number;
} {
  const expiraEm = Date.now() + DURACAO_SESSAO_MS;
  const emailCodificado = Buffer.from(email.trim().toLowerCase()).toString("base64url");
  const payload = `estoque.${expiraEm}.${emailCodificado}`;
  return {
    nome: COOKIE_ESTOQUE,
    valor: `${payload}.${assinar(payload)}`,
    maxAge: Math.floor(DURACAO_SESSAO_MS / 1000),
  };
}

function cookieValido(valor: string | undefined): boolean {
  if (!valor || !process.env.ESTOQUE_SECRET) return false;
  const partes = valor.split(".");
  // Formato atual: estoque.<expiraEm>.<email base64url>.<assinatura>
  // Formato antigo (só senha): estoque.<expiraEm>.<assinatura>
  if (partes.length !== 3 && partes.length !== 4) return false;
  const assinatura = partes[partes.length - 1] as string;
  const payload = partes.slice(0, -1).join(".");
  const [prefixo, expiraEmTexto, emailCodificado] = partes as [
    string,
    string,
    string?,
  ];
  if (prefixo !== "estoque") return false;
  const expiraEm = Number(expiraEmTexto);
  if (!Number.isFinite(expiraEm) || expiraEm < Date.now()) return false;
  if (!compararSeguro(assinatura, assinar(payload))) return false;
  // Sessão vinda do Google carrega o e-mail: se ele sair da lista de
  // permitidos, a sessão deixa de valer na hora.
  if (partes.length === 4 && emailCodificado) {
    const email = Buffer.from(emailCodificado, "base64url").toString("utf8");
    if (!emailPermitido(email)) return false;
  }
  return true;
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
