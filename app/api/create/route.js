import { NextResponse } from "next/server";
import { askJSON, rateLimit, clean } from "@/lib/claude";

export const maxDuration = 60;

const SYSTEM = `Você é um designer de jogos de cartas para imprimir em casa (print & play).
Crie um jogo ORIGINAL inspirado na ideia do usuário e nas mecânicas de jogos existentes parecidos (cite-os em inspiredBy), sem copiar textos, nomes, personagens ou arte deles.
O jogo deve funcionar só com um baralho impresso + itens que qualquer casa tem (papel, caneta, celular como cronômetro).
Regras de conteúdo:
- Entre 5 e 7 grupos/temas; cada grupo com 7 a 9 cartas. Total entre 36 e 54 cartas.
- Texto de carta CURTO: "title" até 28 caracteres; "hint" opcional até 40 caracteres.
- "points" de 1 a 3 (dificuldade) em todas as cartas.
- Instruções claras, em passos curtos, para alguém que nunca viu o jogo. Português do Brasil. Sem emojis.
Responda SOMENTE com JSON válido:
{"name":"","tagline":"","players":{"min":2,"max":8},"minutes":20,"age":"8+","inspiredBy":[""],"objective":"","extraMaterials":[""],"setup":[""],"howToPlay":[""],"endGame":"","scoring":"","variants":[""],"groups":[{"name":"","description":"","cards":[{"title":"","hint":"","points":1}]}]}`;

export async function POST(req) {
  if (!rateLimit(req, 6)) {
    return NextResponse.json({ error: "Muitas tentativas. Tente de novo mais tarde." }, { status: 429 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Criação automática indisponível. Use o modo manual." }, { status: 503 });
  }
  try {
    const { idea, refinement, inspirations } = await req.json();
    const user = `Ideia: """${clean(idea, 1200)}"""
Jogos parecidos que o usuário já viu (e não quis): ${(inspirations || []).map((s) => clean(s, 80)).join(", ") || "nenhum"}
O que o usuário quer de diferente: """${clean(refinement, 600) || "nada específico"}"""`;
    const g = await askJSON({ system: SYSTEM, user, maxTokens: 6000 });

    const groups = (g.groups || []).slice(0, 8).map((gr) => ({
      name: clean(gr.name, 30),
      description: clean(gr.description, 120),
      cards: (gr.cards || []).slice(0, 12).map((c) => ({
        title: clean(c.title, 40),
        hint: clean(c.hint, 60),
        points: Math.min(3, Math.max(1, Number(c.points) || 1)),
      })).filter((c) => c.title),
    })).filter((gr) => gr.name && gr.cards.length);
    if (!groups.length) throw new Error("Jogo vazio");

    const list = (a, n, m) => (Array.isArray(a) ? a : []).slice(0, n).map((s) => clean(s, m)).filter(Boolean);
    return NextResponse.json({
      game: {
        name: clean(g.name, 60) || "Meu Jogo",
        tagline: clean(g.tagline, 120),
        players: { min: Number(g.players?.min) || 2, max: Number(g.players?.max) || 6 },
        minutes: Number(g.minutes) || 20,
        age: clean(g.age, 8) || "8+",
        inspiredBy: list(g.inspiredBy, 6, 60),
        objective: clean(g.objective, 400),
        extraMaterials: list(g.extraMaterials, 6, 80),
        setup: list(g.setup, 8, 300),
        howToPlay: list(g.howToPlay, 10, 400),
        endGame: clean(g.endGame, 300),
        scoring: clean(g.scoring, 300),
        variants: list(g.variants, 4, 250),
        groups,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.status === 500 ? e.message : "Não consegui criar o jogo agora. Tente de novo." }, { status: 500 });
  }
}
