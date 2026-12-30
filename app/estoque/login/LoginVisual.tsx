"use client";

import { useEffect, useState } from "react";

export default function LoginVisual({
  googleConfigurado,
  senhaConfigurada,
  mensagemErro,
}: {
  googleConfigurado: boolean;
  senhaConfigurada: boolean;
  mensagemErro?: string;
}) {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    // Só começa a animação depois que a página já pintou na tela,
    // para ela não rodar escondida atrás da tela de abertura do iPhone.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPronto(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  const logoClasse = pronto
    ? "translate-y-0 scale-100 opacity-100"
    : "translate-y-8 scale-[0.78] opacity-0";
  const cartaoClasse = pronto
    ? "translate-y-0 opacity-100"
    : "translate-y-10 opacity-0";

  return (
    <main
      className="flex min-h-dvh w-full items-center justify-center px-5 py-10"
      style={{ backgroundColor: "#ffffff" }}
    >
      <style>{`html, body { background-color: #ffffff; }`}</style>
      <div className="w-full max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/apple-icon?v=logo2"
          alt="Mirai Suplementos"
          width={180}
          height={180}
          fetchPriority="high"
          className={`mx-auto h-44 w-44 object-contain transition-all duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:h-52 sm:w-52 ${logoClasse}`}
        />
        <h1
          className={`mt-1 text-3xl font-extrabold tracking-tight text-neutral-950 transition-all delay-[350ms] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${cartaoClasse}`}
        >
          Controle de Estoque
        </h1>
        <p
          className={`mt-2 text-sm text-neutral-600 transition-all delay-[350ms] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${cartaoClasse}`}
        >
          Área interna da Mirai. Entre para ver estoque, clientes, fornecedora,
          lucro e dízimo.
        </p>

        {!googleConfigurado && !senhaConfigurada ? (
          <p
            className={`mt-6 rounded-xl border border-[#7a1220]/30 bg-[#7a1220]/5 p-4 text-left text-sm text-[#7a1220] transition-all delay-[350ms] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${cartaoClasse}`}
          >
            O acesso ainda não foi configurado neste servidor (faltam as
            variáveis do login com Google ou ESTOQUE_PASSWORD, além de
            ESTOQUE_SECRET). Nenhum dado é exibido até a configuração ser
            feita.
          </p>
        ) : (
          <div
            className={`mt-6 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition-all delay-[350ms] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${cartaoClasse}`}
          >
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
