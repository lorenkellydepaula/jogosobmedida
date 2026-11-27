# Jogo Sob Medida

Site onde você descreve uma ideia de jogo → vê jogos que já existem (resumo + onde encontrar) → se nenhum servir, gera um jogo de cartas original para imprimir (PDF A4 com instruções, marcas de corte e frente/verso).

Aviso de **uso pessoal e não comercial** aparece no topo, no rodapé do site e em todas as páginas do PDF.

## Rodar local
```bash
npm install
cp .env.example .env.local   # coloque sua ANTHROPIC_API_KEY
npm run dev
```

## Deploy no Vercel
1. Suba esta pasta para um repositório no GitHub (ou rode `npx vercel` na pasta).
2. No Vercel: **Add New → Project** → importe o repositório (Next.js é detectado sozinho).
3. Em **Settings → Environment Variables** adicione `ANTHROPIC_API_KEY` (e, se quiser, `ANTHROPIC_MODEL`).
4. Deploy.

## Como funciona
- `app/api/suggest` — pede à IA jogos reais parecidos com a ideia (sem inventar links; os botões de busca são montados no navegador).
- `app/api/create` — cria o jogo (grupos, cartas, regras) em JSON.
- `lib/pdf.js` — gera o PDF no navegador (pdf-lib): regras, guia de impressão, folhas de frente e verso com marcas de corte. O verso é espelhado para alinhar no duplex pela borda longa.
- Limite simples de uso por IP em `lib/claude.js` (memória da função; serve como freio básico de custo).

## Observações
- As sugestões de jogos vêm do conhecimento do modelo, sem busca na web: podem errar. O site avisa o usuário para conferir.
- O PDF usa fonte padrão (sem emojis); caracteres fora do alfabeto latino são descartados.
