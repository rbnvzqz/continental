import { useState, useEffect } from "react";

const STORAGE_KEY = "continental_game_v1";

const JUEGOS = [
  { partida: 1, juego: "2 Tercias",               cartas: 6  },
  { partida: 2, juego: "1 Corrida + 1 Tercia",    cartas: 7  },
  { partida: 3, juego: "2 Corridas",              cartas: 8  },
  { partida: 4, juego: "3 Tercias",               cartas: 9  },
  { partida: 5, juego: "2 Tercias + 1 Corrida",   cartas: 10 },
  { partida: 6, juego: "2 Corridas + 1 Tercia",   cartas: 11 },
  { partida: 7, juego: "4 Tercias",               cartas: 12 },
  { partida: 8, juego: "3 Corridas",              cartas: 12 },
  { partida: 9, juego: "3 Corridas sin descarte", cartas: 12 },
];

function generarTurnos(n) {
  return JUEGOS.map((_, i) => ({
    parte:   i % n,
    reparte: (i + 1) % n,
  }));
}

function initScores(n) {
  return Array.from({ length: n }, () => Array(9).fill(null));
}

function initBonus(n) {
  // bonus[jugadorIdx][partidaIdx] = true si tuvo bonus -50
  return Array.from({ length: n }, () => Array(9).fill(false));
}

// ── SETUP ─────────────────────────────────────────────────────────────────
function Setup({ onStart, savedGame }) {
  const [numJugadores, setNumJugadores] = useState(3);
  const [nombres, setNombres] = useState(["", "", ""]);

  const handleNum = (n) => {
    setNumJugadores(n);
    setNombres((prev) => {
      const next = [...prev];
      while (next.length < n) next.push("");
      return next.slice(0, n);
    });
  };

  const handleNombre = (i, val) => {
    setNombres((prev) => {
      const next = [...prev];
      next[i] = val;
      return next;
    });
  };

  const valid = nombres.every((n) => n.trim() !== "");

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logoTxt}>🃏</div>
        <h1 style={s.title}>Continental</h1>
        <p style={s.sub}>Marcador de puntos</p>

        {savedGame && (
          <button style={s.resumeBtn} onClick={() => onStart(savedGame.nombres, savedGame)}>
            ▶ Continuar partida guardada<br/>
            <span style={{ fontSize: 12, fontWeight: 400, color: "#aaa" }}>
              {savedGame.nombres.join(", ")} · Partida {savedGame.partidaActual + 1}/9
            </span>
          </button>
        )}

        <label style={s.label}>¿Cuántos jugadores?</label>
        <div style={s.numRow}>
          {[2,3,4,5,6].map((n) => (
            <button key={n} onClick={() => handleNum(n)}
              style={{ ...s.numBtn, ...(numJugadores === n ? s.numBtnOn : {}) }}>
              {n}
            </button>
          ))}
        </div>

        <label style={s.label}>Nombres</label>
        {nombres.map((nm, i) => (
          <input key={i} style={s.input} placeholder={`Jugador ${i+1}`}
            value={nm} onChange={(e) => handleNombre(i, e.target.value)} maxLength={18} />
        ))}

        <button style={{ ...s.bigBtn, ...(valid ? {} : s.bigBtnOff) }}
          disabled={!valid} onClick={() => onStart(nombres, null)}>
          {savedGame ? "Nueva partida" : "Comenzar →"}
        </button>
      </div>
    </div>
  );
}

// ── MARCADOR ──────────────────────────────────────────────────────────────
function Marcador({ nombres, initialState, onReset }) {
  const n = nombres.length;
  const turnos = generarTurnos(n);

  const [scores, setScores] = useState(
    initialState?.scores || initScores(n)
  );
  const [bonus, setBonus] = useState(
    initialState?.bonus || initBonus(n)
  );
  const [inputs, setInputs] = useState(
    Array.from({ length: n }, () => Array(9).fill(""))
  );
  const [bonusInputs, setBonusInputs] = useState(
    Array(n).fill(false)
  );
  const [partidaActual, setPartidaActual] = useState(
    initialState?.partidaActual ?? 0
  );
  const [showRef, setShowRef] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Persistencia automática
  useEffect(() => {
    const state = { nombres, scores, bonus, partidaActual };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  }, [scores, bonus, partidaActual, nombres]);

  // Acumulado hasta partida p inclusive (incluyendo bonus)
  const acumulado = (j, p) => {
    let sum = 0;
    for (let i = 0; i <= p; i++) {
      if (scores[j][i] !== null) sum += scores[j][i];
      if (bonus[j][i]) sum -= 50;
    }
    return sum;
  };

  const partidaCompleta = (p) => scores.every((sc) => sc[p] !== null);
  const juegoFinalizado = scores.every((sc) => sc[8] !== null);

  const handleInput = (j, p, val) => {
    setErrorMsg("");
    setInputs((prev) => {
      const next = prev.map((r) => [...r]);
      next[j][p] = val;
      return next;
    });
  };

  const toggleBonusInput = (j) => {
    setBonusInputs((prev) => {
      const next = [...prev];
      next[j] = !next[j];
      return next;
    });
  };

  const guardarPartida = (p) => {
    const vals = nombres.map((_, j) => {
      const v = parseInt(inputs[j][p], 10);
      return isNaN(v) || v < 0 ? null : v;
    });
    const faltantes = nombres.filter((nm, j) => vals[j] === null);
    if (faltantes.length > 0) {
      setErrorMsg(`Falta el puntaje de: ${faltantes.join(", ")}`);
      return;
    }
    setErrorMsg("");
    setScores((prev) => {
      const next = prev.map((r) => [...r]);
      vals.forEach((v, j) => (next[j][p] = v));
      return next;
    });
    setBonus((prev) => {
      const next = prev.map((r) => [...r]);
      bonusInputs.forEach((b, j) => (next[j][p] = b));
      return next;
    });
    setBonusInputs(Array(n).fill(false));
    setInputs((prev) => {
      const next = prev.map((r) => [...r]);
      nombres.forEach((_, j) => (next[j][p] = ""));
      return next;
    });
    if (p < 8) setPartidaActual(p + 1);
  };

  const editarPartida = (p) => {
    setInputs((prev) => {
      const next = prev.map((r) => [...r]);
      nombres.forEach((_, j) => { next[j][p] = scores[j][p] !== null ? String(scores[j][p]) : ""; });
      return next;
    });
    setBonusInputs(bonus.map((b) => b[p]));
    setScores((prev) => {
      const next = prev.map((r) => [...r]);
      nombres.forEach((_, j) => (next[j][p] = null));
      return next;
    });
    setBonus((prev) => {
      const next = prev.map((r) => [...r]);
      nombres.forEach((_, j) => (next[j][p] = false));
      return next;
    });
    setPartidaActual(p);
    setErrorMsg("");
  };

  let ganador = null;
  if (juegoFinalizado) {
    const totales = nombres.map((_, j) => acumulado(j, 8));
    const min = Math.min(...totales);
    ganador = nombres.filter((_, j) => totales[j] === min);
  }

  const turno = turnos[partidaActual];
  const juego = JUEGOS[partidaActual];

  return (
    <div style={s.page}>
      <div style={{ ...s.card, maxWidth: 600, padding: "20px 14px" }}>

        {/* Header */}
        <div style={s.hdr}>
          <span style={{ fontSize: 22 }}>🃏</span>
          <span style={s.hdrTitle}>Continental</span>
          <button style={s.refBtn} onClick={() => setShowRef(!showRef)}>
            {showRef ? "✕" : "ℹ"}
          </button>
        </div>

        {showRef && (
          <div style={s.refBox}>
            2–7 = <b>5 pts</b> &nbsp;·&nbsp; 8–K = <b>10 pts</b> &nbsp;·&nbsp; A = <b>20 pts</b> &nbsp;·&nbsp; Joker = <b>50 pts</b>
            <div style={{ marginTop: 6, color: "#c8f542" }}>
              ⭐ Bonus: quien parte y da exactamente las cartas correctas → <b>−50 pts</b>
            </div>
          </div>
        )}

        {/* Partida activa / ganador */}
        {!juegoFinalizado ? (
          <div style={s.activaBox}>
            <div style={s.activaNum}>Partida {juego.partida} de 9 · {juego.cartas} cartas</div>
            <div style={s.activaNombre}>{juego.juego}</div>
            <div style={s.activaInfo}>
              Parte: <b>{nombres[turno.parte]}</b> &nbsp;·&nbsp; Reparte: <b>{nombres[turno.reparte]}</b>
            </div>
          </div>
        ) : (
          <div style={s.ganadorBox}>
            🏆 {ganador.length === 1 ? `¡Ganó ${ganador[0]}!` : `¡Empate: ${ganador.join(" y ")}!`}
          </div>
        )}

        {/* Inputs partida activa */}
        {!juegoFinalizado && (
          <div style={s.inputsBox}>
            <div style={s.inputsHeader}>Puntos de la partida {juego.partida}</div>
            {nombres.map((nm, j) => {
              const esParte = j === turno.parte;
              return (
                <div key={j} style={s.inputRow}>
                  <div style={s.inputLeft}>
                    <span style={s.inputLabel}>
                      {nm}
                      {esParte && <span style={s.parteBadge}> parte</span>}
                    </span>
                    {esParte && (
                      <button
                        style={{ ...s.bonusToggle, ...(bonusInputs[j] ? s.bonusToggleOn : {}) }}
                        onClick={() => toggleBonusInput(j)}
                      >
                        {bonusInputs[j] ? "⭐ Bonus −50" : "⭐ Bonus?"}
                      </button>
                    )}
                  </div>
                  <input
                    type="number" min="0"
                    style={{
                      ...s.scoreInput,
                      ...(bonusInputs[j] ? s.scoreInputBonus : {})
                    }}
                    placeholder="0"
                    value={inputs[j][partidaActual]}
                    onChange={(e) => handleInput(j, partidaActual, e.target.value)}
                  />
                </div>
              );
            })}
            {errorMsg && <div style={s.error}>{errorMsg}</div>}
            <button style={s.guardarBtn} onClick={() => guardarPartida(partidaActual)}>
              Guardar partida {juego.partida} ✓
            </button>
          </div>
        )}

        {/* Historial */}
        {scores.some((sc) => sc.some((v) => v !== null)) && (
          <div style={{ overflowX: "auto", marginTop: 16 }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={{ ...s.th, textAlign: "left" }}>#</th>
                  {nombres.map((nm, j) => (
                    <th key={j} style={s.th}>{nm}</th>
                  ))}
                  <th style={s.th}></th>
                </tr>
              </thead>
              <tbody>
                {JUEGOS.map((jg, pi) => {
                  if (!partidaCompleta(pi)) return null;
                  return (
                    <tr key={pi} style={{ borderBottom: "1px solid #1e1e1e" }}>
                      <td style={{ ...s.td, textAlign: "left", color: "#777", fontSize: 11 }}>
                        P{jg.partida}<br/>
                        <span style={{ fontSize: 10, color: "#555" }}>{jg.juego.split(" ").slice(0,2).join(" ")}</span>
                      </td>
                      {nombres.map((_, j) => (
                        <td key={j} style={s.td}>
                          <div style={{ lineHeight: 1.4 }}>
                            <div style={{ color: "#ddd", fontSize: 14 }}>
                              {scores[j][pi]}
                              {bonus[j][pi] && <span style={{ color: "#c8f542", fontSize: 11 }}> ⭐</span>}
                            </div>
                            <div style={{ color: "#c8f542", fontSize: 11, fontWeight: 700 }}>{acumulado(j, pi)}</div>
                          </div>
                        </td>
                      ))}
                      <td style={s.td}>
                        <button style={s.editBtn} onClick={() => editarPartida(pi)}>✎</button>
                      </td>
                    </tr>
                  );
                })}
                {juegoFinalizado && (
                  <tr style={{ borderTop: "2px solid #c8f542" }}>
                    <td style={{ ...s.td, color: "#c8f542", fontWeight: 700, textAlign: "left" }}>TOTAL</td>
                    {nombres.map((_, j) => (
                      <td key={j} style={{ ...s.td, color: "#c8f542", fontWeight: 700, fontSize: 16 }}>
                        {acumulado(j, 8)}
                      </td>
                    ))}
                    <td style={s.td}></td>
                  </tr>
                )}
              </tbody>
            </table>
            <div style={s.leyenda}>
              <span style={{ color: "#666" }}>número = partida</span>
              <span style={{ color: "#c8f542" }}>verde = acumulado</span>
              <span style={{ color: "#c8f542" }}>⭐ = bonus −50</span>
            </div>
          </div>
        )}

        {/* Reset */}
        <div style={{ textAlign: "center", marginTop: 20 }}>
          {!confirmReset ? (
            <button style={s.resetBtn} onClick={() => setConfirmReset(true)}>Nueva partida</button>
          ) : (
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <button style={s.resetSi} onClick={onReset}>Sí, reiniciar</button>
              <button style={s.resetNo} onClick={() => setConfirmReset(false)}>Cancelar</button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────
export default function App() {
  const [gameState, setGameState] = useState(null); // null = setup, object = playing

  // Cargar juego guardado
  const [savedGame, setSavedGame] = useState(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Solo mostrar si hay progreso real
        if (parsed.partidaActual > 0 || parsed.scores.some(s => s.some(v => v !== null))) {
          setSavedGame(parsed);
        }
      }
    } catch(e) {}
  }, []);

  const handleStart = (nombres, initial) => {
    if (initial) {
      setGameState({ nombres, initialState: initial });
    } else {
      // Nueva partida: limpiar caché
      try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
      setGameState({ nombres, initialState: null });
      setSavedGame(null);
    }
  };

  const handleReset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
    setSavedGame(null);
    setGameState(null);
  };

  if (!gameState) {
    return <Setup onStart={handleStart} savedGame={savedGame} />;
  }

  return (
    <Marcador
      nombres={gameState.nombres}
      initialState={gameState.initialState}
      onReset={handleReset}
    />
  );
}

// ── STYLES ────────────────────────────────────────────────────────────────
const s = {
  page: {
    minHeight: "100vh", background: "#0a0a0a", display: "flex",
    justifyContent: "center", alignItems: "flex-start",
    padding: "20px 10px", fontFamily: "'Segoe UI', sans-serif", color: "#eee",
  },
  card: {
    background: "#141414", borderRadius: 14, padding: 28,
    width: "100%", maxWidth: 440, boxShadow: "0 4px 32px rgba(0,0,0,0.6)",
  },
  logoTxt: { fontSize: 36, textAlign: "center", display: "block", marginBottom: 4 },
  title: { textAlign: "center", fontSize: 26, margin: "0 0 4px", color: "#fff" },
  sub: { textAlign: "center", color: "#777", marginBottom: 20, fontSize: 14 },
  label: { display: "block", color: "#999", fontSize: 13, marginBottom: 8, marginTop: 16 },
  numRow: { display: "flex", gap: 8 },
  numBtn: {
    flex: 1, padding: "10px 0", borderRadius: 8, border: "2px solid #2a2a2a",
    background: "#1e1e1e", color: "#aaa", fontSize: 16, cursor: "pointer",
  },
  numBtnOn: { border: "2px solid #c8f542", color: "#c8f542", background: "#1a2a0a" },
  input: {
    display: "block", width: "100%", boxSizing: "border-box",
    background: "#1e1e1e", border: "1.5px solid #2a2a2a", borderRadius: 8,
    color: "#fff", fontSize: 15, padding: "10px 12px", marginBottom: 8, outline: "none",
  },
  bigBtn: {
    display: "block", width: "100%", marginTop: 20, padding: "14px 0",
    background: "#c8f542", color: "#000", fontWeight: 700, fontSize: 16,
    border: "none", borderRadius: 10, cursor: "pointer",
  },
  bigBtnOff: { background: "#2a2a2a", color: "#555", cursor: "not-allowed" },
  resumeBtn: {
    display: "block", width: "100%", marginBottom: 16, padding: "12px 14px",
    background: "#1a2a0a", border: "2px solid #c8f542", borderRadius: 10,
    color: "#c8f542", fontWeight: 700, fontSize: 14, cursor: "pointer", textAlign: "center",
    lineHeight: 1.6,
  },

  hdr: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10 },
  hdrTitle: { fontWeight: 700, fontSize: 18, color: "#fff" },
  refBtn: {
    marginLeft: "auto", background: "none", border: "1px solid #333",
    color: "#888", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 13,
  },
  refBox: {
    background: "#1a1a1a", borderRadius: 8, padding: "10px 14px",
    fontSize: 13, color: "#bbb", marginBottom: 10,
  },

  activaBox: {
    background: "#1a2a0a", border: "2px solid #c8f542",
    borderRadius: 10, padding: "12px 16px", marginBottom: 16,
  },
  activaNum: { color: "#c8f542", fontSize: 12, fontWeight: 700, marginBottom: 2 },
  activaNombre: { fontSize: 17, fontWeight: 700, color: "#fff", marginBottom: 4 },
  activaInfo: { fontSize: 12, color: "#aaa" },

  ganadorBox: {
    background: "#1a2a0a", border: "2px solid #c8f542", borderRadius: 10,
    padding: 16, textAlign: "center", fontSize: 20, fontWeight: 700, color: "#c8f542",
    marginBottom: 16,
  },

  inputsBox: {
    background: "#1a1a1a", borderRadius: 10, padding: "14px 14px 12px",
    marginBottom: 8,
  },
  inputsHeader: {
    color: "#888", fontSize: 12, fontWeight: 700, marginBottom: 12,
    textTransform: "uppercase", letterSpacing: 1,
  },
  inputRow: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    marginBottom: 12, gap: 8,
  },
  inputLeft: { flex: 1, display: "flex", flexDirection: "column", gap: 4 },
  inputLabel: { fontSize: 15, color: "#ddd", fontWeight: 600 },
  parteBadge: {
    fontSize: 10, color: "#c8f542", background: "#1a2a0a",
    border: "1px solid #c8f542", borderRadius: 4, padding: "1px 5px",
    marginLeft: 4, fontWeight: 700,
  },
  bonusToggle: {
    background: "none", border: "1px solid #444", color: "#777",
    borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 12,
    width: "fit-content",
  },
  bonusToggleOn: {
    background: "#1a2a0a", border: "1px solid #c8f542",
    color: "#c8f542", fontWeight: 700,
  },
  scoreInput: {
    width: 84, background: "#111", border: "2px solid #c8f542",
    borderRadius: 8, color: "#fff", fontSize: 20, padding: "8px 8px",
    textAlign: "center", outline: "none", flexShrink: 0,
  },
  scoreInputBonus: {
    border: "2px solid #c8f542", background: "#1a2a0a",
  },
  error: {
    color: "#ff6b6b", fontSize: 13, textAlign: "center",
    marginBottom: 8, background: "#2a1010", borderRadius: 6, padding: "6px 10px",
  },
  guardarBtn: {
    display: "block", width: "100%", marginTop: 8, padding: "13px 0",
    background: "#c8f542", color: "#000", fontWeight: 700, fontSize: 15,
    border: "none", borderRadius: 10, cursor: "pointer",
  },

  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: {
    padding: "7px 6px", textAlign: "center",
    borderBottom: "1px solid #2a2a2a", color: "#777", fontWeight: 600, fontSize: 12,
  },
  td: { padding: "8px 6px", textAlign: "center", verticalAlign: "middle" },
  editBtn: {
    background: "none", color: "#444", border: "1px solid #2a2a2a",
    borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 12,
  },
  leyenda: {
    display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center",
    fontSize: 11, marginTop: 6, color: "#555",
  },

  resetBtn: {
    background: "none", border: "1px solid #333", color: "#555",
    borderRadius: 8, padding: "8px 20px", cursor: "pointer", fontSize: 13,
  },
  resetSi: {
    background: "#c8f542", color: "#000", border: "none",
    borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontWeight: 700,
  },
  resetNo: {
    background: "none", border: "1px solid #444", color: "#aaa",
    borderRadius: 8, padding: "8px 16px", cursor: "pointer",
  },
};
