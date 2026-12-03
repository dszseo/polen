import type { Nivel } from './polen'

// Medidas generales de evitación del polen (recomendaciones habituales de la SEAIC y de
// las redes de vigilancia de polen). No sustituyen lo que diga el médico.
export const MEDIDAS: Record<Exclude<Nivel, 'nulo'>, string[]> = {
  bajo: [
    'Puedes hacer vida normal.',
    'Si notas algo, mira tu pauta del médico más abajo.',
  ],
  moderado: [
    'Gafas de sol al salir: protegen los ojos del polen.',
    'Ventila la casa poco rato y fuera de las horas de más polen; luego, ventanas cerradas.',
    'En el coche, ventanillas subidas.',
    'Al volver de la calle, lávate la cara y las manos.',
  ],
  alto: [
    'Gafas de sol siempre que salgas.',
    'Evita el campo, los parques y el césped, sobre todo con sol y viento. No te tumbes en la hierba.',
    'Ventanas cerradas en casa; ventila solo un momento.',
    'Al volver: ducha, lávate el pelo y cámbiate de ropa.',
    'No tiendas la ropa fuera: sécala dentro de casa.',
    'En el coche, ventanillas subidas.',
    'Si sales a hacer deporte, mejor después de llover o en sitios cerrados.',
  ],
}

export const CONSEJO_LLUVIA = 'La lluvia limpia el aire de polen; los días secos y con viento suele haber más.'
