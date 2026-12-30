import { loginGoogleConfigurado, loginSenhaConfigurado } from "@/lib/estoque/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Controle de Estoque Mirai — Entrar",
  robots: { index: false, follow: false },
};

const MENSAGENS_ERRO: Record<string, string> = {
  senha: "Senha incorreta. Tente de novo.",
  google: "Não foi possível entrar com o Google. Tente de novo.",
  "google-nao-autorizado":
    "Esta conta Google não tem acesso ao controle. Entre com uma conta autorizada.",
  "google-nao-configurado":
    "O login com Google ainda não foi configurado neste servidor.",
  "nao-configurado": "O acesso ainda não foi configurado neste servidor.",
};

export default async function LoginEstoquePage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const googleConfigurado = loginGoogleConfigurado();
  const senhaConfigurada = loginSenhaConfigurado();
  const mensagemErro = erro ? MENSAGENS_ERRO[erro] : undefined;

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-white px-5 py-10">
      <style>{`
        @keyframes mirai-logo-entra {
          from { opacity: 0; transform: scale(0.78) translateY(26px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes mirai-cartao-entra {
          from { opacity: 0; transform: translateY(34px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .mirai-logo-entra { animation: mirai-logo-entra 1.15s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .mirai-cartao-entra { animation: mirai-cartao-entra 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both; }
        @media (prefers-reduced-motion: reduce) {
          .mirai-logo-entra, .mirai-cartao-entra { animation: none; }
        }
      `}</style>
      <div className="w-full max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon?v=logo2"
          alt="Mirai Suplementos"
          width={512}
          height={512}
          className="mirai-logo-entra mx-auto h-44 w-44 object-contain sm:h-52 sm:w-52"
        />
        <h1 className="mirai-cartao-entra mt-1 text-3xl font-extrabold tracking-tight text-neutral-950">
          Controle de Estoque
        </h1>
        <p className="mirai-cartao-entra mt-2 text-sm text-neutral-600">
          Área interna da Mirai. Entre para ver estoque, clientes, fornecedora,
          lucro e dízimo.
        </p>

        {!googleConfigurado && !senhaConfigurada ? (
          <p className="mirai-cartao-entra mt-6 rounded-xl border border-[#7a1220]/30 bg-[#7a1220]/5 p-4 text-left text-sm text-[#7a1220]">
            O acesso ainda não foi configurado neste servidor (faltam as
            variáveis do login com Google ou ESTOQUE_PASSWORD, além de
            ESTOQUE_SECRET). Nenhum dado é exibido até a configuração ser
            feita.
          </p>
        ) : (
          <div className="mirai-cartao-entra mt-6 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm">
            {mensagemErro ? (
              <p className="mb-4 rounded-lg bg-[#7a1220]/5 px-3 py-2 text-sm font-medium text-[#7a1220]">
                {mensagemErro}
              </p>
            ) : null}

            {googleConfigurado ? (
              <a
                href="/api/estoque/auth/google"
                className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#7a1220] px-4 py-3 font-bold text-white transition hover:bg-[#5f0e19]"
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-base font-extrabold text-[#7a1220]"
                >
                  G
                </span>
                Entrar com Google
              </a>
            ) : null}

            {googleConfigurado && senhaConfigurada ? (
              <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                <span className="h-px flex-1 bg-neutral-200" />
                ou com senha
                <span className="h-px flex-1 bg-neutral-200" />
              </div>
            ) : null}

            {senhaConfigurada ? (
              <form method="post" action="/api/estoque/login">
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
                <button
                  type="submit"
                  className={
                    googleConfigurado
                      ? "mt-4 w-full rounded-lg border border-neutral-950 px-4 py-2.5 font-bold text-neutral-950 transition hover:bg-neutral-950 hover:text-white"
                      : "mt-4 w-full rounded-lg bg-[#7a1220] px-4 py-2.5 font-bold text-white transition hover:bg-[#5f0e19]"
                  }
                >
                  Entrar
                </button>
              </form>
            ) : null}
          </div>
        )}
      </div>
    </main>
  );
}
