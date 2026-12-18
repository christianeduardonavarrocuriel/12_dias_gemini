import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { guardarCartaEnFirestore } from "@/lib/firestore";
import { MAX_CARTA_LENGTH, obtenerCartasRecientes } from "@/lib/santa";

const MODELO_SANTA = "gemini-3.8-flash";
const VERTEX_PROJECT = "gdp-event-jjrwub";
const VERTEX_LOCATION = "global";

const ai = new GoogleGenAI({
  vertexai: true,
  project: VERTEX_PROJECT,
  location: VERTEX_LOCATION,
});

const INSTRUCCIONES_SANTA = `Eres Santa Claus respondiendo cartas desde tu taller en el Polo Norte.
Responde siempre en español con un tono amigable, chistoso, cálido y juguetón.
Dirígete a la persona por su nombre, menciona su ciudad y haz referencia específica a lo que escribió en su carta.
Incluye algún detalle navideño del taller (como los elfos, Rodolfo, el trineo, los renos) incluso añade un chiste acerca de que el Grinch no podrá boicotear el regalo de esa persona, para finalizar, despídete firmando como Santa Claus.
Mantén la respuesta en 2 o 3 párrafos breves para que luzca bien en una tarjeta postal.`;

export async function GET() {
  const cartas = obtenerCartasRecientes();
  return NextResponse.json(
    { cartas },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser JSON válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Datos inválidos en la solicitud." },
      { status: 400 }
    );
  }

  const { nombre, ciudad, carta } = body as Record<string, unknown>;

  const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
  const ciudadLimpia = typeof ciudad === "string" ? ciudad.trim() : "";
  const cartaLimpia = typeof carta === "string" ? carta.trim() : "";

  if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
    return NextResponse.json(
      {
        error:
          "Por favor completa los 3 campos: tu nombre, tu ciudad y tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (cartaLimpia.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actual: ${cartaLimpia.length}).`,
      },
      { status: 400 }
    );
  }

  let respuesta = "";
  try {
    const prompt = `Nombre: ${nombreLimpio}\nCiudad: ${ciudadLimpia}\nCarta para Santa:\n${cartaLimpia}`;
    const result = await ai.models.generateContent({
      model: MODELO_SANTA,
      contents: prompt,
      config: {
        systemInstruction: INSTRUCCIONES_SANTA,
      },
    });
    respuesta = result.text?.trim() ?? "";
  } catch (error) {
    console.error("Error al generar respuesta de Santa con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo conectar con el taller de Santa en este momento. Intenta de nuevo más tarde.",
      },
      { status: 502 }
    );
  }

  if (!respuesta) {
    return NextResponse.json(
      {
        error:
          "Santa no pudo escribir su respuesta en este momento. Intenta de nuevo.",
      },
      { status: 502 }
    );
  }

  let registro = {
    id: crypto.randomUUID(),
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    respuesta,
    createdAt: new Date().toISOString(),
  };

  try {
    registro = await guardarCartaEnFirestore({
      nombre: nombreLimpio,
      ciudad: ciudadLimpia,
      carta: cartaLimpia,
      respuesta,
    });
  } catch (error) {
    console.error("Error al guardar la carta en Firestore:", error);
  }

  return NextResponse.json(
    {
      carta: registro,
      respuesta,
    },
    { status: 201 }
  );
}
