import { NextResponse } from "next/server";
import {
  COOKIE_ESTADO_GOOGLE,
  criarEstadoGoogle,
  loginGoogleConfigurado,
  redirectUriGoogle,
} from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Início do login com Google: redireciona para o consentimento do Google
// com state anti-CSRF guardado em cookie assinado (validado no callback).
export async function GET(request: Request) {
  if (!loginGoogleConfigurado()) {
    const login = new URL("/estoque/login", request.url);
    login.searchParams.set("erro", "google-nao-configurado");
    return NextResponse.redirect(login, 303);
  }

  const { estado, cookieValor } = criarEstadoGoogle();
  const autorizacao = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  autorizacao.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID ?? "");
  autorizacao.searchParams.set("redirect_uri", redirectUriGoogle(request));
  autorizacao.searchParams.set("response_type", "code");
  autorizacao.searchParams.set("scope", "openid email profile");
  autorizacao.searchParams.set("state", estado);
  autorizacao.searchParams.set("prompt", "select_account");

  const resposta = NextResponse.redirect(autorizacao, 303);
  resposta.cookies.set(COOKIE_ESTADO_GOOGLE, cookieValor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/estoque/auth/google",
    maxAge: 600, // 10 minutos para concluir o login
  });
  return resposta;
}
