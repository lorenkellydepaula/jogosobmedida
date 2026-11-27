"use client";

import { useEffect, useRef, useState } from "react";
import { PALETTE, KINDS, polyFor } from "@/lib/design";
import { CARD_SIZES, layoutFor, buildPdf } from "@/lib/pdf";

const EXAMPLES = [
  "Um jogo em que as pessoas adivinham os sons que eu faço. As cartas têm grupos como “sons irritantes” e a carta é, por exemplo, um bebê chorando.",
  "Um jogo cooperativo de cartas em que a família monta uma receita absurda antes que o tempo acabe.",
  "Um jogo de blefe para 4 a 8 pessoas, em que cada um recebe uma profissão secreta e os outros tentam descobrir.",
  "Um jogo de memória com cartas de animais, mas que fica mais difícil a cada rodada.",
];

const LOADING_SEARCH = ["Folheando as caixas de jogos…", "Procurando jogos parecidos…", "Lendo as regras de cabeça…"];
const LOADING_CREATE = ["Embaralhando ideias…", "Escrevendo as cartas…", "Equilibrando as pontuações…", "Revisando as regras…"];

function Shape({ kind, size = 12, color = "#fff" }) {
  const r = size / 2;
  const pts = polyFor(kind, r);
  return (
    <svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`} aria-hidden="true" style={{ flex: "none" }}>
      {pts ? <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={color} /> : <circle r={r} fill={color} />}
    </svg>
  );
}

function Loading({ messages }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % messages.length), 2400);
    return () => clearInterval(t);
  }, [messages]);
  return (
    <div className="panel loading" role="status" aria-live="polite">
      <div className="deck"><i /><i /><i /></div>
      <p>{messages[i]}</p>
      <small>Isso pode levar até 40 segundos.</small>
    </div>
  );
}

const q = (s) => encodeURIComponent(s);

function GameCard({ g }) {
  return (
    <article className="game">
      <h3>{g.name}</h3>
      <div className="meta">
        <span className={`tag ${g.type === "brincadeira" ? "b" : ""}`}>{g.type === "brincadeira" ? "brincadeira" : "jogo"}</span>
        {g.players && <span className="tag p">{g.players} jogadores</span>}
        {g.publisher && <span className="tag p">{g.publisher}</span>}
      </div>
      <p>{g.summary}</p>
      {g.match && <p className="match">{g.match}</p>}
      {g.where_to_buy && <p className="buy"><b>Onde encontrar:</b> {g.where_to_buy}</p>}
      {g.type !== "brincadeira" && (
        <div className="links">
          <a href={`https://www.google.com/search?q=${q("comprar jogo " + g.name)}`} target="_blank" rel="noopener noreferrer">Buscar no Google</a>
          <a href={`https://lista.mercadolivre.com.br/${q(g.name.replace(/\s+/g, "-"))}`} target="_blank" rel="noopener noreferrer">Mercado Livre</a>
          <a href={`https://www.amazon.com.br/s?k=${q(g.name)}`} target="_blank" rel="noopener noreferrer">Amazon</a>
        </div>
      )}
    </article>
  );
}

function PreviewCard({ card, group, gi }) {
  const color = PALETTE[gi % PALETTE.length];
  return (
    <div className="pc" style={{ "--c": color }}>
      <div className="band"><Shape kind={KINDS[gi % KINDS.length]} size={9} /> {group.name}</div>
      <div className="t"><b>{card.title}</b>{card.hint && <i>{card.hint}</i>}</div>
      <div className="dots">{Array.from({ length: card.points || 1 }).map((_, i) => <u key={i} />)}</div>
    </div>
  );
}


const lines = (t) => t.split("\n").map((l) => l.trim()).filter(Boolean);

function Editor({ draft, setDraft, onBuild, onCancel }) {
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const setGroup = (i, k, v) => setDraft((d) => ({ ...d, groups: d.groups.map((g, j) => (j === i ? { ...g, [k]: v } : g)) }));
  const nCards = draft.groups.reduce((n, g) => n + lines(g.cards).length, 0);
  const ok = draft.name.trim() && nCards > 0 && draft.groups.every((g) => !lines(g.cards).length || g.name.trim());
  return (
    <section className="panel">
      <h2>Monte seu jogo</h2>
      <p className="sub">Preencha à vontade; só o nome e as cartas são obrigatórios. Depois você vê a prévia e baixa o PDF.</p>
      <div className="form">
        <div className="f2">
          <div><label className="lbl" htmlFor="gname">Nome do jogo</label><input id="gname" value={draft.name} maxLength={60} onChange={(e) => set("name", e.target.value)} placeholder="Ex.: Quem Faz Esse Barulho?" /></div>
          <div><label className="lbl" htmlFor="gtag">Frase de efeito (opcional)</label><input id="gtag" value={draft.tagline} maxLength={120} onChange={(e) => set("tagline", e.target.value)} /></div>
        </div>
        <div className="f4">
          <div><label className="lbl" htmlFor="pmin">Jogadores (mín.)</label><input id="pmin" type="number" min="1" max="30" value={draft.min} onChange={(e) => set("min", e.target.value)} /></div>
          <div><label className="lbl" htmlFor="pmax">Jogadores (máx.)</label><input id="pmax" type="number" min="1" max="30" value={draft.max} onChange={(e) => set("max", e.target.value)} /></div>
          <div><label className="lbl" htmlFor="mins">Minutos</label><input id="mins" type="number" min="1" max="240" value={draft.minutes} onChange={(e) => set("minutes", e.target.value)} /></div>
          <div><label className="lbl" htmlFor="age">Idade</label><input id="age" value={draft.age} maxLength={8} onChange={(e) => set("age", e.target.value)} /></div>
        </div>
        <div><label className="lbl" htmlFor="obj">Objetivo</label><textarea id="obj" style={{ minHeight: 70 }} value={draft.objective} maxLength={400} onChange={(e) => set("objective", e.target.value)} placeholder="Ex.: Faça os outros adivinharem a carta usando só sons." /></div>
        <div><label className="lbl" htmlFor="how">Como jogar (um passo por linha)</label><textarea id="how" style={{ minHeight: 110 }} value={draft.howToPlay} onChange={(e) => set("howToPlay", e.target.value)} placeholder={"Embaralhe as cartas e deixe o monte no centro.\\nNa sua vez, pegue uma carta sem mostrar.\\nQuem acertar primeiro ganha a carta."} /></div>
        <div><label className="lbl" htmlFor="score">Como termina / pontuação (opcional)</label><textarea id="score" style={{ minHeight: 60 }} value={draft.endGame} maxLength={300} onChange={(e) => set("endGame", e.target.value)} placeholder="Ex.: Vence quem tiver mais cartas quando o monte acabar." /></div>
      </div>

      <h3 style={{ margin: "22px 0 4px" }}>Grupos de cartas</h3>
      <p className="sub">Cada grupo ganha uma cor e uma forma. Escreva uma carta por linha. Dica opcional depois de “|” e dificuldade de 1 a 3 no final. Ex.: <code>Bebê chorando | faça com a boca | 2</code></p>
      <div className="form">
        {draft.groups.map((g, i) => (
          <div className="gedit" key={i} style={{ "--c": PALETTE[i % PALETTE.length] }}>
            <div className="ghead">
              <Shape kind={KINDS[i % KINDS.length]} size={18} color={PALETTE[i % PALETTE.length]} />
              <input aria-label={`Nome do grupo ${i + 1}`} value={g.name} maxLength={30} onChange={(e) => setGroup(i, "name", e.target.value)} placeholder="Nome do grupo (ex.: Sons irritantes)" />
              {draft.groups.length > 1 && <button type="button" className="chip" onClick={() => setDraft((d) => ({ ...d, groups: d.groups.filter((_, j) => j !== i) }))}>Remover</button>}
            </div>
            <textarea aria-label={`Cartas do grupo ${i + 1}`} style={{ minHeight: 120 }} value={g.cards} onChange={(e) => setGroup(i, "cards", e.target.value)} placeholder={"Bebê chorando\\nAlarme de despertador | imite o toque\\nUnha no quadro-negro | | 3"} />
            <div className="count">{lines(g.cards).length} cartas</div>
          </div>
        ))}
        {draft.groups.length < 8 && <div><button type="button" className="btn ghost" onClick={() => setDraft((d) => ({ ...d, groups: [...d.groups, { name: "", cards: "" }] }))}>+ Adicionar grupo</button></div>}
      </div>
      <div className="row">
        <button className="btn teal big" disabled={!ok} onClick={onBuild}>Ver prévia e baixar</button>
        <button className="btn ghost" onClick={onCancel}>← Voltar</button>
        <span className="fine" style={{ margin: 0 }}>{nCards} cartas no total</span>
      </div>
    </section>
  );
}

function draftToGame(d) {
  const groups = d.groups.map((g) => ({
    name: g.name.trim().slice(0, 30),
    description: "",
    cards: lines(g.cards).slice(0, 60).map((l) => {
      const [title, hint, pts] = l.split("|").map((x) => (x || "").trim());
      return { title: title.slice(0, 40), hint: (hint || "").slice(0, 60), points: Math.min(3, Math.max(1, parseInt(pts) || 1)) };
    }).filter((c) => c.title),
  })).filter((g) => g.name && g.cards.length);
  const min = Math.max(1, parseInt(d.min) || 2);
  return {
    name: d.name.trim(), tagline: d.tagline.trim(),
    players: { min, max: Math.max(min, parseInt(d.max) || 6) },
    minutes: parseInt(d.minutes) || 20, age: d.age.trim() || "8+",
    inspiredBy: [], objective: d.objective.trim(), extraMaterials: [], setup: [],
    howToPlay: lines(d.howToPlay), endGame: d.endGame.trim(), scoring: "", variants: [], groups,
  };
}

const EMPTY_DRAFT = { name: "", tagline: "", min: 2, max: 6, minutes: 20, age: "8+", objective: "", howToPlay: "", endGame: "", groups: [{ name: "", cards: "" }, { name: "", cards: "" }] };

async function post(url, body) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Algo deu errado. Tente novamente.");
  return data;
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [idea, setIdea] = useState("");
  const [refinement, setRefinement] = useState("");
  const [games, setGames] = useState([]);
  const [game, setGame] = useState(null);
  const [busy, setBusy] = useState(null); // 'search' | 'create' | 'pdf'
  const [error, setError] = useState("");
  const [ai, setAi] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [size, setSize] = useState("standard");
  const topRef = useRef(null);

  const go = (n) => { setStep(n); setError(""); setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };

  async function search() {
    setError(""); setBusy("search");
    try {
      const data = await post("/api/suggest", { idea });
      setGames(data.games); setAi(data.ai !== false); go(2);
    } catch (e) { setError(e.message); } finally { setBusy(null); }
  }

  async function create() {
    setGame(null);
    setError(""); setBusy("create"); setStep(3); setEditing(false);
    try {
      const { game } = await post("/api/create", { idea, refinement, inspirations: games.map((g) => g.name) });
      setGame(game); setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) { setError(e.message); setStep(2); } finally { setBusy(null); }
  }

  function manual() { setGame(null); setEditing(true); go(3); }
  function build() { setGame(draftToGame(draft)); setEditing(false); go(3); }

  async function download() {
    setBusy("pdf"); setError("");
    try {
      const bytes = await buildPdf(game, size);
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = (game.name.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "jogo") + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) { console.error(e); setError("Não consegui gerar o PDF. Tente de novo."); } finally { setBusy(null); }
  }

  const total = game ? game.groups.reduce((n, g) => n + g.cards.length, 0) : 0;
  const L = layoutFor(size);

  return (
    <main className="wrap">
      <header className="top">
        <div className="logo" aria-hidden="true"><i /><i /><i /></div>
        <div className="brand">Jogo Sob Medida</div>
      </header>

      <section className="hero">
        <h1>Tem uma ideia de jogo? A gente <em>põe no papel</em>.</h1>
        <p>Conte a ideia. Mostramos jogos parecidos que já existem e onde achar. Se nenhum servir, criamos o seu jogo de cartas para imprimir, com marcas de corte e instruções.</p>
      </section>

      <div className="notice" role="note">
        <span aria-hidden="true">⚠️</span>
        <span><b>Uso pessoal e não comercial.</b> Os jogos e arquivos gerados aqui são para brincar em casa, na escola ou entre amigos. É proibido vender, alugar ou usar para qualquer fim lucrativo.</span>
      </div>

      <div ref={topRef} style={{ scrollMarginTop: 12 }} />
      <nav className="steps" aria-label="Etapas">
        {["Sua ideia", "Já existe?", "Seu jogo"].map((t, i) => (
          <div key={t} className={`step ${step === i + 1 ? "on" : step > i + 1 ? "done" : ""}`}>
            <span>{step > i + 1 ? "✓" : i + 1}</span>{t}
          </div>
        ))}
      </nav>

      {step === 1 && (
        <section className="panel">
          <h2>Qual é a sua ideia?</h2>
          <p className="sub">Escreva como se estivesse contando para um amigo: como se joga, o que tem nas cartas, quantas pessoas.</p>
          <label className="lbl" htmlFor="idea">Descrição da ideia</label>
          <textarea id="idea" value={idea} maxLength={1200} onChange={(e) => setIdea(e.target.value)}
            placeholder="Ex.: um jogo em que as pessoas adivinham os sons que eu faço…" />
          <div className="count">{idea.length}/1200</div>
          <div className="chips-label">Sem inspiração? Clique em um exemplo:</div>
          <div className="chips">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" className="chip" onClick={() => setIdea(e)}>{e.length > 62 ? e.slice(0, 60) + "…" : e}</button>
            ))}
          </div>
          {busy === "search" ? <Loading messages={LOADING_SEARCH} /> : (
            <div className="row">
              <button className="btn big" disabled={idea.trim().length < 8} onClick={search}>Ver jogos parecidos →</button>
              <button className="btn ghost" onClick={manual}>Pular e montar meu jogo</button>
            </div>
          )}
          {error && <div className="err" role="alert">{error}</div>}
        </section>
      )}

      {step === 2 && (
        <>
          <section className="panel">
            <h2>Jogos que já existem</h2>
            <p className="sub">Antes de criar algo novo, veja se algum destes já faz o que você imaginou.</p>
            {games.length ? (
              <div className="games">{games.map((g) => <GameCard key={g.name} g={g} />)}</div>
            ) : (
              <p>Não encontrei jogos parecidos com segurança. Que tal criar o seu?</p>
            )}
            <p className="fine">{ai ? "Sugestões feitas por IA a partir do que ela conhece. Podem conter imprecisões: confira nome, regras e disponibilidade antes de comprar." : "Sugestões de um catálogo básico de jogos conhecidos, escolhidas por palavras da sua ideia. Podem não cobrir tudo: busque também por conta própria. Confira regras e disponibilidade antes de comprar."}</p>
          </section>

          <section className="panel cta">
            <h2>Nenhum serviu? Vamos criar o seu</h2>
            <p className="sub">{ai ? "Criamos um jogo original, inspirado nas mecânicas dos parecidos, pronto para imprimir." : "Você escreve os grupos e as cartas e nós montamos o PDF para imprimir, com marcas de corte e instruções."}</p>
            {ai && <><label className="lbl" htmlFor="ref">O que você quer de diferente? (opcional)</label>
            <textarea id="ref" style={{ minHeight: 80 }} value={refinement} maxLength={600} onChange={(e) => setRefinement(e.target.value)}
              placeholder="Ex.: para crianças pequenas, mais engraçado, com times, partidas rápidas…" /></>}
            <div className="row">
              {ai ? <button className="btn teal big" onClick={create}>Criar meu jogo</button> : <button className="btn teal big" onClick={manual}>Montar meu jogo</button>}
              {ai && <button className="btn ghost" onClick={manual}>Prefiro montar manualmente</button>}
              <button className="btn ghost" onClick={() => go(1)}>← Editar ideia</button>
            </div>
            {error && <div className="err" role="alert">{error}</div>}
          </section>
        </>
      )}

      {step === 3 && editing && <Editor draft={draft} setDraft={setDraft} onBuild={build} onCancel={() => (game ? setEditing(false) : go(games.length ? 2 : 1))} />}
      {step === 3 && !game && !editing && busy === "create" && <Loading messages={LOADING_CREATE} />}

      {step === 3 && game && !editing && (
        <>
          <section className="panel">
            <div className="gamehead">
              <div>
                <h2>{game.name}</h2>
                {game.tagline && <p className="sub" style={{ margin: "4px 0 0" }}>{game.tagline}</p>}
              </div>
            </div>
            <div className="facts">
              <span className="tag">{game.players.min}–{game.players.max} jogadores</span>
              <span className="tag">~{game.minutes} min</span>
              <span className="tag">{game.age}</span>
              <span className="tag b">{total} cartas</span>
              {game.inspiredBy.length > 0 && <span className="tag p">inspirado em {game.inspiredBy.join(", ")}</span>}
            </div>
            <div className="rules">
              <div>
                <h4>Objetivo</h4><p>{game.objective}</p>
                {game.extraMaterials.length > 0 && (<><h4 style={{ marginTop: 14 }}>Você também vai precisar</h4><ul>{game.extraMaterials.map((m) => <li key={m}>{m}</li>)}</ul></>)}
                {game.setup.length > 0 && (<><h4 style={{ marginTop: 14 }}>Preparação</h4><ol>{game.setup.map((m) => <li key={m}>{m}</li>)}</ol></>)}
              </div>
              <div>
                <h4>Como jogar</h4><ol>{game.howToPlay.map((m) => <li key={m}>{m}</li>)}</ol>
                {game.endGame && (<><h4 style={{ marginTop: 14 }}>Fim de jogo</h4><p>{game.endGame}</p></>)}
                {game.scoring && (<><h4 style={{ marginTop: 14 }}>Pontuação</h4><p>{game.scoring}</p></>)}
              </div>
            </div>
          </section>

          <section className="panel">
            <h2>Prévia das cartas</h2>
            <p className="sub">Cada ponto no pé da carta indica a dificuldade (1 a 3).</p>
            <div className="groups">
              {game.groups.map((g, gi) => (
                <div className="grp" key={g.name}>
                  <h4><Shape kind={KINDS[gi % KINDS.length]} size={16} color={PALETTE[gi % PALETTE.length]} /> {g.name} <small>· {g.description}</small></h4>
                  <div className="cards">{g.cards.map((c, i) => <PreviewCard key={i} card={c} group={g} gi={gi} />)}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel cta">
            <h2>Baixar para imprimir</h2>
            <p className="sub">PDF em A4 com instruções, marcas de corte e frente/verso das cartas.</p>
            <div className="dl">
              <div>
                <label className="lbl" htmlFor="size">Tamanho das cartas</label>
                <select id="size" value={size} onChange={(e) => setSize(e.target.value)}>
                  {Object.entries(CARD_SIZES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <div className="fine">{L.perPage} cartas por folha · {Math.ceil(total / L.perPage)} folha(s) de frente + verso</div>
              </div>
              <div className="row" style={{ marginTop: 0 }}>
                <button className="btn big" onClick={download} disabled={busy === "pdf"}>{busy === "pdf" ? "Gerando PDF…" : "⬇ Baixar PDF"}</button>
                {ai ? <button className="btn ghost" onClick={create}>Gerar outra versão</button> : <button className="btn ghost" onClick={() => { setEditing(true); }}>Editar jogo</button>}
                <button className="btn ghost" onClick={() => { setGame(null); setIdea(""); setRefinement(""); setGames([]); go(1); }}>Nova ideia</button>
              </div>
            </div>
            {error && <div className="err" role="alert">{error}</div>}
          </section>
        </>
      )}

      <footer>
        <p><b>Uso pessoal e não comercial.</b> Jogos gerados por IA como inspiração; nomes de jogos citados pertencem aos seus respectivos donos.</p>
      </footer>
    </main>
  );
}
