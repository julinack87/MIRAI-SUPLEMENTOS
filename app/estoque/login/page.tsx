import { loginGoogleConfigurado, loginSenhaConfigurado } from "@/lib/estoque/auth";
import LoginVisual from "./LoginVisual";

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
  return (
    <LoginVisual
      googleConfigurado={loginGoogleConfigurado()}
      senhaConfigurada={loginSenhaConfigurado()}
      mensagemErro={erro ? MENSAGENS_ERRO[erro] : undefined}
    />
  );
}
