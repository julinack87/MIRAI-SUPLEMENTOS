import { NextResponse } from "next/server";
import { criarCookieSessao, loginSenhaConfigurado, senhaCorreta } from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const senha = String(form?.get("senha") ?? "");
  const destino = new URL("/estoque", request.url);
  const login = new URL("/estoque/login", request.url);

  if (!loginSenhaConfigurado()) {
    login.searchParams.set("erro", "nao-configurado");
    return NextResponse.redirect(login, 303);
  }
  if (!senhaCorreta(senha)) {
    login.searchParams.set("erro", "senha");
    return NextResponse.redirect(login, 303);
  }
  const cookie = criarCookieSessao();
  const resposta = NextResponse.redirect(destino, 303);
  resposta.cookies.set(cookie.nome, cookie.valor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/estoque",
    maxAge: cookie.maxAge,
  });
  return resposta;
}
