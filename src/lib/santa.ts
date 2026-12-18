export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaGuardada extends CartaInput {
  id: string;
  respuesta: string;
  fecha: string;
}

export const MAX_CARTA_LENGTH = 500;
const MAX_CARTAS_EN_MEMORIA = 50;

type PlantillaSanta = (input: CartaInput) => string;

const PLANTILLAS: PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Querido/a ${nombre}:

Muchas gracias por escribirme esta carta tan especial desde ${ciudad}. Esta mañana, mientras nevaba suavemente sobre el Polo Norte, los elfos me la entregaron en el taller y la leí junto a la chimenea con una taza de chocolate caliente.

Rodolfo ya está practicando sus vuelos nocturnos y el trineo brilla más que nunca para nuestro viaje hacia ${ciudad}. Sigue compartiendo tu alegría y tu buen corazón con quienes te rodean.

Con todo mi cariño navideño,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Feliz Navidad, ${nombre}!

Agradezco de todo corazón la hermosa carta que me enviaste desde ${ciudad}. Los elfos del taller de correo celebraron cuando llegó tu sobre, y hasta dejaron un momento sus pinceles y martillos para escuchar tus palabras.

Ya anoté ${ciudad} en el mapa mágico del trineo. En Nochebuena, Rodolfo iluminará el camino entre las nubes para que la magia de la Navidad llegue directo a tu hogar.

Un abrazo enorme desde el Polo Norte,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}:

¡Qué alegría recibir tu carta desde ${ciudad}! Gracias por tomarte el tiempo de escribirme y contarme tus deseos. Aquí en el taller, los elfos trabajan con música de villancicos mientras preparan los últimos detalles de los regalos.

El trineo está casi listo y Rodolfo tiene la nariz más brillante que nunca para guiar la ruta hasta ${ciudad}. Nunca dejes de creer en la magia, la bondad y las pequeñas sorpresas de cada día.

Con mucho afecto,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Hola, ${nombre}:

Gracias por enviarme tu carta desde ${ciudad}. Cada palabra llegó volando hasta mi escritorio en el Polo Norte, donde los elfos clasifican con mucho esmero los deseos de todo el mundo.

He guardado un lugar muy especial en el trineo para pasar por ${ciudad} esta Navidad. Rodolfo y el resto de los renos ya están llenos de energía para la gran noche. ¡Te deseo unas fiestas llenas de paz y sonrisas!

Tu amigo del Polo Norte,
Santa Claus`,
];

/**
 * Genera una respuesta cálida y festiva de Santa Claus.
 *
 * Esta función está diseñada como punto único de extensión para reemplazar
 * las plantillas estáticas por una llamada asíncrona a un modelo de IA en el futuro.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const indice = Math.floor(Math.random() * PLANTILLAS.length);
  const plantilla = PLANTILLAS[indice];
  return plantilla({
    nombre: nombre.trim(),
    ciudad: ciudad.trim(),
    carta: carta.trim(),
  });
}

const globalForSanta = globalThis as typeof globalThis & {
  __cartasSanta?: CartaGuardada[];
};

function obtenerAlmacen(): CartaGuardada[] {
  if (!globalForSanta.__cartasSanta) {
    globalForSanta.__cartasSanta = [];
  }
  return globalForSanta.__cartasSanta;
}

/**
 * Guarda una carta y su respuesta en la lista en memoria del servidor.
 */
export function guardarCarta(
  input: CartaInput,
  respuesta: string
): CartaGuardada {
  const almacen = obtenerAlmacen();
  const nuevaCarta: CartaGuardada = {
    id: crypto.randomUUID(),
    nombre: input.nombre.trim(),
    ciudad: input.ciudad.trim(),
    carta: input.carta.trim(),
    respuesta,
    fecha: new Date().toISOString(),
  };

  almacen.unshift(nuevaCarta);
  if (almacen.length > MAX_CARTAS_EN_MEMORIA) {
    almacen.length = MAX_CARTAS_EN_MEMORIA;
  }

  return nuevaCarta;
}

/**
 * Devuelve las cartas recientes almacenadas en memoria.
 */
export function obtenerCartasRecientes(): CartaGuardada[] {
  return [...obtenerAlmacen()];
}
