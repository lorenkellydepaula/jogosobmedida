// Catálogo embutido (usado quando não há chave de IA). Só jogos conhecidos.
const BR = "Lojas de brinquedos e de jogos de tabuleiro, marketplaces (Mercado Livre, Amazon) e lojas online especializadas.";
export const CATALOG = [
  { name: "Mímica", type: "brincadeira", players: "4-12", keywords: "mimica gestos adivinhar atuar encenar sem falar filme", summary: "Um jogador representa uma palavra ou título só com gestos, sem falar, e os outros tentam adivinhar antes do tempo acabar.", where_to_buy: "Brincadeira tradicional e gratuita, não precisa comprar." },
  { name: "Imagem & Ação", type: "jogo", publisher: "Grow", players: "4-16", keywords: "desenho mimica adivinhar equipes desenhar gestos palavras cartas", summary: "Em equipes, um jogador desenha ou faz mímica de palavras das cartas para o grupo adivinhar, avançando no tabuleiro.", where_to_buy: BR },
  { name: "Pictionary", type: "jogo", publisher: "Mattel", players: "3-16", keywords: "desenho desenhar adivinhar equipes palavras cartas", summary: "Equipes se revezam desenhando palavras das cartas, sem letras nem falas, para que os colegas adivinhem em tempo limitado.", where_to_buy: BR },
  { name: "Taboo", type: "jogo", publisher: "Hasbro", players: "4-10", keywords: "adivinhar palavras proibidas falar descrever equipes cartas", summary: "Você precisa fazer sua equipe adivinhar uma palavra sem usar certas palavras proibidas listadas na própria carta.", where_to_buy: BR },
  { name: "Código Secreto (Codenames)", type: "jogo", publisher: "Devir", players: "4-8", keywords: "palavras dicas equipes espiao codigo adivinhar associacao cartas", summary: "Dois chefes de espionagem dão dicas de uma palavra para as equipes encontrarem seus agentes em uma grade de cartas.", where_to_buy: BR },
  { name: "Dixit", type: "jogo", publisher: "Libellud / Galápagos", players: "3-6", keywords: "imaginacao cartas ilustradas historia associacao criatividade adivinhar", summary: "Quem conta a vez dá uma pista sobre uma carta ilustrada; os outros escolhem cartas parecidas e tentam achar a original.", where_to_buy: BR },
  { name: "Just One", type: "jogo", publisher: "Repos / Galápagos", players: "3-7", keywords: "cooperativo palavras dicas adivinhar uma palavra amigos", summary: "Cooperativo: cada um escreve uma dica de uma palavra; dicas repetidas são anuladas, e um jogador tenta adivinhar com o que sobrar.", where_to_buy: BR },
  { name: "Time's Up!", type: "jogo", publisher: "Repos", players: "4-18", keywords: "adivinhar equipes personagens mimica rodadas palavras cartas", summary: "Equipes adivinham os mesmos personagens em três rodadas: descrevendo, com uma só palavra e com mímica.", where_to_buy: BR },
  { name: "Perfil", type: "jogo", publisher: "Grow", players: "2-20", keywords: "perfil dicas adivinhar pessoas lugares cultura geral cartas quiz", summary: "Um jogador lê dicas de uma carta, da mais difícil para a mais fácil, e os outros tentam descobrir quem ou o que é.", where_to_buy: BR },
  { name: "Cranium", type: "jogo", publisher: "Hasbro", players: "4-16", keywords: "equipes mimica desenho som imitar sons criatividade variado desafios", summary: "Equipes avançam cumprindo desafios variados: mímica, desenho, esculpir, cantarolar músicas e imitar sons.", where_to_buy: BR },
  { name: "Anomia", type: "jogo", publisher: "Devir", players: "3-6", keywords: "rapido reflexo categorias cartas velocidade palavras festa", summary: "Cartas mostram símbolos e categorias; quando dois jogadores têm o mesmo símbolo, disputam quem diz primeiro uma palavra da categoria do outro.", where_to_buy: BR },
  { name: "Dobble (Spot it!)", type: "jogo", publisher: "Asmodee / Galápagos", players: "2-8", keywords: "rapido reflexo observacao cartas simbolos velocidade criancas", summary: "Cada par de cartas tem exatamente um símbolo em comum; vence quem o identifica primeiro, em vários minijogos.", where_to_buy: BR },
  { name: "Jogo da Memória", type: "brincadeira", players: "2-6", keywords: "memoria pares cartas criancas animais", summary: "Cartas em pares ficam viradas para baixo; cada jogador vira duas por vez tentando achar pares iguais.", where_to_buy: "Clássico vendido em lojas de brinquedos; também dá para imprimir e fazer em casa." },
  { name: "Uno", type: "jogo", publisher: "Mattel", players: "2-10", keywords: "cartas cores descartar rapido familia baralho", summary: "Descarte cartas combinando cor ou número, usando cartas especiais para atrapalhar os outros, e seja o primeiro a ficar sem cartas.", where_to_buy: BR },
  { name: "Lobisomem (Werewolf)", type: "jogo", publisher: "várias editoras", players: "6-20", keywords: "blefe papeis secretos dedução identidade grupo festa mentir", summary: "Cada um recebe um papel secreto; a vila tenta descobrir quem são os lobisomens enquanto eles eliminam os moradores à noite.", where_to_buy: "Há versões em cartas em lojas de jogos; também é jogado só com papel." },
  { name: "Stop (Adedonha)", type: "brincadeira", players: "2-10", keywords: "categorias letras palavras papel caneta rapido", summary: "Sorteia-se uma letra e todos escrevem palavras de cada categoria; quem termina primeiro grita “Stop” e conferem-se os pontos.", where_to_buy: "Brincadeira tradicional que só precisa de papel e caneta." },
  { name: "Telefone sem Fio", type: "brincadeira", players: "5-20", keywords: "sons sussurrar mensagem distorcer grupo festa ouvir", summary: "Uma frase é sussurrada de pessoa em pessoa; a graça é ver como ela chega deformada ao final.", where_to_buy: "Brincadeira tradicional e gratuita." },
  { name: "Cara a Cara", type: "jogo", publisher: "Estrela", players: "2", keywords: "dedução perguntas adivinhar dois jogadores rostos personagens", summary: "Cada jogador tenta descobrir o personagem secreto do outro fazendo perguntas de sim ou não e eliminando opções.", where_to_buy: BR },
];

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function searchCatalog(idea) {
  const words = new Set(norm(idea).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  return CATALOG
    .map((g) => {
      const keys = new Set(norm(g.keywords + " " + g.name).split(/[^a-z0-9]+/));
      let score = 0;
      for (const w of words) {
        if (keys.has(w)) score += 2;
        else for (const k of keys) if (k.length > 4 && (k.startsWith(w.slice(0, 5)) && w.length > 4)) { score += 1; break; }
      }
      return { g, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ g }) => ({ publisher: "", match: "", ...g }));
}
