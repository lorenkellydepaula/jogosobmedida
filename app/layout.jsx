import "./globals.css";

export const metadata = {
  title: "Jogo Sob Medida — crie seu jogo de cartas para imprimir",
  description:
    "Descreva uma ideia de jogo. Mostramos jogos que já existem e, se nenhum servir, criamos um jogo de cartas para imprimir, com marcas de corte e instruções.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
