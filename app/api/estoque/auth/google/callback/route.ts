import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  COOKIE_ESTADO_GOOGLE,
  criarCookieSessao,
  emailPermitido,
  estadoGoogleValido,
  loginGoogleConfigurado,
  redirectUriGoogle,
} from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Callback do login com Google: valida o state, troca o code por token,
// busca o perfil e só cria a sessão se o e-mail (verificado) estiver na
// lista ESTOQUE_ALLOWED_EMAILS. Qualquer falha volta para a tela de
// login sem expor dado nenhum.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = await cookies();
  const cookieEstado = jar.get(COOKIE_ESTADO_GOOGLE)?.value;

  const falhar = (erro: string) => {
    const login = new URL("/estoque/login", request.url);
    login.searchParams.set("erro", erro);
    const resposta = NextResponse.redirect(login, 303);
    resposta.cookies.set(COOKIE_ESTADO_GOOGLE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/estoque/auth/google",
      maxAge: 0,
    });
    return resposta;
  };

  if (!loginGoogleConfigurado()) return falhar("google-nao-configurado");
  if (url.searchParams.get("error")) return falhar("google");

  const code = url.searchParams.get("code");
  const estado = url.searchParams.get("state");
  if (!code || !estadoGoogleValido(estado, cookieEstado)) return falhar("google");

  // Troca o code por access token.
  let accessToken: string;
  try {
    const respostaToken = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: redirectUriGoogle(request),
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!respostaToken.ok) return falhar("google");
    const token = (await respostaToken.json()) as { access_token?: string };
    if (!token.access_token) return falhar("google");
    accessToken = token.access_token;
  } catch {
    return falhar("google");
  }

  // Busca o perfil e confere e-mail verificado + lista de permitidos.
  let email: string;
  try {
    const respostaPerfil = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );
    if (!respostaPerfil.ok) return falhar("google");
    const perfil = (await respostaPerfil.json()) as {
      email?: string;
      email_verified?: boolean | string;
    };
    const verificado =
      perfil.email_verified === true || perfil.email_verified === "true";
    if (!perfil.email || !verificado) return falhar("google-nao-autorizado");
    email = perfil.email;
  } catch {
    return falhar("google");
  }

  if (!emailPermitido(email)) return falhar("google-nao-autorizado");

  const cookie = criarCookieSessao(email);
  const resposta = NextResponse.redirect(new URL("/estoque", request.url), 303);
  resposta.cookies.set(cookie.nome, cookie.valor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/estoque",
    maxAge: cookie.maxAge,
  });
  resposta.cookies.set(COOKIE_ESTADO_GOOGLE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/estoque/auth/google",
    maxAge: 0,
  });
  return resposta;
}
