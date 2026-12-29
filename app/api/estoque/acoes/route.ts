// API do Controle de Estoque Mirai para o Muse atualizar pelo chat.
//
// POST /api/estoque/acoes
// Header: Authorization: Bearer <ESTOQUE_API_TOKEN>
// Corpo: { "acao": "registrarVenda", "args": { "produto": "enzima", ... } }
//
// Ações: consultarEstado, marcarClientePago, marcarEntregaCliente,
// registrarVenda, adicionarPedido, adicionarPedidoFornecedora,
// adicionarEstoque, corrigirLancamento, marcarDizimoSeparado e
// importarEstado (migração única dos dados reais, sem commitá-los).

import { NextResponse } from "next/server";
import { verificarTokenApi } from "@/lib/estoque/auth";
import { aplicarAcao } from "@/lib/estoque/core";
import { gravarEstado, lerEstado } from "@/lib/estoque/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const token = verificarTokenApi(request);
  if (token === "nao_configurado") {
    return NextResponse.json(
      { ok: false, erro: "ESTOQUE_API_TOKEN não configurado no servidor." },
      { status: 503 },
    );
  }
  if (token === "invalido") {
    return NextResponse.json(
      { ok: false, erro: "Token inválido." },
      { status: 401 },
    );
  }

  let corpo: { acao?: unknown; args?: unknown };
  try {
    corpo = (await request.json()) as { acao?: unknown; args?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, erro: "Corpo da requisição não é JSON válido." },
      { status: 400 },
    );
  }
  if (typeof corpo.acao !== "string" || corpo.acao.trim() === "") {
    return NextResponse.json(
      { ok: false, erro: 'Informe "acao" (ex.: "consultarEstado").' },
      { status: 400 },
    );
  }
  const args =
    typeof corpo.args === "object" && corpo.args !== null
      ? (corpo.args as Record<string, unknown>)
      : {};

  try {
    const estadoAtual = await lerEstado();
    const { estado, resultado, alterou } = aplicarAcao(estadoAtual, corpo.acao, args);
    if (alterou) await gravarEstado(estado);
    return NextResponse.json({ ok: true, resultado });
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "Erro inesperado.";
    return NextResponse.json({ ok: false, erro: mensagem }, { status: 400 });
  }
}
