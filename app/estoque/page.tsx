// Controle de Estoque Mirai — tela somente leitura, portada do espaço
// Muse "controle-de-estoque-mirai". Quem atualiza é o Muse, pelas
// mensagens do Anderson no chat, via API protegida por token.
// Visual da Mirai: branco, preto e vinho.

import Link from "next/link";
import { redirect } from "next/navigation";
import { estaLogado, loginConfigurado } from "@/lib/estoque/auth";
import {
  consultarEstado,
  fmt,
  type EstadoConsultado,
  type Pedido,
} from "@/lib/estoque/core";
import { lerEstado } from "@/lib/estoque/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Controle de Estoque Mirai",
  robots: { index: false, follow: false },
};

const ABAS = [
  { id: "estoque", rotulo: "Estoque" },
  { id: "clientes", rotulo: "Clientes" },
  { id: "fornecedora", rotulo: "Fornecedora" },
  { id: "dizimo", rotulo: "Dízimo e lucro" },
] as const;

type AbaId = (typeof ABAS)[number]["id"];

function dataCurta(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Belem",
  });
}

const ROTULO_ENTREGA: Record<Pedido["situacaoEntrega"], string> = {
  aguardando_receber: "aguardando receber",
  aguardando_entregar: "aguardando entregar",
  entregue: "entregue",
  registrado: "registrado",
};

const ROTULO_STATUS: Record<Pedido["status"], string> = {
  pendente: "falta pagar",
  pago: "pago",
  registrado: "registrado",
};

function CartaoPedido({ pedido }: { pedido: Pedido }) {
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-neutral-950">{pedido.cliente}</h3>
          <p className="mt-0.5 text-sm text-neutral-600">{pedido.descricao}</p>
        </div>
        <span className="shrink-0 text-sm font-bold text-[#7a1220]">
          {fmt(pedido.valorCentavos)}
        </span>
      </div>
      {pedido.itens.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm text-neutral-600">
          {pedido.itens.map((item, indice) => (
            <li key={indice} className="flex justify-between gap-3">
              <span>
                {item.quantidade}× {item.produto}
              </span>
              {item.precoUnitarioCentavos !== null ? (
                <span>{fmt(item.precoUnitarioCentavos * item.quantidade)}</span>
              ) : item.custoUnitarioCentavos !== null ? (
                <span>custo {fmt(item.custoUnitarioCentavos * item.quantidade)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3 text-xs text-neutral-500">
        {dataCurta(pedido.criadoEm)} · {ROTULO_STATUS[pedido.status]} ·{" "}
        {ROTULO_ENTREGA[pedido.situacaoEntrega]}
        {pedido.pagoEm ? ` · pago em ${dataCurta(pedido.pagoEm)}` : ""}
      </p>
      {pedido.categoria === "venda" ? (
        <p className="mt-1 text-xs text-neutral-500">
          Lucro real {fmt(pedido.lucroCentavos)} · dízimo {fmt(pedido.dizimoCentavos)}
        </p>
      ) : null}
      {pedido.observacao ? (
        <p className="mt-1 text-xs text-neutral-500">{pedido.observacao}</p>
      ) : null}
    </article>
  );
}

function AbaEstoque({ estado }: { estado: EstadoConsultado }) {
  const { resumo } = estado;
  return (
    <section aria-label="Estoque livre para revender">
      <h2 className="text-lg font-extrabold text-neutral-950">
        Estoque livre para revender
      </h2>
      <div className="mt-4 space-y-3">
        {estado.produtos.map((produto) => (
          <article
            key={produto.id}
            className={`flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm ${
              produto.quantidade <= 0 ? "opacity-50" : ""
            }`}
          >
            <div>
              <h3 className="font-bold text-neutral-950">{produto.nome}</h3>
              <p className="mt-0.5 text-sm text-neutral-600">
                {fmt(produto.precoVendaCentavos)} cada · custo{" "}
                {fmt(produto.custoCentavos)}
              </p>
              {produto.quantidade > 0 ? (
                <p className="mt-1 text-sm text-neutral-600">
                  Venda prevista {fmt(produto.vendaPrevistaCentavos)} · lucro real{" "}
                  {fmt(produto.lucroPrevistoCentavos)} · dízimo{" "}
                  {fmt(produto.dizimoPrevistoCentavos)}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-4xl font-extrabold text-neutral-950">
                {produto.quantidade}
              </p>
              <p className="text-xs text-neutral-500">
                {produto.quantidade === 1 ? "unidade" : "unidades"}
              </p>
            </div>
          </article>
        ))}
        {estado.produtos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-4 text-sm text-neutral-600">
            Nenhum produto no estoque livre ainda.
          </p>
        ) : null}
      </div>
      <p className="mt-4 text-sm text-neutral-600">
        Total livre: {resumo.estoqueUnidades} unidade(s), venda prevista de{" "}
        {fmt(resumo.vendaPrevistaEstoqueCentavos)}, lucro real previsto de{" "}
        {fmt(resumo.lucroPrevistoEstoqueCentavos)} e dízimo previsto de{" "}
        {fmt(resumo.dizimoPrevistoEstoqueCentavos)}. Itens já reservados para
        clientes ficam na aba Clientes, fora do estoque livre.
      </p>
    </section>
  );
}

function AbaClientes({ estado }: { estado: EstadoConsultado }) {
  return (
    <section aria-label="Clientes">
      <h2 className="text-lg font-extrabold text-neutral-950">Clientes</h2>
      <div className="mt-4 space-y-6">
        {estado.clientes.map((cliente) => (
          <div key={cliente.nome}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-neutral-950">
                {cliente.nome}
              </h3>
              <p className="text-sm text-neutral-600">
                {cliente.totalPendenteCentavos > 0
                  ? `falta pagar ${fmt(cliente.totalPendenteCentavos)}`
                  : "nada pendente"}
                {cliente.totalPagoCentavos > 0
                  ? ` · já pagou ${fmt(cliente.totalPagoCentavos)}`
                  : ""}
              </p>
            </div>
            <div className="mt-2 space-y-3">
              {cliente.pedidos.map((pedido) => (
                <CartaoPedido key={pedido.id} pedido={pedido} />
              ))}
            </div>
          </div>
        ))}
        {estado.clientes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-4 text-sm text-neutral-600">
            Nenhum cliente registrado ainda.
          </p>
        ) : null}
      </div>

      {estado.consumoProprio.length > 0 ? (
        <div className="mt-8">
          <h3 className="text-base font-extrabold text-neutral-950">
            Consumo próprio (fora do lucro e do dízimo)
          </h3>
          <div className="mt-2 space-y-3">
            {estado.consumoProprio.map((pedido) => (
              <CartaoPedido key={pedido.id} pedido={pedido} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AbaFornecedora({ estado }: { estado: EstadoConsultado }) {
  return (
    <section aria-label="Compras da fornecedora">
      <h2 className="text-lg font-extrabold text-neutral-950">
        Compras da fornecedora
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        Só histórico e consulta: registrar uma compra aqui não deduz estoque,
        lucro nem dízimo.
      </p>
      <div className="mt-4 space-y-3">
        {estado.pedidosFornecedora.map((compra) => (
          <article
            key={compra.id}
            className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-neutral-950">{compra.mesReferencia}</h3>
                <p className="mt-0.5 text-sm text-neutral-600">
                  {compra.totalUnidades} unidades · {dataCurta(compra.criadoEm)}
                </p>
              </div>
              <span className="shrink-0 text-lg font-extrabold text-[#7a1220]">
                {fmt(compra.totalCentavos)}
              </span>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-neutral-600">
              {compra.itens.map((item, indice) => (
                <li key={indice} className="flex justify-between gap-3">
                  <span>
                    {item.quantidade}× {item.produto}
                  </span>
                  <span>{fmt(item.totalCentavos)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-neutral-100 pt-3 text-sm text-neutral-700">
              {compra.pixCentavos !== null ? (
                <span>
                  Pix: <strong>{fmt(compra.pixCentavos)}</strong>
                </span>
              ) : null}
              {compra.parceladoCentavos !== null ? (
                <span>
                  Parcelado: <strong>{fmt(compra.parceladoCentavos)}</strong>
                </span>
              ) : null}
            </div>
            {compra.freteObservacao ? (
              <p className="mt-2 text-xs text-neutral-500">{compra.freteObservacao}</p>
            ) : null}
            {compra.observacao ? (
              <p className="mt-1 text-xs text-neutral-500">{compra.observacao}</p>
            ) : null}
          </article>
        ))}
        {estado.pedidosFornecedora.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-4 text-sm text-neutral-600">
            Nenhuma compra da fornecedora registrada ainda.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function LinhaValor({ rotulo, centavos, forte }: { rotulo: string; centavos: number; forte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-sm text-neutral-600">{rotulo}</span>
      <span
        className={
          forte
            ? "text-base font-extrabold text-neutral-950"
            : "text-sm font-semibold text-neutral-900"
        }
      >
        {fmt(centavos)}
      </span>
    </div>
  );
}

function AbaDizimo({ estado }: { estado: EstadoConsultado }) {
  const { resumo } = estado;
  return (
    <section aria-label="Dízimo e lucro">
      <h2 className="text-lg font-extrabold text-neutral-950">Dízimo e lucro</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h3 className="font-bold text-[#7a1220]">Dízimo</h3>
          <div className="mt-2 divide-y divide-neutral-100">
            <LinhaValor rotulo="Previsto no estoque" centavos={resumo.dizimoPrevistoEstoqueCentavos} />
            <LinhaValor rotulo="A receber" centavos={resumo.dizimoAReceberCentavos} />
            <LinhaValor rotulo="Realizado" centavos={resumo.dizimoRealizadoCentavos} />
            <LinhaValor rotulo="Total" centavos={resumo.dizimoTotalCentavos} forte />
            <LinhaValor rotulo="Já separado" centavos={resumo.dizimoSeparadoCentavos} />
            <LinhaValor rotulo="Falta separar" centavos={resumo.dizimoFaltaSepararCentavos} forte />
          </div>
        </article>
        <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h3 className="font-bold text-[#7a1220]">Lucro real</h3>
          <div className="mt-2 divide-y divide-neutral-100">
            <LinhaValor rotulo="Previsto no estoque" centavos={resumo.lucroPrevistoEstoqueCentavos} />
            <LinhaValor rotulo="A receber" centavos={resumo.lucroAReceberCentavos} />
            <LinhaValor rotulo="Realizado" centavos={resumo.lucroRealizadoCentavos} />
            <LinhaValor rotulo="Total" centavos={resumo.lucroTotalCentavos} forte />
            <LinhaValor rotulo="Total a receber de clientes" centavos={resumo.totalAReceberCentavos} />
          </div>
        </article>
      </div>
      <p className="mt-3 text-sm text-neutral-600">
        Regra: sobra = venda − custo − R$ 12,00 por item (frete + anúncios);
        lucro real = 90% da sobra e dízimo = 10%.
      </p>

      <h3 className="mt-8 text-base font-extrabold text-neutral-950">
        Histórico de movimentações
      </h3>
      <div className="mt-3 space-y-2">
        {estado.movimentacoes.map((movimentacao) => (
          <article
            key={movimentacao.id}
            className="rounded-xl border border-neutral-200 bg-white p-3.5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-neutral-800">{movimentacao.descricao}</p>
              {movimentacao.valorCentavos !== null ? (
                <span className="shrink-0 text-sm font-bold text-[#7a1220]">
                  {fmt(movimentacao.valorCentavos)}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {dataCurta(movimentacao.criadoEm)}
              {movimentacao.lucroCentavos !== null
                ? ` · lucro ${fmt(movimentacao.lucroCentavos)}`
                : ""}
              {movimentacao.dizimoCentavos !== null
                ? ` · dízimo ${fmt(movimentacao.dizimoCentavos)}`
                : ""}
            </p>
          </article>
        ))}
        {estado.movimentacoes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-4 text-sm text-neutral-600">
            Nenhuma movimentação registrada ainda.
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default async function EstoquePage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  if (!loginConfigurado()) redirect("/estoque/login");
  if (!(await estaLogado())) redirect("/estoque/login");

  const { aba: abaParam } = await searchParams;
  const aba: AbaId = ABAS.some((item) => item.id === abaParam)
    ? (abaParam as AbaId)
    : "estoque";

  let estado: EstadoConsultado;
  try {
    estado = consultarEstado(await lerEstado());
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "Erro inesperado.";
    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-10">
        <p className="text-sm font-bold tracking-wide text-[#7a1220]">
          mirai SUPLEMENTOS
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-950">
          Controle de Estoque
        </h1>
        <p className="mt-6 rounded-xl border border-[#7a1220]/30 bg-[#7a1220]/5 p-4 text-sm text-[#7a1220]">
          {mensagem}
        </p>
      </main>
    );
  }

  const { resumo } = estado;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold tracking-wide text-[#7a1220]">
            mirai SUPLEMENTOS
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-neutral-950">
            Controle de Estoque
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Somente leitura. Para atualizar, avise o Muse no chat.
          </p>
        </div>
        <form method="post" action="/api/estoque/logout">
          <button
            type="submit"
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold text-neutral-800 transition hover:border-[#7a1220] hover:text-[#7a1220]"
          >
            Sair
          </button>
        </form>
      </header>

      <section
        aria-label="Total a receber"
        className="mt-6 rounded-2xl bg-neutral-950 p-5 text-white shadow-sm"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-neutral-300">Total a receber</p>
            <p className="mt-1 text-5xl font-extrabold tracking-tight">
              {fmt(resumo.totalAReceberCentavos)}
            </p>
          </div>
          {resumo.quemFaltaPagar.length > 0 ? (
            <span className="rounded-full bg-[#7a1220] px-3 py-1 text-sm font-bold text-white">
              falta pagar: {resumo.quemFaltaPagar.join(", ")}
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-white">
              ninguém devendo
            </span>
          )}
        </div>
      </section>

      <section aria-label="Resumo" className="mt-4 grid grid-cols-3 gap-3">
        {[
          {
            rotulo: "Estoque livre",
            valor: `${resumo.estoqueUnidades} un.`,
            detalhe: `${fmt(resumo.vendaPrevistaEstoqueCentavos)} previstos`,
          },
          {
            rotulo: "Dízimo total",
            valor: fmt(resumo.dizimoTotalCentavos),
            detalhe:
              resumo.dizimoFaltaSepararCentavos > 0
                ? `falta separar ${fmt(resumo.dizimoFaltaSepararCentavos)}`
                : "tudo separado",
          },
          {
            rotulo: "Lucro real total",
            valor: fmt(resumo.lucroTotalCentavos),
            detalhe: `${fmt(resumo.lucroRealizadoCentavos)} realizado`,
          },
        ].map((item) => (
          <article
            key={item.rotulo}
            className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              {item.rotulo}
            </p>
            <p className="mt-1 text-lg leading-tight font-extrabold break-words text-neutral-950 sm:text-2xl">
              {item.valor}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500">{item.detalhe}</p>
          </article>
        ))}
      </section>

      {!estado.importado ? (
        <p className="mt-4 rounded-xl border border-[#7a1220]/30 bg-[#7a1220]/5 p-4 text-sm text-[#7a1220]">
          Os dados reais ainda não foram importados para esta versão. A
          importação é feita uma única vez pela API, sem passar pelo GitHub.
        </p>
      ) : null}

      <nav aria-label="Setores do controle" className="mt-6">
        <div
          role="tablist"
          className="flex gap-1 overflow-x-auto rounded-full border border-neutral-200 bg-white p-1 shadow-sm"
        >
          {ABAS.map((item) => (
            <Link
              key={item.id}
              role="tab"
              aria-selected={aba === item.id}
              href={`/estoque?aba=${item.id}`}
              className={`flex-1 rounded-full px-3 py-2 text-center text-sm font-bold whitespace-nowrap transition ${
                aba === item.id
                  ? "bg-[#7a1220] text-white"
                  : "text-neutral-700 hover:text-[#7a1220]"
              }`}
            >
              {item.rotulo}
            </Link>
          ))}
        </div>
      </nav>

      <div className="mt-6">
        {aba === "estoque" ? <AbaEstoque estado={estado} /> : null}
        {aba === "clientes" ? <AbaClientes estado={estado} /> : null}
        {aba === "fornecedora" ? <AbaFornecedora estado={estado} /> : null}
        {aba === "dizimo" ? <AbaDizimo estado={estado} /> : null}
      </div>
    </main>
  );
}
