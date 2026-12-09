import { useState, useEffect, useRef } from "react";
import { AREAS, areaConfig, questions, nivel, resumenGlobal, calcular } from "./data.js";

/* ─── BACKEND ───
   Función segura "diagnostico" en Supabase (proyecto LEOSTUDIO WEB). Guarda el
   diagnóstico en la tabla diagnostico_resultados y genera el mini análisis con IA.
   La llave de abajo es la llave pública (anon) de Supabase: puede estar en la página
   porque la tabla no acepta lecturas ni escrituras directas desde el navegador.
   La clave de la IA vive solo en Supabase como secreto. */
const SUPABASE_URL = "https://fprttxwvubeoevbwudpe.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZwcnR0eHd2dWJlb2V2Ynd1ZHBlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyMzM2MDIsImV4cCI6MjEwMjgwOTYwMn0.wuZ3FMkO2sNgCGqEINX6HYEAKpzHZxspRzAmlrV4qjk";
const DIAGNOSTICO_URL = `${SUPABASE_URL}/functions/v1/diagnostico`;

/* Tiempo máximo de espera del análisis (ms). Con Haiku suele tardar menos de 15 s. */
const ANALISIS_TIMEOUT_MS = 30000;

/* Mismo número de WhatsApp que usa leostudioia.com y el aviso de privacidad */
const WHATSAPP_NUM = "523319030727";
const wa = (txt) => `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(txt)}`;
const AVISO_PRIVACIDAD_URL = "https://www.leostudioia.com/aviso-de-privacidad/";
const SITIO_URL = "https://www.leostudioia.com/";

/* Llama a la función segura. Lanza error si no responde bien. */
const llamarDiagnostico = async (payload, signal) => {
  const r = await fetch(DIAGNOSTICO_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}`, apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify(payload),
    signal,
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

/* Evento de Google Analytics 4 (si gtag está cargado) */
const track = (evento, params = {}) => { try { window.gtag && window.gtag("event", evento, params); } catch { /* sin analítica */ } };

/* Normaliza la respuesta a { titulo, secciones: [{titulo, contenido}], cta }. Devuelve null si no hay contenido. */
const normalizarAnalisis = (d) => {
  if (!d || typeof d !== "object" || !Array.isArray(d.secciones)) return null;
  const secciones = d.secciones
    .map((s) => ({ titulo: s.titulo || "", contenido: s.contenido || "" }))
    .filter((s) => String(s.contenido).trim());
  return secciones.length ? { titulo: d.titulo || null, secciones, cta: d.cta || null } : null;
};

/* Texto de una sección: párrafos por doble salto y listas con "- " */
const Parrafos = ({ text }) =>
  String(text).split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b, i) => {
    const lineas = b.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lineas.length > 1 && lineas.every((l) => /^[-•*]\s/.test(l))) return (
      <ul key={i} className="ls-diag__list">{lineas.map((l, j) => <li key={j}>{l.replace(/^[-•*]\s/, "")}</li>)}</ul>
    );
    return <p key={i} className="ls-diag__p">{b}</p>;
  });

/* ─── ÍCONOS (SVG inline) ─── */
const Flecha = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
  </svg>
);
const IconoWhatsApp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2S21.8 6.6 21.8 12 17.4 21.8 12 21.8zM12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12S18.6 0 12 0z" />
  </svg>
);
const Foco = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" />
  </svg>
);

const Logo = ({ small }) => (
  <a className={`ls-diag__logo${small ? " ls-diag__logo--small" : ""}`} href={SITIO_URL} aria-label="LeoStudio, ir al sitio">
    <img src="/diseno-leostudio.webp" alt="" width="108" height="108" />
    <span>Leo<strong>Studio</strong></span>
  </a>
);

/* ─── EMBUDO (resultado) ─── */
const Embudo = ({ areas, debil }) => (
  <ol className="ls-diag__funnel" aria-label="Tu embudo de clientes">
    {AREAS.map((k, i) => {
      const cfg = areaConfig[k], d = areas[k], esDebil = k === debil;
      return (
        <li key={k} className={`ls-diag__stage${esDebil ? " ls-diag__stage--weak" : ""}`} style={{ "--stage-w": `${100 - i * 12}%`, "--stage-c": cfg.color, "--delay": `${300 + i * 150}ms` }}>
          <div className="ls-diag__stage-bar">
            <div className="ls-diag__stage-fill" style={{ "--pct": `${d.pct}%` }} />
            <div className="ls-diag__stage-text">
              <span className="ls-diag__stage-step">{i + 1}. {cfg.etapa}</span>
              <span className="ls-diag__stage-pct">{d.pct}</span>
            </div>
          </div>
          {esDebil && <span className="ls-diag__leak">Aquí se te escapan más clientes</span>}
        </li>
      );
    })}
  </ol>
);

/* Esqueleto mientras se escribe el análisis */
const AnalisisCargando = () => {
  const msgs = ["Leyendo tus respuestas…", "Buscando dónde se te escapan clientes…", "Escribiendo tu mini análisis…"];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((p) => (p + 1) % msgs.length), 2600); return () => clearInterval(t); }, []);
  return (
    <div className="ls-diag__loading" role="status">
      <p key={i} className="ls-diag__loading-msg">{msgs[i]}</p>
      {["45%", "100%", "92%", "70%", "100%", "84%"].map((w, j) => (
        <div key={j} className="ls-diag__skeleton" style={{ width: w, animationDelay: `${j * 0.15}s` }} />
      ))}
    </div>
  );
};

/* ─── APP ─── */
export default function App() {
  const [screen, setScreen] = useState("intro"); // intro | preguntas | consejo | datos | resultado
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saliendo, setSaliendo] = useState(false);
  const [contactName, setContactName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [sitioWeb, setSitioWeb] = useState(""); // trampa anti-bots (campo invisible)
  const [analisis, setAnalisis] = useState(null);
  const [analisisStatus, setAnalisisStatus] = useState("loading"); // loading | ok | error
  const enviado = useRef(false);

  // Sube al inicio en cada cambio de pantalla (importante en celular)
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [screen, currentQ]);

  const q = questions[currentQ];
  const areaActual = q?.area;
  const preguntasArea = questions.filter((x) => x.area === areaActual);
  const posEnArea = preguntasArea.findIndex((x) => x.id === q?.id) + 1;

  const empezar = () => { track("diagnostico_inicio"); setScreen("preguntas"); };

  const responder = (opt) => {
    setAnswers((p) => ({ ...p, [q.id]: opt }));
    setSaliendo(true);
    setTimeout(() => {
      setSaliendo(false);
      const sig = questions[currentQ + 1];
      if (!sig || sig.area !== q.area) setScreen("consejo"); // terminó un tema
      else setCurrentQ((p) => p + 1);
    }, 320);
  };

  const seguirDespuesDeConsejo = () => {
    if (currentQ < questions.length - 1) { setCurrentQ((p) => p + 1); setScreen("preguntas"); }
    else setScreen("datos");
  };

  const atras = () => {
    if (screen === "datos") { setScreen("preguntas"); return; }
    if (currentQ > 0) setCurrentQ((p) => p - 1);
  };

  /* Al pedir el resultado: una sola llamada guarda el diagnóstico y genera el análisis */
  const verResultado = async () => {
    if (!contactName.trim()) return;
    setScreen("resultado");
    if (enviado.current) return;
    enviado.current = true;
    const { globalPct, debil } = calcular(answers);
    track("diagnostico_completado", { puntaje: globalPct, area_debil: debil });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ANALISIS_TIMEOUT_MS);
    try {
      const d = await llamarDiagnostico({
        accion: "propuesta",
        contact_name: contactName,
        business_name: businessName,
        business_type: businessType,
        sitio_web: sitioWeb,
        answers: questions.map((x) => ({ id: x.id, area: x.area, question: x.question, answer: answers[x.id]?.text ?? null, score: answers[x.id]?.score ?? null })),
      }, ctrl.signal);
      const a = normalizarAnalisis(d);
      if (!a) throw new Error("respuesta sin análisis legible");
      setAnalisis(a);
      setAnalisisStatus("ok");
    } catch (err) {
      console.error("No se pudo generar el análisis:", err);
      setAnalisisStatus("error");
    } finally {
      clearTimeout(timer);
    }
  };

  const abrirWhatsApp = (url, origen) => { track("whatsapp_click", { origen }); window.open(url, "_blank", "noopener"); };

  /* ═══ INTRO ═══ */
  if (screen === "intro") return (
    <main className="ls-diag ls-diag--intro">
      <div className="ls-diag__wrap ls-diag__wrap--center">
        <Logo />
        <span className="ls-diag__pill ls-anim" style={{ "--delay": "80ms" }}>Diagnóstico gratuito · 3 minutos</span>
        <h1 className="ls-diag__h1 ls-anim" style={{ "--delay": "160ms" }}>
          ¿Dónde se te están <span className="ls-grad-text">escapando clientes</span>?
        </h1>
        <p className="ls-diag__lead ls-anim" style={{ "--delay": "240ms" }}>
          Contesta 10 preguntas rápidas y descubre en qué parte del camino pierdes clientes. Al final recibes un mini análisis hecho para tu negocio.
        </p>
        <ol className="ls-diag__steps ls-anim" style={{ "--delay": "320ms" }} aria-label="Lo que revisamos">
          {AREAS.map((k, i) => (
            <li key={k} style={{ "--stage-c": areaConfig[k].color }}>
              <span className="ls-diag__steps-num">{i + 1}</span>
              <span><strong>{areaConfig[k].etapa}</strong><small>{areaConfig[k].name}</small></span>
            </li>
          ))}
        </ol>
        <button className="ls-diag__btn ls-diag__btn--primary ls-anim" style={{ "--delay": "400ms" }} onClick={empezar}>
          Empezar mi diagnóstico <Flecha />
        </button>
        <p className="ls-diag__fine ls-anim" style={{ "--delay": "460ms" }}>Sin registro · Resultado al instante</p>
      </div>
    </main>
  );

  /* ═══ PREGUNTAS ═══ */
  if (screen === "preguntas") {
    const sel = answers[q.id];
    const cfg = areaConfig[q.area];
    return (
      <main className="ls-diag">
        <div className="ls-diag__wrap">
          <header className="ls-diag__top">
            <Logo small />
            <span className="ls-diag__count">{currentQ + 1} / {questions.length}</span>
          </header>
          <div className="ls-diag__progress" aria-hidden="true">
            {AREAS.map((k) => {
              const qs = questions.filter((x) => x.area === k);
              const hechas = qs.filter((x) => questions.indexOf(x) < currentQ).length + (k === q.area ? 1 : 0);
              return <div key={k} className="ls-diag__progress-seg"><div style={{ width: `${(hechas / qs.length) * 100}%`, background: areaConfig[k].color }} /></div>;
            })}
          </div>
          <p className="ls-diag__area" style={{ color: cfg.color }}>{cfg.etapa} · {cfg.name} — {posEnArea} de {preguntasArea.length}</p>
          <section key={q.id} className={`ls-diag__question${saliendo ? " ls-diag__question--out" : ""}`} aria-labelledby={`p-${q.id}`}>
            <h2 id={`p-${q.id}`} className="ls-diag__h2">{q.question}</h2>
            <div className="ls-diag__options">
              {q.options.map((opt, i) => {
                const isSel = sel?.text === opt.text;
                return (
                  <button key={i} className={`ls-diag__option${isSel ? " ls-diag__option--sel" : ""}`} style={{ "--delay": `${i * 60}ms` }} onClick={() => responder(opt)} aria-pressed={isSel}>
                    <span className="ls-diag__option-key">{String.fromCharCode(65 + i)}</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </section>
          {currentQ > 0 && <button className="ls-diag__back" onClick={atras}>← Pregunta anterior</button>}
        </div>
      </main>
    );
  }

  /* ═══ MINI CONSEJO al terminar cada tema ═══ */
  if (screen === "consejo") {
    const { areas } = calcular(answers);
    const cfg = areaConfig[areaActual];
    const tip = areas[areaActual].level === "high" ? cfg.consejo.high : cfg.consejo.low;
    const idx = AREAS.indexOf(areaActual);
    return (
      <main className="ls-diag">
        <div className="ls-diag__wrap ls-diag__wrap--center">
          <Logo small />
          <p className="ls-diag__done ls-anim" style={{ color: cfg.color }}>Tema {idx + 1} de 3 listo: {cfg.etapa}</p>
          <div className="ls-diag__tip ls-scale" style={{ "--stage-c": cfg.color }}>
            <span className="ls-diag__tip-icon"><Foco /></span>
            <p className="ls-diag__tip-label">Consejo rápido</p>
            <p className="ls-diag__tip-text">{tip}</p>
          </div>
          <button className="ls-diag__btn ls-diag__btn--primary ls-anim" style={{ "--delay": "200ms" }} onClick={seguirDespuesDeConsejo}>
            {idx < 2 ? <>Seguir con: {areaConfig[AREAS[idx + 1]].etapa}</> : <>Ver mi resultado</>} <Flecha />
          </button>
        </div>
      </main>
    );
  }

  /* ═══ DATOS (al final) ═══ */
  if (screen === "datos") return (
    <main className="ls-diag">
      <div className="ls-diag__wrap ls-diag__wrap--center">
        <Logo small />
        <span className="ls-diag__pill ls-anim">Último paso</span>
        <h1 className="ls-diag__h1 ls-diag__h1--sm ls-anim" style={{ "--delay": "80ms" }}>¿A nombre de quién preparo tu análisis?</h1>
        <p className="ls-diag__lead ls-anim" style={{ "--delay": "140ms" }}>Con tu giro, el análisis habla de tu negocio y no de uno genérico.</p>
        <form className="ls-diag__form ls-anim" style={{ "--delay": "200ms" }} onSubmit={(e) => { e.preventDefault(); verResultado(); }}>
          <label className="ls-diag__field"><span>Tu nombre</span>
            <input type="text" autoComplete="given-name" maxLength={80} required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Ej. Ana" />
          </label>
          <label className="ls-diag__field"><span>¿A qué se dedica tu negocio?</span>
            <input type="text" maxLength={80} value={businessType} onChange={(e) => setBusinessType(e.target.value)} placeholder="Ej. taquería, consultorio dental, taller mecánico" />
          </label>
          <label className="ls-diag__field"><span>Nombre del negocio <em>(opcional)</em></span>
            <input type="text" autoComplete="organization" maxLength={120} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Ej. Tacos Don Pepe" />
          </label>
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="ls-diag__hp" value={sitioWeb} onChange={(e) => setSitioWeb(e.target.value)} />
          <button type="submit" className="ls-diag__btn ls-diag__btn--primary" disabled={!contactName.trim()}>
            Ver mi resultado <Flecha />
          </button>
          <p className="ls-diag__privacy">
            Usamos tu nombre y tus respuestas solo para preparar tu diagnóstico y, si nos escribes, darte seguimiento. No pedimos correo ni teléfono.{" "}
            <a href={AVISO_PRIVACIDAD_URL} target="_blank" rel="noopener noreferrer">Aviso de privacidad</a>.
          </p>
        </form>
        <button className="ls-diag__back" onClick={atras}>← Volver a las preguntas</button>
      </div>
    </main>
  );

  /* ═══ RESULTADO ═══ */
  if (screen === "resultado") {
    const { areas, globalPct, debil } = calcular(answers);
    const nv = nivel(globalPct);
    const cfgDebil = areaConfig[debil];
    const negocio = businessName.trim() || (businessType.trim() ? `mi ${businessType.trim()}` : "mi negocio");
    const waResultado = wa(
      `Hola LeoStudio, soy ${contactName.trim()}. Hice el diagnóstico digital para ${negocio}.\n` +
      `Mi resultado: ${globalPct}/100.\n` +
      `Donde más se me escapan clientes: ${cfgDebil.etapa} (${cfgDebil.name}).\n` +
      `Quiero mi plan completo.`
    );
    const orden = [...AREAS].sort((a, b) => areas[a].pct - areas[b].pct);
    return (
      <main className="ls-diag ls-diag--result">
        <div className="ls-diag__wrap ls-diag__wrap--wide">
          <header className="ls-diag__top"><Logo small /></header>

          <h1 className="ls-diag__h1 ls-diag__h1--sm ls-anim">
            {contactName.trim()}, este es tu <span className="ls-grad-text">diagnóstico</span>
          </h1>
          {(businessName || businessType) && <p className="ls-diag__biz ls-anim" style={{ "--delay": "60ms" }}>{[businessName, businessType].filter(Boolean).join(" · ")}</p>}

          {/* Tarjeta oscura: puntaje + embudo */}
          <section className="ls-diag__verdict ls-scale" aria-label="Tu resultado">
            <div className="ls-diag__score">
              <svg viewBox="0 0 120 120" className="ls-diag__ring" aria-hidden="true">
                <defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#4A5BFF" /><stop offset="100%" stopColor="#9D6FFF" /></linearGradient></defs>
                <circle cx="60" cy="60" r="50" className="ls-diag__ring-bg" />
                <circle cx="60" cy="60" r="50" className="ls-diag__ring-fg" style={{ "--dash": `${(globalPct / 100) * 314.16}` }} />
              </svg>
              <div className="ls-diag__score-num"><strong>{globalPct}</strong><small>de 100</small></div>
            </div>
            <div className="ls-diag__verdict-copy">
              <span className={`ls-diag__level ls-diag__level--${nv.tone}`}>{nv.label}</span>
              <p>{resumenGlobal(globalPct)}</p>
            </div>
            <Embudo areas={areas} debil={debil} />
          </section>

          {/* Mini análisis con IA */}
          <section className="ls-diag__card ls-diag__analysis ls-anim" style={{ "--delay": "200ms" }} aria-label="Tu mini análisis">
            <div className="ls-diag__analysis-head">
              <img src="/perfil-leostudio.webp" alt="" width="48" height="48" />
              <div>
                <p className="ls-diag__eyebrow">Mini análisis para tu negocio</p>
                <h2 className="ls-diag__h3">{analisisStatus === "ok" && analisis?.titulo ? analisis.titulo : "Lo que vemos en tus respuestas"}</h2>
              </div>
            </div>
            {analisisStatus === "loading" && <AnalisisCargando />}
            {analisisStatus === "ok" && analisis && analisis.secciones.map((s, i) => (
              <div key={i} className="ls-diag__section ls-anim" style={{ "--delay": `${i * 120}ms` }}>
                {s.titulo && <h3 className="ls-diag__section-title"><span>{i + 1}</span>{s.titulo}</h3>}
                <Parrafos text={s.contenido} />
              </div>
            ))}
            {analisisStatus === "error" && (
              <p className="ls-diag__p">
                Hoy no pudimos preparar tu análisis automático, pero tus resultados están aquí abajo. Escríbenos por WhatsApp y lo revisamos contigo personalmente.
              </p>
            )}
          </section>

          {/* CTA principal */}
          <section className="ls-diag__cta ls-anim" style={{ "--delay": "260ms" }}>
            <h2 className="ls-diag__cta-title">{analisisStatus === "ok" && analisis?.cta ? analisis.cta : "¿Platicamos 15 minutos de cómo tapar esa fuga?"}</h2>
            <p>Mándanos tu resultado por WhatsApp y te decimos por dónde empezar en tu caso. Sin compromiso.</p>
            <button className="ls-diag__btn ls-diag__btn--wa" onClick={() => abrirWhatsApp(waResultado, "resultado")}>
              <IconoWhatsApp /> Quiero mi plan completo
            </button>
            <small>Se abre WhatsApp con tu resultado ya escrito.</small>
          </section>

          {/* Plan por etapa */}
          <section className="ls-diag__plan" aria-labelledby="plan-t">
            <h2 id="plan-t" className="ls-diag__h2 ls-diag__h2--center">Tu plan, etapa por etapa</h2>
            {orden.map((k, i) => {
              const cfg = areaConfig[k], d = areas[k];
              return (
                <article key={k} className="ls-diag__card ls-diag__plan-card ls-anim" style={{ "--stage-c": cfg.color, "--delay": `${i * 100}ms` }}>
                  <header>
                    <span className="ls-diag__prio">Prioridad {i + 1}</span>
                    <h3 className="ls-diag__h3">{cfg.etapa} <small>· {cfg.name}</small></h3>
                    <span className="ls-diag__plan-pct">{d.pct}/100</span>
                  </header>
                  <p className="ls-diag__p">{cfg.recommendations[d.level]}</p>
                  <ul className="ls-diag__list ls-diag__list--check">{cfg.plan[d.level].map((a, j) => <li key={j}>{a}</li>)}</ul>
                </article>
              );
            })}
          </section>

          {/* Qué hace LeoStudio */}
          <section className="ls-diag__card ls-diag__about">
            <h2 className="ls-diag__h3">Lo que hacemos en LeoStudio</h2>
            <p className="ls-diag__p">Construimos sistemas inteligentes para PyMEs: que te encuentren en Google, que tu página convierta visitas en mensajes y que nadie se quede sin respuesta.</p>
            <ul className="ls-diag__chips">
              {["Anuncios en Google que puedes medir", "Páginas que convierten visitas en mensajes", "Asistentes que responden por ti", "Automatización de tareas repetitivas"].map((t) => <li key={t}>{t}</li>)}
            </ul>
            <a className="ls-diag__link" href={SITIO_URL}>Conoce LeoStudio →</a>
          </section>

          <footer className="ls-diag__foot"><Logo small /><span>Sistemas inteligentes para tu negocio</span></footer>
        </div>

        {/* CTA fijo en celular */}
        <div className="ls-diag__sticky">
          <button className="ls-diag__btn ls-diag__btn--wa" onClick={() => abrirWhatsApp(waResultado, "resultado_fijo")}>
            <IconoWhatsApp /> Quiero mi plan completo
          </button>
        </div>
      </main>
    );
  }

  return null;
}
