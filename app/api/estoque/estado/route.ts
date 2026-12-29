// GET /api/estoque/estado — atalho de leitura (consultarEstado) com o
// mesmo token da API de ações.

import { NextResponse } from "next/server";
import { verificarTokenApi } from "@/lib/estoque/auth";
import { consultarEstado } from "@/lib/estoque/core";
import { lerEstado } from "@/lib/estoque/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const token = verificarTokenApi(request);
  if (token === "nao_configurado") {
    return NextResponse.json(
      { ok: false, erro: "ESTOQUE_API_TOKEN não configurado no servidor." },
      { status: 503 },
    );
  }
  if (token === "invalido") {
    return NextResponse.json({ ok: false, erro: "Token inválido." }, { status: 401 });
  }
  try {
    const estado = await lerEstado();
    return NextResponse.json({ ok: true, resultado: consultarEstado(estado) });
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "Erro inesperado.";
    return NextResponse.json({ ok: false, erro: mensagem }, { status: 500 });
  }
}
