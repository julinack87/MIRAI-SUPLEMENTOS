import { loginConfigurado } from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Controle de Estoque Mirai — Entrar",
  robots: { index: false, follow: false },
};

export default async function LoginEstoquePage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const configurado = loginConfigurado();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <p className="text-sm font-bold tracking-wide text-[#7a1220]">mirai SUPLEMENTOS</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-950">
        Controle de Estoque
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        Área interna da Mirai. Entre com a senha para ver estoque, clientes,
        fornecedora, lucro e dízimo.
      </p>

      {!configurado ? (
        <p className="mt-6 rounded-xl border border-[#7a1220]/30 bg-[#7a1220]/5 p-4 text-sm text-[#7a1220]">
          O acesso ainda não foi configurado neste servidor (faltam
          ESTOQUE_PASSWORD e ESTOQUE_SECRET). Nenhum dado é exibido até a
          configuração ser feita.
        </p>
      ) : (
        <form
          method="post"
          action="/api/estoque/login"
          className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"
        >
          <label htmlFor="senha" className="text-sm font-semibold text-neutral-900">
            Senha
          </label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-[#7a1220] focus:ring-2 focus:ring-[#7a1220]/20"
          />
          {erro === "senha" ? (
            <p className="mt-3 text-sm font-medium text-[#7a1220]">
              Senha incorreta. Tente de novo.
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-4 w-full rounded-lg bg-[#7a1220] px-4 py-2.5 font-bold text-white transition hover:bg-[#5f0e19]"
          >
            Entrar
          </button>
        </form>
      )}
    </main>
  );
}
