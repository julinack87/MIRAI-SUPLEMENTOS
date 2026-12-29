// Controle de Estoque Mirai — lógica portada do espaço Muse
// "controle-de-estoque-mirai" (server/src/actions.ts).
//
// O Anderson não preenche nada na tela: ele avisa o Muse no chat
// ("fulana pagou", "vendi 1 enzima da revenda") e o Muse chama a API
// protegida por token, que aplica as operações deste arquivo.
// A tela /estoque é somente leitura.
//
// Dinheiro: requisições em reais (150, 35.88), estado/respostas em
// centavos. Regra do Anderson: venda - custo - R$ 12,00 por item
// (frete + anúncios) = sobra; lucro real = 90%, dízimo = 10%.

export const FRETE_ADS_POR_ITEM_CENTAVOS = 1200;

export type ItemPedido = {
  produto: string;
  quantidade: number;
  precoUnitarioCentavos: number | null;
  custoUnitarioCentavos: number | null;
};

export type Produto = {
  id: number;
  nome: string;
  precoVendaCentavos: number;
  custoCentavos: number;
  quantidade: number;
};

export type Pedido = {
  id: number;
  cliente: string;
  descricao: string;
  itens: ItemPedido[];
  tipoCliente: "cliente" | "consumo_proprio";
  situacaoEntrega:
    | "aguardando_receber"
    | "aguardando_entregar"
    | "entregue"
    | "registrado";
  valorCentavos: number;
  tipoValor: "venda" | "custo";
  lucroCentavos: number;
  dizimoCentavos: number;
  categoria: "venda" | "fora_do_calculo";
  status: "pendente" | "pago" | "registrado";
  observacao: string | null;
  criadoEm: string;
  pagoEm: string | null;
};

export type PedidoFornecedora = {
  id: number;
  mesReferencia: string;
  totalCentavos: number;
  totalUnidades: number;
  freteObservacao: string | null;
  pixCentavos: number | null;
  parceladoCentavos: number | null;
  observacao: string | null;
  itens: Array<{
    produto: string;
    quantidade: number;
    custoUnitarioCentavos: number;
    totalCentavos: number;
  }>;
  criadoEm: string;
};

export type Movimentacao = {
  id: number;
  tipo: string;
  descricao: string;
  valorCentavos: number | null;
  lucroCentavos: number | null;
  dizimoCentavos: number | null;
  criadoEm: string;
};

// Estado bruto persistido (JSONB no Postgres ou arquivo JSON local).
// NÃO contém dados no repositório: os dados reais entram pela ação
// importarEstado da API, a partir de um arquivo local ignorado pelo git.
export type EstadoBruto = {
  versao: 1;
  importado: boolean;
  produtos: Produto[];
  pedidos: Pedido[];
  pedidosFornecedora: PedidoFornecedora[];
  movimentacoes: Movimentacao[];
  dizimoSeparadoCentavos: number;
  proximosIds: {
    produto: number;
    pedido: number;
    fornecedora: number;
    movimentacao: number;
  };
};

export function estadoVazio(): EstadoBruto {
  return {
    versao: 1,
    importado: false,
    produtos: [],
    pedidos: [],
    pedidosFornecedora: [],
    movimentacoes: [],
    dizimoSeparadoCentavos: 0,
    proximosIds: { produto: 1, pedido: 1, fornecedora: 1, movimentacao: 1 },
  };
}

function paraCentavos(reais: number): number {
  return Math.round(reais * 100);
}

export function fmt(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function calcularLucroEDizimo(
  vendaCentavos: number,
  custoCentavos: number,
  quantidadeItens: number,
): { lucroCentavos: number; dizimoCentavos: number } {
  const sobra =
    vendaCentavos - custoCentavos - FRETE_ADS_POR_ITEM_CENTAVOS * quantidadeItens;
  const dizimoCentavos = Math.round(sobra * 0.1);
  return { lucroCentavos: sobra - dizimoCentavos, dizimoCentavos };
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Acha produto pelo nome solto como o Anderson fala no chat
// ("enzima", "mais imune", "+imune").
function acharProduto(produtos: Produto[], busca: string): Produto | null {
  const alvo = normalizar(busca).replace(/^\+/, "mais ");
  const exato = produtos.find((p) => normalizar(p.nome) === alvo);
  if (exato) return exato;
  const candidatos = produtos.filter((p) => {
    const nome = normalizar(p.nome);
    return nome.includes(alvo) || alvo.includes(nome);
  });
  if (candidatos.length === 0) return null;
  if (candidatos.length === 1) return candidatos[0] ?? null;
  return [...candidatos].sort((a, b) => a.nome.length - b.nome.length)[0] ?? null;
}

function registrarMovimentacao(
  estado: EstadoBruto,
  tipo: string,
  descricao: string,
  valores?: {
    valorCentavos?: number | null;
    lucroCentavos?: number | null;
    dizimoCentavos?: number | null;
  },
): void {
  estado.movimentacoes.push({
    id: estado.proximosIds.movimentacao++,
    tipo,
    descricao,
    valorCentavos: valores?.valorCentavos ?? null,
    lucroCentavos: valores?.lucroCentavos ?? null,
    dizimoCentavos: valores?.dizimoCentavos ?? null,
    criadoEm: new Date().toISOString(),
  });
}

// Totais particionados para nada contar duas vezes: previsto (estoque
// livre) + a receber (pedidos pendentes) + realizado (pedidos pagos e
// vendas diretas pagas sem cliente nomeado).
function montarResumo(estado: EstadoBruto) {
  let estoqueUnidades = 0;
  let vendaPrevistaEstoqueCentavos = 0;
  let lucroPrevistoEstoqueCentavos = 0;
  let dizimoPrevistoEstoqueCentavos = 0;
  for (const p of estado.produtos) {
    if (p.quantidade <= 0) continue;
    estoqueUnidades += p.quantidade;
    const venda = p.precoVendaCentavos * p.quantidade;
    const { lucroCentavos, dizimoCentavos } = calcularLucroEDizimo(
      venda,
      p.custoCentavos * p.quantidade,
      p.quantidade,
    );
    vendaPrevistaEstoqueCentavos += venda;
    lucroPrevistoEstoqueCentavos += lucroCentavos;
    dizimoPrevistoEstoqueCentavos += dizimoCentavos;
  }

  const pendentes = estado.pedidos.filter(
    (p) => p.categoria === "venda" && p.status === "pendente",
  );
  const pagos = estado.pedidos.filter(
    (p) => p.categoria === "venda" && p.status === "pago",
  );
  const vendasDiretas = estado.movimentacoes.filter((m) => m.tipo === "venda_paga");

  const totalAReceberCentavos = pendentes.reduce((s, p) => s + p.valorCentavos, 0);
  const lucroAReceberCentavos = pendentes.reduce((s, p) => s + p.lucroCentavos, 0);
  const dizimoAReceberCentavos = pendentes.reduce((s, p) => s + p.dizimoCentavos, 0);
  const lucroRealizadoCentavos =
    pagos.reduce((s, p) => s + p.lucroCentavos, 0) +
    vendasDiretas.reduce((s, m) => s + (m.lucroCentavos ?? 0), 0);
  const dizimoRealizadoCentavos =
    pagos.reduce((s, p) => s + p.dizimoCentavos, 0) +
    vendasDiretas.reduce((s, m) => s + (m.dizimoCentavos ?? 0), 0);

  const lucroTotalCentavos =
    lucroPrevistoEstoqueCentavos + lucroAReceberCentavos + lucroRealizadoCentavos;
  const dizimoTotalCentavos =
    dizimoPrevistoEstoqueCentavos + dizimoAReceberCentavos + dizimoRealizadoCentavos;

  return {
    estoqueUnidades,
    vendaPrevistaEstoqueCentavos,
    lucroPrevistoEstoqueCentavos,
    dizimoPrevistoEstoqueCentavos,
    totalAReceberCentavos,
    quemFaltaPagar: [...new Set(pendentes.map((p) => p.cliente))],
    lucroAReceberCentavos,
    dizimoAReceberCentavos,
    lucroRealizadoCentavos,
    dizimoRealizadoCentavos,
    lucroTotalCentavos,
    dizimoTotalCentavos,
    dizimoSeparadoCentavos: estado.dizimoSeparadoCentavos,
    dizimoFaltaSepararCentavos: Math.max(
      0,
      dizimoTotalCentavos - estado.dizimoSeparadoCentavos,
    ),
  };
}

// Mesmo formato de saída da ação consultarEstado do espaço Muse.
export function consultarEstado(estado: EstadoBruto) {
  const clientesMap = new Map<
    string,
    {
      nome: string;
      pedidos: Pedido[];
      totalPendenteCentavos: number;
      totalPagoCentavos: number;
    }
  >();
  for (const pedido of estado.pedidos) {
    if (pedido.tipoCliente !== "cliente") continue;
    const chave = normalizar(pedido.cliente);
    let cliente = clientesMap.get(chave);
    if (!cliente) {
      cliente = {
        nome: pedido.cliente,
        pedidos: [],
        totalPendenteCentavos: 0,
        totalPagoCentavos: 0,
      };
      clientesMap.set(chave, cliente);
    }
    cliente.pedidos.push(pedido);
    if (pedido.categoria === "venda" && pedido.status === "pendente") {
      cliente.totalPendenteCentavos += pedido.valorCentavos;
    }
    if (pedido.categoria === "venda" && pedido.status === "pago") {
      cliente.totalPagoCentavos += pedido.valorCentavos;
    }
  }

  return {
    importado: estado.importado,
    produtos: [...estado.produtos]
      .sort((a, b) => a.id - b.id)
      .map((p) => {
        const venda = p.precoVendaCentavos * p.quantidade;
        const { lucroCentavos, dizimoCentavos } =
          p.quantidade > 0
            ? calcularLucroEDizimo(venda, p.custoCentavos * p.quantidade, p.quantidade)
            : { lucroCentavos: 0, dizimoCentavos: 0 };
        return {
          id: p.id,
          nome: p.nome,
          precoVendaCentavos: p.precoVendaCentavos,
          custoCentavos: p.custoCentavos,
          quantidade: p.quantidade,
          vendaPrevistaCentavos: venda,
          lucroPrevistoCentavos: lucroCentavos,
          dizimoPrevistoCentavos: dizimoCentavos,
        };
      }),
    pedidosPendentes: estado.pedidos.filter(
      (p) => p.categoria === "venda" && p.status === "pendente",
    ),
    pedidosPagos: estado.pedidos
      .filter((p) => p.categoria === "venda" && p.status === "pago")
      .sort((a, b) => b.id - a.id),
    foraDoCalculo: estado.pedidos.filter((p) => p.categoria === "fora_do_calculo"),
    clientes: [...clientesMap.values()],
    consumoProprio: estado.pedidos.filter((p) => p.tipoCliente === "consumo_proprio"),
    pedidosFornecedora: [...estado.pedidosFornecedora].sort((a, b) => b.id - a.id),
    movimentacoes: [...estado.movimentacoes]
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm) || b.id - a.id)
      .slice(0, 60),
    resumo: montarResumo(estado),
  };
}

export type EstadoConsultado = ReturnType<typeof consultarEstado>;

// ---------------------------------------------------------------------------
// Validação leve dos argumentos vindos da API (sem dependência extra).
// ---------------------------------------------------------------------------

type Args = Record<string, unknown>;

function textoObrigatorio(args: Args, campo: string): string {
  const valor = args[campo];
  if (typeof valor !== "string" || valor.trim() === "") {
    throw new Error(`Informe "${campo}" (texto).`);
  }
  return valor.trim();
}

function textoOpcional(args: Args, campo: string): string | undefined {
  const valor = args[campo];
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor !== "string" || valor.trim() === "") {
    throw new Error(`"${campo}" deve ser um texto não vazio.`);
  }
  return valor.trim();
}

function numeroOpcional(args: Args, campo: string): number | undefined {
  const valor = args[campo];
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    throw new Error(`"${campo}" deve ser um número.`);
  }
  return valor;
}

function inteiro(
  args: Args,
  campo: string,
  padrao: number | undefined,
  min: number,
  max: number,
): number {
  const valor = args[campo];
  if (valor === undefined || valor === null) {
    if (padrao !== undefined) return padrao;
    throw new Error(`Informe "${campo}" (número inteiro).`);
  }
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < min || valor > max) {
    throw new Error(`"${campo}" deve ser um inteiro entre ${min} e ${max}.`);
  }
  return valor;
}

function booleano(args: Args, campo: string, padrao: boolean): boolean {
  const valor = args[campo];
  if (valor === undefined || valor === null) return padrao;
  if (typeof valor !== "boolean") throw new Error(`"${campo}" deve ser true ou false.`);
  return valor;
}

function listaDeItens(args: Args): Array<Record<string, unknown>> {
  const valor = args["itens"];
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > 100) {
    throw new Error('"itens" deve ser uma lista com 1 a 100 itens.');
  }
  return valor as Array<Record<string, unknown>>;
}

// ---------------------------------------------------------------------------
// Operações (mesma semântica das ações do espaço). Mutam o estado bruto;
// quem chama persiste depois. Erros de regra lançam Error com mensagem
// em português, igual ao espaço.
// ---------------------------------------------------------------------------

function marcarClientePago(estado: EstadoBruto, args: Args) {
  const cliente = textoOpcional(args, "cliente");
  const pedidoId = numeroOpcional(args, "pedidoId");
  if (cliente === undefined && pedidoId === undefined) {
    throw new Error("Informe o cliente ou o pedidoId.");
  }
  const pendentes = estado.pedidos.filter(
    (p) => p.categoria === "venda" && p.status === "pendente",
  );
  let pedido: Pedido | undefined;
  if (pedidoId !== undefined) {
    pedido = pendentes.find((p) => p.id === pedidoId);
  } else if (cliente) {
    const alvo = normalizar(cliente);
    pedido =
      pendentes.find((p) => normalizar(p.cliente) === alvo) ??
      pendentes.find((p) => normalizar(p.cliente).includes(alvo));
  }
  if (!pedido) {
    const nomes = pendentes.map((p) => p.cliente).join(", ");
    throw new Error(
      pendentes.length > 0
        ? `Não encontrei pedido pendente para "${cliente ?? pedidoId}". Quem falta pagar: ${nomes}.`
        : "Não há nenhum pedido pendente para marcar como pago.",
    );
  }
  pedido.status = "pago";
  pedido.pagoEm = new Date().toISOString();
  registrarMovimentacao(
    estado,
    "pagamento",
    `${pedido.cliente} pagou ${fmt(pedido.valorCentavos)} (${pedido.descricao}).`,
    {
      valorCentavos: pedido.valorCentavos,
      lucroCentavos: pedido.lucroCentavos,
      dizimoCentavos: pedido.dizimoCentavos,
    },
  );
  const resumo = montarResumo(estado);
  return {
    ok: true,
    mensagem:
      resumo.quemFaltaPagar.length > 0
        ? `${pedido.cliente} pagou ${fmt(pedido.valorCentavos)}. Ainda falta pagar: ${resumo.quemFaltaPagar.join(", ")} (${fmt(resumo.totalAReceberCentavos)} a receber).`
        : `${pedido.cliente} pagou ${fmt(pedido.valorCentavos)}. Ninguém está devendo agora.`,
    cliente: pedido.cliente,
    valorCentavos: pedido.valorCentavos,
    totalAReceberRestanteCentavos: resumo.totalAReceberCentavos,
    quemFaltaPagar: resumo.quemFaltaPagar,
  };
}

function marcarEntregaCliente(estado: EstadoBruto, args: Args) {
  const cliente = textoObrigatorio(args, "cliente");
  const alvo = normalizar(cliente);
  const pedido = estado.pedidos.find(
    (p) =>
      p.tipoCliente === "cliente" &&
      (p.situacaoEntrega === "aguardando_receber" ||
        p.situacaoEntrega === "aguardando_entregar") &&
      (normalizar(p.cliente) === alvo || normalizar(p.cliente).includes(alvo)),
  );
  if (!pedido) {
    throw new Error(`Não encontrei pedido aguardando entrega para "${cliente}".`);
  }
  pedido.situacaoEntrega = "entregue";
  registrarMovimentacao(
    estado,
    "entrega",
    `${pedido.cliente} recebeu o pedido (${pedido.descricao}).`,
    { valorCentavos: pedido.valorCentavos },
  );
  return {
    ok: true,
    mensagem: `Entrega registrada para ${pedido.cliente}. Situação de pagamento continua: ${pedido.status === "pendente" ? `falta pagar ${fmt(pedido.valorCentavos)}` : pedido.status}.`,
    cliente: pedido.cliente,
  };
}

function registrarVenda(estado: EstadoBruto, args: Args) {
  const produtoBusca = textoObrigatorio(args, "produto");
  const quantidade = inteiro(args, "quantidade", 1, 1, 1000);
  const cliente = textoOpcional(args, "cliente");
  const pago = booleano(args, "pago", true);
  const precoVendaReais = numeroOpcional(args, "precoVendaReais");

  if (!pago && !cliente) {
    throw new Error(
      "Para venda a prazo, informe o cliente para deixar o valor a receber no nome dele.",
    );
  }
  const produto = acharProduto(estado.produtos, produtoBusca);
  if (!produto) {
    const nomes = estado.produtos.map((p) => p.nome).join("; ");
    throw new Error(
      `Produto "${produtoBusca}" não encontrado no estoque. Produtos cadastrados: ${nomes || "nenhum"}. Use adicionarEstoque para cadastrar.`,
    );
  }
  if (produto.quantidade < quantidade) {
    throw new Error(
      `Estoque insuficiente de ${produto.nome}: restam ${produto.quantidade} unidade(s) e a venda é de ${quantidade}.`,
    );
  }

  const precoUnitarioCentavos =
    precoVendaReais !== undefined
      ? paraCentavos(precoVendaReais)
      : produto.precoVendaCentavos;
  const valorCentavos = precoUnitarioCentavos * quantidade;
  const { lucroCentavos, dizimoCentavos } = calcularLucroEDizimo(
    valorCentavos,
    produto.custoCentavos * quantidade,
    quantidade,
  );
  produto.quantidade -= quantidade;
  const estoqueRestante = produto.quantidade;
  const descricaoVenda = `${quantidade}× ${produto.nome}`;

  let clienteJaExistia = false;
  if (cliente) {
    clienteJaExistia = estado.pedidos.some(
      (p) => p.tipoCliente === "cliente" && normalizar(p.cliente) === normalizar(cliente),
    );
    estado.pedidos.push({
      id: estado.proximosIds.pedido++,
      cliente,
      descricao: descricaoVenda,
      itens: [
        {
          produto: produto.nome,
          quantidade,
          precoUnitarioCentavos,
          custoUnitarioCentavos: produto.custoCentavos,
        },
      ],
      tipoCliente: "cliente",
      situacaoEntrega: "entregue",
      valorCentavos,
      tipoValor: "venda",
      lucroCentavos,
      dizimoCentavos,
      categoria: "venda",
      status: pago ? "pago" : "pendente",
      observacao: "Compra do estoque livre.",
      criadoEm: new Date().toISOString(),
      pagoEm: pago ? new Date().toISOString() : null,
    });
    registrarMovimentacao(
      estado,
      "venda",
      pago
        ? `Venda da revenda: ${descricaoVenda} para ${cliente}, ${fmt(valorCentavos)} (pago).`
        : `Venda da revenda: ${descricaoVenda} para ${cliente}, ${fmt(valorCentavos)} (falta pagar).`,
      { valorCentavos, lucroCentavos, dizimoCentavos },
    );
  } else {
    registrarMovimentacao(
      estado,
      "venda_paga",
      `Venda da revenda: ${descricaoVenda}, ${fmt(valorCentavos)} (pago).`,
      { valorCentavos, lucroCentavos, dizimoCentavos },
    );
  }

  return {
    ok: true,
    mensagem: `Venda registrada: ${descricaoVenda} por ${fmt(valorCentavos)}${cliente ? ` para ${cliente}` : ""}${pago ? " (pago)" : " (falta pagar)"}. Lucro real ${fmt(lucroCentavos)}, dízimo ${fmt(dizimoCentavos)}. Restam ${estoqueRestante} unidade(s) de ${produto.nome} no estoque livre.${cliente ? (clienteJaExistia ? ` Compra acrescentada ao histórico de ${cliente} na aba Clientes.` : ` Cliente ${cliente} criado na aba Clientes com esta compra.`) : ""}`,
    produto: produto.nome,
    quantidadeVendida: quantidade,
    estoqueRestante,
    valorCentavos,
    lucroCentavos,
    dizimoCentavos,
    cliente: cliente ?? null,
    pago,
  };
}

function adicionarEstoque(estado: EstadoBruto, args: Args) {
  const produtoBusca = textoObrigatorio(args, "produto");
  const quantidade = inteiro(args, "quantidade", undefined, 1, 100000);
  const precoVendaReais = numeroOpcional(args, "precoVendaReais");
  const custoReais = numeroOpcional(args, "custoReais");
  const existente = acharProduto(estado.produtos, produtoBusca);

  if (!existente) {
    if (precoVendaReais === undefined || custoReais === undefined) {
      throw new Error(
        `Produto "${produtoBusca}" ainda não está cadastrado: informe precoVendaReais e custoReais para cadastrar.`,
      );
    }
    estado.produtos.push({
      id: estado.proximosIds.produto++,
      nome: produtoBusca,
      precoVendaCentavos: paraCentavos(precoVendaReais),
      custoCentavos: paraCentavos(custoReais),
      quantidade,
    });
    registrarMovimentacao(
      estado,
      "entrada_estoque",
      `Produto cadastrado no estoque livre: ${quantidade}× ${produtoBusca} (venda ${fmt(paraCentavos(precoVendaReais))}, custo ${fmt(paraCentavos(custoReais))}).`,
    );
    return {
      ok: true,
      mensagem: `${produtoBusca} cadastrado com ${quantidade} unidade(s) no estoque livre.`,
      produto: produtoBusca,
      quantidadeEstoque: quantidade,
    };
  }

  existente.quantidade += quantidade;
  if (precoVendaReais !== undefined) {
    existente.precoVendaCentavos = paraCentavos(precoVendaReais);
  }
  if (custoReais !== undefined) {
    existente.custoCentavos = paraCentavos(custoReais);
  }
  registrarMovimentacao(
    estado,
    "entrada_estoque",
    `Entrada no estoque livre: +${quantidade}× ${existente.nome} (agora ${existente.quantidade} unidade(s)).`,
  );
  return {
    ok: true,
    mensagem: `Estoque de ${existente.nome} atualizado: ${existente.quantidade} unidade(s) livres.`,
    produto: existente.nome,
    quantidadeEstoque: existente.quantidade,
  };
}

function adicionarPedido(estado: EstadoBruto, args: Args) {
  const cliente = textoObrigatorio(args, "cliente");
  const itensBrutos = listaDeItens(args);
  const baixarEstoque = booleano(args, "baixarEstoque", false);
  const pago = booleano(args, "pago", false);
  const foraDoCalculo = booleano(args, "foraDoCalculo", false);
  const tipoCliente = textoOpcional(args, "tipoCliente") ?? "cliente";
  if (tipoCliente !== "cliente" && tipoCliente !== "consumo_proprio") {
    throw new Error('"tipoCliente" deve ser "cliente" ou "consumo_proprio".');
  }
  const situacaoEntrega = textoOpcional(args, "situacaoEntrega");
  const observacao = textoOpcional(args, "observacao");

  const itens = itensBrutos.map((item) => ({
    produto: textoObrigatorio(item, "produto"),
    quantidade: inteiro(item, "quantidade", 1, 1, 1000),
    precoVendaReais: numeroOpcional(item, "precoVendaReais") ?? 0,
    custoReais: numeroOpcional(item, "custoReais") ?? 0,
  }));

  let valorCentavos = 0;
  let custoCentavos = 0;
  let totalItens = 0;
  for (const item of itens) {
    valorCentavos += paraCentavos(item.precoVendaReais) * item.quantidade;
    custoCentavos += paraCentavos(item.custoReais) * item.quantidade;
    totalItens += item.quantidade;
  }
  const calculado = calcularLucroEDizimo(valorCentavos, custoCentavos, totalItens);
  const lucroCentavos = foraDoCalculo ? 0 : calculado.lucroCentavos;
  const dizimoCentavos = foraDoCalculo ? 0 : calculado.dizimoCentavos;
  const descricao = itens.map((item) => `${item.quantidade}× ${item.produto}`).join(", ");

  if (baixarEstoque) {
    const baixas = new Map<number, { produto: Produto; quantidade: number }>();
    for (const item of itens) {
      const produto = acharProduto(estado.produtos, item.produto);
      if (!produto) {
        throw new Error(
          `Não dá para baixar do estoque: produto "${item.produto}" não está cadastrado. Cadastre com adicionarEstoque ou lance o pedido sem baixarEstoque.`,
        );
      }
      const atual = baixas.get(produto.id);
      baixas.set(produto.id, {
        produto,
        quantidade: (atual?.quantidade ?? 0) + item.quantidade,
      });
    }
    for (const { produto, quantidade } of baixas.values()) {
      if (produto.quantidade < quantidade) {
        throw new Error(
          `Estoque insuficiente de ${produto.nome}: restam ${produto.quantidade} unidade(s) e o pedido pede ${quantidade}.`,
        );
      }
    }
    for (const { produto, quantidade } of baixas.values()) {
      produto.quantidade -= quantidade;
    }
  }

  const status: Pedido["status"] = foraDoCalculo
    ? "registrado"
    : pago
      ? "pago"
      : "pendente";
  const entregaPadrao: Pedido["situacaoEntrega"] = foraDoCalculo
    ? "registrado"
    : status === "pago"
      ? "entregue"
      : "aguardando_receber";
  const entregasValidas = [
    "aguardando_receber",
    "aguardando_entregar",
    "entregue",
    "registrado",
  ];
  if (situacaoEntrega !== undefined && !entregasValidas.includes(situacaoEntrega)) {
    throw new Error(`"situacaoEntrega" inválida: ${situacaoEntrega}.`);
  }

  const pedido: Pedido = {
    id: estado.proximosIds.pedido++,
    cliente,
    descricao,
    itens: itens.map((item) => ({
      produto: item.produto,
      quantidade: item.quantidade,
      precoUnitarioCentavos: paraCentavos(item.precoVendaReais),
      custoUnitarioCentavos: paraCentavos(item.custoReais),
    })),
    tipoCliente: tipoCliente as Pedido["tipoCliente"],
    situacaoEntrega: (situacaoEntrega as Pedido["situacaoEntrega"]) ?? entregaPadrao,
    valorCentavos,
    tipoValor: "venda",
    lucroCentavos,
    dizimoCentavos,
    categoria: foraDoCalculo ? "fora_do_calculo" : "venda",
    status,
    observacao: observacao ?? null,
    criadoEm: new Date().toISOString(),
    pagoEm: status === "pago" ? new Date().toISOString() : null,
  };
  estado.pedidos.push(pedido);

  registrarMovimentacao(
    estado,
    foraDoCalculo ? "fora_do_calculo" : "pedido",
    foraDoCalculo
      ? `${cliente} — ${descricao}, ${fmt(valorCentavos)}, fora do lucro e do dízimo.`
      : `${cliente} — ${descricao}, ${fmt(valorCentavos)} (${status === "pago" ? "pago" : "falta pagar"}).`,
    {
      valorCentavos,
      lucroCentavos: foraDoCalculo ? null : lucroCentavos,
      dizimoCentavos: foraDoCalculo ? null : dizimoCentavos,
    },
  );

  return {
    ok: true,
    mensagem: foraDoCalculo
      ? `Pedido de ${cliente} registrado fora do lucro e do dízimo: ${descricao}, ${fmt(valorCentavos)}.`
      : `Pedido de ${cliente} registrado: ${descricao}, ${fmt(valorCentavos)} (${status === "pago" ? "pago" : "falta pagar"}). Lucro real ${fmt(lucroCentavos)}, dízimo ${fmt(dizimoCentavos)}.`,
    pedidoId: pedido.id,
    cliente,
    valorCentavos,
    lucroCentavos,
    dizimoCentavos,
    status,
  };
}

function adicionarPedidoFornecedora(estado: EstadoBruto, args: Args) {
  const mesReferencia = textoObrigatorio(args, "mesReferencia");
  const itensBrutos = listaDeItens(args);
  const freteReais = numeroOpcional(args, "freteReais");
  const freteObservacao = textoOpcional(args, "freteObservacao");
  const descontoPixPercentual = numeroOpcional(args, "descontoPixPercentual") ?? 3;
  const acrescimoParceladoPercentual =
    numeroOpcional(args, "acrescimoParceladoPercentual") ?? 5;
  const observacao = textoOpcional(args, "observacao");

  let totalCentavos = 0;
  let totalUnidades = 0;
  const itens = itensBrutos.map((item) => {
    const produto = textoObrigatorio(item, "produto");
    const quantidade = inteiro(item, "quantidade", 1, 1, 10000);
    const custoUnitarioCentavos = paraCentavos(
      numeroOpcional(item, "custoUnitarioReais") ?? 0,
    );
    const totalItemCentavos = custoUnitarioCentavos * quantidade;
    totalCentavos += totalItemCentavos;
    totalUnidades += quantidade;
    return { produto, quantidade, custoUnitarioCentavos, totalCentavos: totalItemCentavos };
  });
  if (freteReais !== undefined) totalCentavos += paraCentavos(freteReais);
  const pixCentavos = Math.round(totalCentavos * (1 - descontoPixPercentual / 100));
  const parceladoCentavos = Math.round(
    totalCentavos * (1 + acrescimoParceladoPercentual / 100),
  );

  const compra: PedidoFornecedora = {
    id: estado.proximosIds.fornecedora++,
    mesReferencia,
    totalCentavos,
    totalUnidades,
    freteObservacao:
      freteObservacao ??
      (freteReais !== undefined
        ? `Frete de ${fmt(paraCentavos(freteReais))} incluído no total.`
        : "Frete não informado."),
    pixCentavos,
    parceladoCentavos,
    observacao:
      observacao ?? "Registro de consulta: não deduz estoque, lucro nem dízimo.",
    itens,
    criadoEm: new Date().toISOString(),
  };
  estado.pedidosFornecedora.push(compra);
  registrarMovimentacao(
    estado,
    "compra_fornecedora",
    `Compra da fornecedora de ${mesReferencia} registrada: ${totalUnidades} unidades, ${fmt(totalCentavos)} (somente histórico, sem deduzir estoque/lucro/dízimo).`,
    { valorCentavos: totalCentavos },
  );
  return {
    ok: true,
    mensagem: `Compra da fornecedora de ${mesReferencia} registrada: ${totalUnidades} unidades, total ${fmt(totalCentavos)}, Pix ${fmt(pixCentavos)}, parcelado ${fmt(parceladoCentavos)}. Nada foi deduzido do estoque, do lucro ou do dízimo.`,
    pedidoFornecedoraId: compra.id,
    mesReferencia,
    totalCentavos,
    totalUnidades,
    pixCentavos,
    parceladoCentavos,
  };
}

function corrigirLancamento(estado: EstadoBruto, args: Args) {
  const alvo = textoObrigatorio(args, "alvo");
  const id = inteiro(args, "id", undefined, 1, Number.MAX_SAFE_INTEGER);
  const excluir = booleano(args, "excluir", false);
  const motivo = textoOpcional(args, "motivo");
  const sufixoMotivo = motivo ? ` Motivo: ${motivo}.` : "";

  if (alvo === "pedido") {
    const indice = estado.pedidos.findIndex((p) => p.id === id);
    const pedido = estado.pedidos[indice];
    if (!pedido) throw new Error(`Pedido ${id} não encontrado.`);
    if (excluir) {
      estado.pedidos.splice(indice, 1);
      registrarMovimentacao(
        estado,
        "correcao",
        `Pedido de ${pedido.cliente} (${fmt(pedido.valorCentavos)}) excluído por correção.${sufixoMotivo}`,
      );
      return { ok: true, mensagem: `Pedido de ${pedido.cliente} excluído.` };
    }
    const cliente = textoOpcional(args, "cliente");
    const descricao = textoOpcional(args, "descricao");
    const valorReais = numeroOpcional(args, "valorReais");
    const lucroReais = numeroOpcional(args, "lucroReais");
    const dizimoReais = numeroOpcional(args, "dizimoReais");
    const status = textoOpcional(args, "status");
    const situacaoEntrega = textoOpcional(args, "situacaoEntrega");
    const tipoCliente = textoOpcional(args, "tipoCliente");
    const observacao = textoOpcional(args, "observacao");
    if (cliente !== undefined) pedido.cliente = cliente;
    if (descricao !== undefined) pedido.descricao = descricao;
    if (valorReais !== undefined) pedido.valorCentavos = paraCentavos(valorReais);
    if (lucroReais !== undefined) pedido.lucroCentavos = paraCentavos(lucroReais);
    if (dizimoReais !== undefined) pedido.dizimoCentavos = paraCentavos(dizimoReais);
    if (status !== undefined) {
      if (!["pendente", "pago", "registrado"].includes(status)) {
        throw new Error(`"status" inválido: ${status}.`);
      }
      pedido.status = status as Pedido["status"];
      pedido.pagoEm =
        status === "pago"
          ? (pedido.pagoEm ?? new Date().toISOString())
          : status === "pendente"
            ? null
            : pedido.pagoEm;
    }
    if (situacaoEntrega !== undefined) {
      if (
        !["aguardando_receber", "aguardando_entregar", "entregue", "registrado"].includes(
          situacaoEntrega,
        )
      ) {
        throw new Error(`"situacaoEntrega" inválida: ${situacaoEntrega}.`);
      }
      pedido.situacaoEntrega = situacaoEntrega as Pedido["situacaoEntrega"];
    }
    if (tipoCliente !== undefined) {
      if (!["cliente", "consumo_proprio"].includes(tipoCliente)) {
        throw new Error(`"tipoCliente" inválido: ${tipoCliente}.`);
      }
      pedido.tipoCliente = tipoCliente as Pedido["tipoCliente"];
    }
    if (observacao !== undefined) pedido.observacao = observacao;
    registrarMovimentacao(
      estado,
      "correcao",
      `Pedido de ${pedido.cliente} corrigido.${sufixoMotivo}`,
    );
    return { ok: true, mensagem: `Pedido de ${pedido.cliente} corrigido.` };
  }

  if (alvo === "produto") {
    const produto = estado.produtos.find((p) => p.id === id);
    if (!produto) throw new Error(`Produto ${id} não encontrado.`);
    if (excluir) {
      throw new Error(
        "Produto não é excluído pela correção; ajuste quantidadeEstoque para 0 se ele saiu do estoque livre.",
      );
    }
    const nome = textoOpcional(args, "nome");
    const quantidadeEstoque =
      args["quantidadeEstoque"] === undefined
        ? undefined
        : inteiro(args, "quantidadeEstoque", undefined, 0, 100000);
    const precoVendaReais = numeroOpcional(args, "precoVendaReais");
    const custoReais = numeroOpcional(args, "custoReais");
    if (nome !== undefined) produto.nome = nome;
    if (quantidadeEstoque !== undefined) produto.quantidade = quantidadeEstoque;
    if (precoVendaReais !== undefined) {
      produto.precoVendaCentavos = paraCentavos(precoVendaReais);
    }
    if (custoReais !== undefined) produto.custoCentavos = paraCentavos(custoReais);
    registrarMovimentacao(
      estado,
      "correcao",
      `Produto ${produto.nome} corrigido (estoque livre: ${produto.quantidade} unidade(s)).${sufixoMotivo}`,
    );
    return { ok: true, mensagem: `Produto ${produto.nome} corrigido.` };
  }

  if (alvo === "movimentacao") {
    const indice = estado.movimentacoes.findIndex((m) => m.id === id);
    const movimentacao = estado.movimentacoes[indice];
    if (!movimentacao) throw new Error(`Movimentação ${id} não encontrada.`);
    if (excluir) {
      estado.movimentacoes.splice(indice, 1);
      registrarMovimentacao(
        estado,
        "correcao",
        `Movimentação excluída por correção: "${movimentacao.descricao}"${sufixoMotivo}`,
      );
      return { ok: true, mensagem: "Movimentação excluída." };
    }
    const descricao = textoOpcional(args, "descricao");
    const valorReais = numeroOpcional(args, "valorReais");
    const lucroReais = numeroOpcional(args, "lucroReais");
    const dizimoReais = numeroOpcional(args, "dizimoReais");
    if (descricao !== undefined) movimentacao.descricao = descricao;
    if (valorReais !== undefined) movimentacao.valorCentavos = paraCentavos(valorReais);
    if (lucroReais !== undefined) movimentacao.lucroCentavos = paraCentavos(lucroReais);
    if (dizimoReais !== undefined) movimentacao.dizimoCentavos = paraCentavos(dizimoReais);
    registrarMovimentacao(
      estado,
      "correcao",
      `Movimentação corrigida: "${movimentacao.descricao}"${sufixoMotivo}`,
    );
    return { ok: true, mensagem: "Movimentação corrigida." };
  }

  throw new Error('"alvo" deve ser "pedido", "produto" ou "movimentacao".');
}

function marcarDizimoSeparado(estado: EstadoBruto, args: Args) {
  const valorReais = numeroOpcional(args, "valorReais");
  const tudo = booleano(args, "tudo", false);
  if (!tudo && valorReais === undefined) {
    throw new Error("Informe valorReais ou tudo=true.");
  }
  const resumo = montarResumo(estado);
  const novoSeparado = tudo
    ? resumo.dizimoTotalCentavos
    : resumo.dizimoSeparadoCentavos + paraCentavos(valorReais ?? 0);
  if (novoSeparado > resumo.dizimoTotalCentavos) {
    throw new Error(
      `O dízimo total atual é ${fmt(resumo.dizimoTotalCentavos)} e já foram separados ${fmt(resumo.dizimoSeparadoCentavos)}; não dá para separar ${fmt(novoSeparado)}.`,
    );
  }
  const delta = novoSeparado - resumo.dizimoSeparadoCentavos;
  estado.dizimoSeparadoCentavos = novoSeparado;
  registrarMovimentacao(
    estado,
    "dizimo_separado",
    `Dízimo separado: ${fmt(delta)} (total separado ${fmt(novoSeparado)} de ${fmt(resumo.dizimoTotalCentavos)}).`,
    { valorCentavos: delta },
  );
  const falta = resumo.dizimoTotalCentavos - novoSeparado;
  return {
    ok: true,
    mensagem:
      falta > 0
        ? `Dízimo separado registrado: ${fmt(novoSeparado)} de ${fmt(resumo.dizimoTotalCentavos)}. Ainda falta separar ${fmt(falta)}.`
        : `Dízimo totalmente separado: ${fmt(novoSeparado)}.`,
    dizimoSeparadoCentavos: novoSeparado,
    dizimoTotalCentavos: resumo.dizimoTotalCentavos,
    faltaSepararCentavos: falta,
  };
}

// Importação única dos dados reais (vindos do espaço Muse) sem commitá-los:
// o Muse envia o estado bruto pela API com o token, uma única vez.
// Com forcar=true substitui o estado (usar só numa migração refeita).
function importarEstado(estado: EstadoBruto, args: Args): EstadoBruto {
  const forcar = booleano(args, "forcar", false);
  if (estado.importado && !forcar) {
    throw new Error(
      "Os dados já foram importados; nada foi alterado. Use forcar=true só para refazer a migração do zero.",
    );
  }
  const bruto = args["estado"];
  if (typeof bruto !== "object" || bruto === null) {
    throw new Error('Informe "estado" com o estado bruto exportado do espaço Muse.');
  }
  const novo = bruto as Partial<EstadoBruto>;
  if (
    !Array.isArray(novo.produtos) ||
    !Array.isArray(novo.pedidos) ||
    !Array.isArray(novo.pedidosFornecedora) ||
    !Array.isArray(novo.movimentacoes)
  ) {
    throw new Error(
      '"estado" precisa ter produtos, pedidos, pedidosFornecedora e movimentacoes (listas).',
    );
  }
  const maiorId = (lista: Array<{ id: number }>) =>
    lista.reduce((m, item) => Math.max(m, item.id), 0) + 1;
  return {
    versao: 1,
    importado: true,
    produtos: novo.produtos,
    pedidos: novo.pedidos,
    pedidosFornecedora: novo.pedidosFornecedora,
    movimentacoes: novo.movimentacoes,
    dizimoSeparadoCentavos:
      typeof novo.dizimoSeparadoCentavos === "number" ? novo.dizimoSeparadoCentavos : 0,
    proximosIds: {
      produto: maiorId(novo.produtos),
      pedido: maiorId(novo.pedidos),
      fornecedora: maiorId(novo.pedidosFornecedora),
      movimentacao: maiorId(novo.movimentacoes),
    },
  };
}

export const ACOES = [
  "consultarEstado",
  "marcarClientePago",
  "marcarEntregaCliente",
  "registrarVenda",
  "adicionarPedido",
  "adicionarPedidoFornecedora",
  "adicionarEstoque",
  "corrigirLancamento",
  "marcarDizimoSeparado",
  "importarEstado",
] as const;

export type NomeAcao = (typeof ACOES)[number];

// Aplica uma ação e devolve { estado, resultado }. consultarEstado não
// altera nada; as demais devolvem o estado novo para persistir.
export function aplicarAcao(
  estado: EstadoBruto,
  acao: string,
  args: Args,
): { estado: EstadoBruto; resultado: unknown; alterou: boolean } {
  switch (acao) {
    case "consultarEstado":
      return { estado, resultado: consultarEstado(estado), alterou: false };
    case "marcarClientePago":
      return { estado, resultado: marcarClientePago(estado, args), alterou: true };
    case "marcarEntregaCliente":
      return { estado, resultado: marcarEntregaCliente(estado, args), alterou: true };
    case "registrarVenda":
      return { estado, resultado: registrarVenda(estado, args), alterou: true };
    case "adicionarPedido":
      return { estado, resultado: adicionarPedido(estado, args), alterou: true };
    case "adicionarPedidoFornecedora":
      return {
        estado,
        resultado: adicionarPedidoFornecedora(estado, args),
        alterou: true,
      };
    case "adicionarEstoque":
      return { estado, resultado: adicionarEstoque(estado, args), alterou: true };
    case "corrigirLancamento":
      return { estado, resultado: corrigirLancamento(estado, args), alterou: true };
    case "marcarDizimoSeparado":
      return { estado, resultado: marcarDizimoSeparado(estado, args), alterou: true };
    case "importarEstado": {
      const novo = importarEstado(estado, args);
      return {
        estado: novo,
        resultado: {
          ok: true,
          mensagem: "Dados importados para o controle da Mirai.",
          resumo: montarResumo(novo),
        },
        alterou: true,
      };
    }
    default:
      throw new Error(
        `Ação "${acao}" desconhecida. Ações disponíveis: ${ACOES.join(", ")}.`,
      );
  }
}
