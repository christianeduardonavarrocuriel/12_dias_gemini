"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { CartaReciente } from "@/lib/firestore";

const MAX_CARTA_LENGTH = 500;

const SUGERENCIAS_RAPIDAS = [
  {
    etiqueta: "Paz y salud",
    texto:
      "Querido Santa, este año deseo mucha salud, alegría y unión para toda mi familia.",
  },
  {
    etiqueta: "Un libro de aventuras",
    texto:
      "Me encantaría recibir un libro lleno de historias mágicas para leer junto al árbol de Navidad.",
  },
  {
    etiqueta: "Agradecer este año",
    texto:
      "Solo quiero darte las gracias por la magia de la Navidad y mandarle un abrazo a Rodolfo y a los elfos.",
  },
  {
    etiqueta: "Sorpresa del taller",
    texto:
      "Me he esforzado mucho este año y me gustaría que tú y los elfos elijan una sorpresa especial para mí.",
  },
];

const COPOS_NIEVE = [
  { left: "3%", size: 7, duration: "13s", delay: "0s", soloDesktop: false },
  { left: "9%", size: 6, duration: "16s", delay: "-4s", soloDesktop: true },
  { left: "15%", size: 9, duration: "14s", delay: "-8s", soloDesktop: false },
  { left: "22%", size: 6, duration: "18s", delay: "-2s", soloDesktop: true },
  { left: "29%", size: 8, duration: "13s", delay: "-10s", soloDesktop: false },
  { left: "36%", size: 5, duration: "17s", delay: "-6s", soloDesktop: true },
  { left: "43%", size: 9, duration: "15s", delay: "-1s", soloDesktop: false },
  { left: "50%", size: 7, duration: "19s", delay: "-9s", soloDesktop: true },
  { left: "57%", size: 8, duration: "14s", delay: "-3s", soloDesktop: false },
  { left: "64%", size: 6, duration: "17s", delay: "-12s", soloDesktop: true },
  { left: "71%", size: 9, duration: "15s", delay: "-5s", soloDesktop: false },
  { left: "78%", size: 6, duration: "18s", delay: "-7s", soloDesktop: true },
  { left: "85%", size: 8, duration: "14s", delay: "-11s", soloDesktop: false },
  { left: "91%", size: 7, duration: "16s", delay: "-3s", soloDesktop: true },
  { left: "96%", size: 8, duration: "15s", delay: "-9s", soloDesktop: false },
];

type PestanaBuzon = "postal" | "recientes";

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function Home() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const [pestana, setPestana] = useState<PestanaBuzon>("postal");
  const [postalActual, setPostalActual] = useState<CartaReciente | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);

  async function cargarCartasRecientes() {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Ignorar errores transitorios al cargar el historial inicial
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    let activo = true;

    fetch("/api/cartas", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cartas?: CartaReciente[] } | null) => {
        if (activo && data && Array.isArray(data.cartas)) {
          setCartasRecientes(data.cartas);
        }
      })
      .catch(() => {
        // Ignorar errores transitorios al cargar el historial inicial
      })
      .finally(() => {
        if (activo) {
          setCargandoRecientes(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  function aplicarSugerencia(textoSugerencia: string) {
    setError(null);
    setCarta((prev) => {
      const limpio = prev.trim();
      if (!limpio) {
        return textoSugerencia.slice(0, MAX_CARTA_LENGTH);
      }
      const combinado = `${limpio} ${textoSugerencia}`;
      return combinado.slice(0, MAX_CARTA_LENGTH);
    });
  }

  async function manejarEnvio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa los 3 campos: tu nombre, tu ciudad y tu carta para Santa."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(`Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`);
      return;
    }

    setCargando(true);
    setPestana("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaReciente;
        error?: string;
      };

      const respuestaTexto = data.respuesta ?? data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setError(
          data.error ?? "No pudimos enviar tu carta al Polo Norte. Intenta de nuevo."
        );
        return;
      }

      setPostalActual(
        data.carta
          ? { ...data.carta, respuesta: respuestaTexto }
          : {
              id: crypto.randomUUID(),
              nombre: nombreLimpio,
              ciudad: ciudadLimpia,
              respuesta: respuestaTexto,
              createdAt: new Date().toISOString(),
            }
      );
      setCarta("");
      await cargarCartasRecientes();
    } catch {
      setError(
        "Hubo un problema de conexión con el Polo Norte. Intenta nuevamente."
      );
    } finally {
      setCargando(false);
    }
  }

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="fondo-navidad relative min-h-screen flex flex-col overflow-x-hidden">
      {/* Capa sutil de nieve cayendo en el fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className={`snowflake ${copo.soloDesktop ? "hidden sm:block" : ""}`}
            style={{
              left: copo.left,
              width: `${copo.size}px`,
              height: `${copo.size}px`,
              animationDuration: copo.duration,
              animationDelay: copo.delay,
            }}
          />
        ))}
      </div>

      {/* Encabezado festivo en verde pino con acento dorado */}
      <header className="relative z-10 border-b-2 border-[#b48323] bg-[#123524] text-[#fcf6e8] shadow-md">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#f3d27a]">
              Oficina Postal del Polo Norte
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
              La Correspondencia de Santa
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#184730] border border-[#b48323]/70 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#fdf3da]">
            <span aria-hidden="true">🎄</span>
            <span>Correo Exprés con Rodolfo y los Elfos</span>
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Panel izquierdo: Formulario en papel pergamino */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-6 rounded-2xl border border-[#cbb389] bg-[#fbf4e6]/95 p-5 sm:p-7 shadow-[0_10px_28px_rgba(45,28,12,0.1)]"
          >
            <div className="mb-5">
              <span className="inline-block rounded-full bg-[#7f1d1d] px-3 py-1 text-xs font-semibold tracking-wide text-[#fdf6e7] border border-[#b48323]/60">
                Envío directo al taller
              </span>
              <h2
                id="titulo-formulario"
                className="font-serif text-xl sm:text-2xl font-bold text-[#123524] mt-2.5"
              >
                Escribe tu carta a Santa
              </h2>
              <p className="text-sm text-[#433a2e] mt-1">
                Cuéntale a Santa desde dónde escribes y qué deseas para esta
                Navidad.
              </p>
            </div>

            <form onSubmit={manejarEnvio} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="nombre"
                    className="block text-sm font-semibold text-[#1c1917] mb-1.5"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Ej. Sofía García"
                    className="w-full rounded-xl border border-[#c7b089] bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#786b59] focus:border-[#7f1d1d] focus:outline-none focus:ring-2 focus:ring-[#b48323]/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ciudad"
                    className="block text-sm font-semibold text-[#1c1917] mb-1.5"
                  >
                    Tu ciudad
                  </label>
                  <input
                    id="ciudad"
                    name="ciudad"
                    type="text"
                    required
                    value={ciudad}
                    onChange={(e) => {
                      setCiudad(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Ej. Monterrey"
                    className="w-full rounded-xl border border-[#c7b089] bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#786b59] focus:border-[#7f1d1d] focus:outline-none focus:ring-2 focus:ring-[#b48323]/40"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1c1917]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      caracteresRestantes <= 50
                        ? "text-[#7f1d1d]"
                        : "text-[#574c3e]"
                    }`}
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>
                <textarea
                  id="carta"
                  name="carta"
                  rows={5}
                  required
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Querido Santa, este año me gustaría..."
                  className="w-full resize-y rounded-xl border border-[#c7b089] bg-[#fffaf0] px-3.5 py-3 text-sm leading-relaxed text-[#1c1917] placeholder:text-[#786b59] focus:border-[#7f1d1d] focus:outline-none focus:ring-2 focus:ring-[#b48323]/40"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#574c3e] mb-2">
                  Sugerencias rápidas
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.etiqueta}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="rounded-full border border-[#c5ab7c] bg-[#f4e8d1] px-3 py-1.5 text-xs font-semibold text-[#2d2419] transition hover:border-[#7f1d1d] hover:bg-[#7f1d1d] hover:text-[#fdf6e7] focus:outline-none focus:ring-2 focus:ring-[#b48323]/50 cursor-pointer"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#7f1d1d]/40 bg-[#fdf0ed] px-4 py-3 text-sm font-semibold text-[#7f1d1d]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={cargando}
                className="w-full rounded-xl bg-[#7f1d1d] border border-[#b48323]/70 px-5 py-3.5 text-sm sm:text-base font-bold text-[#fdf6e7] shadow-sm transition hover:bg-[#641216] focus:outline-none focus:ring-2 focus:ring-[#b48323] focus:ring-offset-2 focus:ring-offset-[#fbf4e6] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
              >
                {cargando
                  ? "Enviando al Polo Norte..."
                  : "Enviar carta al Polo Norte"}
              </button>
            </form>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-6 rounded-2xl border border-[#cbb389] bg-[#fbf4e6]/95 p-5 sm:p-7 shadow-[0_10px_28px_rgba(45,28,12,0.1)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#d8c4a0] pb-4 mb-5">
              <div>
                <h2
                  id="titulo-buzon"
                  className="font-serif text-xl sm:text-2xl font-bold text-[#123524]"
                >
                  Buzón Postal Navideño
                </h2>
                <p className="text-xs sm:text-sm text-[#4a4033]">
                  Respuestas oficiales con sello del Polo Norte
                </p>
              </div>

              {/* Pestañas */}
              <div
                role="tablist"
                aria-label="Secciones del buzón"
                className="inline-flex rounded-xl bg-[#e9d9bc] p-1 border border-[#cbb389] self-start sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pestana === "postal"}
                  onClick={() => setPestana("postal")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    pestana === "postal"
                      ? "bg-[#123524] text-[#fdf6e7] shadow-sm"
                      : "text-[#2f261c] hover:text-[#123524]"
                  }`}
                >
                  Postal de Santa
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pestana === "recientes"}
                  onClick={() => setPestana("recientes")}
                  className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    pestana === "recientes"
                      ? "bg-[#123524] text-[#fdf6e7] shadow-sm"
                      : "text-[#2f261c] hover:text-[#123524]"
                  }`}
                >
                  <span>Cartas recientes</span>
                  {cartasRecientes.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold ${
                        pestana === "recientes"
                          ? "bg-[#d4af37] text-[#123524]"
                          : "bg-[#cbb389] text-[#1c1917]"
                      }`}
                    >
                      {cartasRecientes.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Contenido de pestaña: Postal de Santa */}
            {pestana === "postal" && (
              <div>
                {cargando ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#b48323] bg-[#f7ecda] px-6 py-14 text-center">
                    <div
                      aria-hidden="true"
                      className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#7f1d1d] border-2 border-[#d4af37] text-2xl shadow-sm animate-bounce"
                    >
                      🛷
                    </div>
                    <p className="font-serif text-lg font-bold text-[#123524]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-1 text-sm text-[#4a4033]">
                      Rodolfo está preparando el correo de regreso desde el Polo
                      Norte.
                    </p>
                  </div>
                ) : postalActual ? (
                  <article className="borde-sello-postal rounded-2xl p-2.5 shadow-[0_8px_24px_rgba(62,38,14,0.16)]">
                    <div className="rounded-xl border border-[#d6be96] bg-[#fcf6e8] p-5 sm:p-6">
                      {/* Cabecera estilo postal real */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dec9a4] pb-4 mb-5">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7f1d1d]">
                            Tarjeta Postal • Correo Aéreo
                          </p>
                          <p className="mt-1.5 text-sm font-bold text-[#1c1917]">
                            Para: {postalActual.nombre}{" "}
                            <span className="font-medium text-[#574c3e]">
                              — {postalActual.ciudad}
                            </span>
                          </p>
                        </div>

                        {/* Sello postal dentado */}
                        <div className="flex items-center gap-2.5">
                          <div
                            aria-hidden="true"
                            className="hidden sm:flex h-12 w-12 items-center justify-center rounded-full border border-[#7f1d1d]/60 text-[9px] font-bold uppercase tracking-wider text-[#7f1d1d] text-center leading-tight -rotate-12"
                          >
                            Polo
                            <br />
                            Norte
                          </div>
                          <div className="flex flex-col items-center justify-center rounded-md border-2 border-dashed border-[#7f1d1d] bg-[#fdf3e7] px-3 py-1.5 text-center shadow-xs">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7f1d1d]">
                              ★ Polo Norte ★
                            </span>
                            <span className="text-[10px] font-bold text-[#123524]">
                              25 DIC • OFICIAL
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Cuerpo manuscrito de la postal */}
                      <div className="font-handwriting text-base sm:text-[18px] leading-[1.75] text-[#231d16] whitespace-pre-line">
                        {postalActual.respuesta}
                      </div>

                      {/* Firma oficial de la postal */}
                      <div className="mt-6 pt-4 border-t border-[#e7d4b3] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                        <p className="font-handwriting text-lg sm:text-xl font-bold text-[#7f1d1d]">
                          Santa Claus, Polo Norte
                        </p>
                        <span className="text-xs font-medium text-[#5c5040]">
                          {formatearFecha(postalActual.createdAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#b48323]/80 bg-[#f7ecda] px-6 py-14 text-center">
                    <div
                      aria-hidden="true"
                      className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#123524] border border-[#d4af37] text-2xl shadow-xs"
                    >
                      ✉️
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#123524]">
                      Tu postal aparecerá aquí
                    </h3>
                    <p className="mt-1.5 max-w-sm text-sm text-[#4a4033]">
                      Completa el formulario de la izquierda y presiona{" "}
                      <strong className="text-[#1c1917]">
                        &ldquo;Enviar carta al Polo Norte&rdquo;
                      </strong>{" "}
                      para recibir la respuesta de Santa Claus.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Contenido de pestaña: Cartas recientes */}
            {pestana === "recientes" && (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {cargandoRecientes ? (
                  <p className="py-10 text-center text-sm text-[#4a4033]">
                    Revisando el buzón del taller...
                  </p>
                ) : cartasRecientes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#b48323]/80 bg-[#f7ecda] px-6 py-12 text-center">
                    <p className="font-serif text-base font-bold text-[#123524]">
                      Aún no hay cartas en el buzón
                    </p>
                    <p className="mt-1 text-sm text-[#4a4033]">
                      Sé el primero en enviar una carta a Santa desde tu ciudad.
                    </p>
                  </div>
                ) : (
                  cartasRecientes.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-[#d6be96] bg-[#fffaf0] p-4 shadow-xs transition hover:border-[#b48323]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#123524]">
                            {item.nombre}
                          </span>
                          <span className="rounded-full bg-[#efe0c4] border border-[#d6be96] px-2.5 py-0.5 text-xs font-semibold text-[#4a3921]">
                            {item.ciudad}
                          </span>
                        </div>
                        <time
                          dateTime={item.createdAt}
                          className="text-xs font-medium text-[#5c5040]"
                        >
                          {formatearFecha(item.createdAt)}
                        </time>
                      </div>

                      <p className="text-sm text-[#2c251d] line-clamp-3 mb-3">
                        {item.respuesta}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setPostalActual(item);
                          setPestana("postal");
                        }}
                        className="text-xs font-bold text-[#7f1d1d] hover:text-[#5c1212] underline underline-offset-2 cursor-pointer"
                      >
                        Ver postal de respuesta de Santa →
                      </button>
                    </article>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
