import '@/app/globals.css';
import { Inter, JetBrains_Mono } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata = {
  title: 'Mirai Suplementos - Painel de Gestão',
  description: 'Gestor integrado de planilha, estoque e ordens de venda da Mirai Suplementos.',
  appleWebApp: {
    capable: true,
    title: 'Mirai Estoque',
    statusBarStyle: 'default',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased min-h-screen bg-[#f5f5f5]">
        {children}
      </body>
    </html>
  );
}
