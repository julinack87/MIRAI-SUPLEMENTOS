import { NextResponse } from "next/server";
import { COOKIE_ESTOQUE } from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const resposta = NextResponse.redirect(new URL("/estoque/login", request.url), 303);
  resposta.cookies.set(COOKIE_ESTOQUE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/estoque",
    maxAge: 0,
  });
  return resposta;
}
