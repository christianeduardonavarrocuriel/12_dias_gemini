import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

const FIRESTORE_PROJECT_ID = "gdp-event-jjrwub";
const COLECCION_CARTAS = "cartas";
const LIMITE_CARTAS_RECIENTES = 20;

export interface CartaFirestoreInput {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __firestoreSanta?: Firestore;
};

/**
 * Devuelve una instancia única de Firestore configurada con Application Default Credentials (ADC).
 */
function obtenerFirestore(): Firestore {
  if (!globalForFirestore.__firestoreSanta) {
    globalForFirestore.__firestoreSanta = new Firestore({
      projectId: FIRESTORE_PROJECT_ID,
    });
  }
  return globalForFirestore.__firestoreSanta;
}

function normalizarFecha(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === "string") {
    return valor;
  }
  return new Date().toISOString();
}

/**
 * Guarda una carta y su respuesta en la colección `cartas` de Firestore
 * usando timestamp del servidor para `createdAt`.
 */
export async function guardarCartaEnFirestore(
  input: CartaFirestoreInput
): Promise<CartaReciente> {
  const db = obtenerFirestore();
  const docRef = await db.collection(COLECCION_CARTAS).add({
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    respuesta: input.respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });

  return {
    id: docRef.id,
    nombre: input.nombre,
    ciudad: input.ciudad,
    respuesta: input.respuesta,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Obtiene las 20 cartas más recientes ordenadas por `createdAt` descendente,
 * devolviendo únicamente id, nombre, ciudad, respuesta y createdAt.
 */
export async function obtenerCartasRecientesFirestore(
  limite = LIMITE_CARTAS_RECIENTES
): Promise<CartaReciente[]> {
  const db = obtenerFirestore();
  const snapshot = await db
    .collection(COLECCION_CARTAS)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: normalizarFecha(data.createdAt),
    };
  });
}
