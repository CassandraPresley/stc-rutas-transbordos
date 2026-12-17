import type { AlertaOperativa, LineaId } from '../types/red'

export const COLORES_LINEA: Record<LineaId, string> = {
  'Linea 1': '#F04E98',
  'Linea 2': '#005EB8',
  'Linea 3': '#AF9800',
  'Linea 4': '#6EC4B8',
  'Linea 5': '#FFD100',
  'Linea 6': '#ED1C24',
  'Linea 7': '#F37021',
  'Linea 8': '#009A44',
  'Linea 9': '#522D1D',
  'Linea A': '#981D97',
  'Linea B': '#6E7F80',
  'Linea 12': '#B3995D',
}

export const RED_12_LINEAS: Record<LineaId, string[]> = {
  'Linea 1': [
    'Observatorio', 'Tacubaya', 'Juanacatlan', 'Chapultepec', 'Sevilla',
    'Insurgentes', 'Cuauhtemoc', 'Balderas', 'Salto del Agua', 'Isabel la Catolica',
    'Pino Suarez', 'Merced', 'Candelaria', 'San Lazaro', 'Moctezuma',
    'Balbuena', 'Boulevard Puerto Aereo', 'Gomez Farias', 'Zaragoza', 'Pantitlan',
  ],
  'Linea 2': [
    'Cuatro Caminos', 'Panteones', 'Tacuba', 'Cuitlahuac', 'Popotla',
    'Colegio Militar', 'Normal', 'San Cosme', 'Revolucion', 'Hidalgo',
    'Bellas Artes', 'Allende', 'Zocalo / Tenochtitlan', 'Pino Suarez', 'San Antonio Abad',
    'Chabacano', 'Viaducto', 'Xola', 'Villa de Cortes', 'Nativitas',
    'Portales', 'Ermita', 'General Anaya', 'Tasquena',
  ],
  'Linea 3': [
    'Indios Verdes', 'Deportivo 18 de Marzo', 'Potrero', 'La Raza', 'Tlatelolco',
    'Guerrero', 'Hidalgo', 'Juarez', 'Balderas', 'Ninos Heroes',
    'Hospital General', 'Centro Medico', 'Etiopia / Plaza de la Transparencia', 'Eugenia', 'Division del Norte',
    'Zapata', 'Coyoacan', 'Viveros / Derechos Humanos', 'Miguel Angel de Quevedo', 'Copilco',
    'Universidad',
  ],
  'Linea 4': [
    'Martin Carrera', 'Talisman', 'Bondojito', 'Consulado', 'Canal del Norte',
    'Morelos', 'Candelaria', 'Fray Servando', 'Jamaica', 'Santa Anita',
  ],
  'Linea 5': [
    'Politecnico', 'Instituto del Petroleo', 'Autobuses del Norte', 'La Raza', 'Misterios',
    'Valle Gomez', 'Consulado', 'Eduardo Molina', 'Aragon', 'Oceania',
    'Terminal Aerea', 'Hangares', 'Pantitlan',
  ],
  'Linea 6': [
    'El Rosario', 'Tezozomoc', 'Azcapotzalco', 'Ferreria / Arena Ciudad de Mexico', 'Norte 45',
    'Vallejo', 'Instituto del Petroleo', 'Lindavista', 'Deportivo 18 de Marzo', 'La Villa / Basilica',
    'Martin Carrera',
  ],
  'Linea 7': [
    'El Rosario', 'Aquiles Serdan', 'Camarones', 'Refineria', 'Tacuba',
    'San Joaquin', 'Polanco', 'Auditorio', 'Constituyentes', 'Tacubaya',
    'San Pedro de los Pinos', 'San Antonio', 'Mixcoac', 'Barranca del Muerto',
  ],
  'Linea 8': [
    'Garibaldi / Lagunilla', 'Bellas Artes', 'San Juan de Letran', 'Salto del Agua', 'Doctores',
    'Obrera', 'Chabacano', 'La Viga', 'Santa Anita', 'Coyuya',
    'Iztacalco', 'Apatlaco', 'Aculco', 'Escuadron 201', 'Atlalilco',
    'Iztapalapa', 'Cerro de la Estrella', 'UAM-I', 'Constitucion de 1917',
  ],
  'Linea 9': [
    'Tacubaya', 'Patriotismo', 'Chilpancingo', 'Centro Medico', 'Lazaro Cardenas',
    'Chabacano', 'Jamaica', 'Mixiuhca', 'Velodromo', 'Ciudad Deportiva',
    'Puebla', 'Pantitlan',
  ],
  'Linea A': [
    'Pantitlan', 'Agricola Oriental', 'Canal de San Juan', 'Tepalcates', 'Guelatao',
    'Penon Viejo', 'Acatitla', 'Santa Marta', 'Los Reyes', 'La Paz',
  ],
  'Linea B': [
    'Ciudad Azteca', 'Plaza Aragon', 'Olimpica', 'Ecatepec', 'Muzquiz',
    'Rio de los Remedios', 'Impulsora', 'Nezahualcoyotl', 'Villa de Aragon', 'Bosque de Aragon',
    'Deportivo Oceania', 'Oceania', 'Romero Rubio', 'Ricardo Flores Magon', 'San Lazaro',
    'Morelos', 'Tepito', 'Lagunilla', 'Garibaldi / Lagunilla', 'Guerrero',
    'Buenavista',
  ],
  'Linea 12': [
    'Mixcoac', 'Insurgentes Sur', 'Hospital 20 de Noviembre', 'Zapata', 'Parque de los Venados',
    'Eje Central', 'Ermita', 'Mexicaltzingo', 'Atlalilco', 'Culhuacan',
    'San Andres Tomatlan', 'Lomas Estrella', 'Calle 11', 'Periferico Oriente', 'Tezonco',
    'Olivos', 'Nopalera', 'Zapotitlan', 'Tlaltenco', 'Tlahuac',
  ],
}

export const MINUTOS_ENTRE_ESTACIONES = 2.2
export const MINUTOS_TRANSBORDO = 4.5

export const ALERTAS_INICIALES: AlertaOperativa[] = [
  {
    id: 'alt-1',
    linea: 'Linea B',
    estacion: 'San Lazaro',
    tipo: 'alta_afluencia',
    titulo: 'Dosificacion de usuarios y mayor intervalo de trenes',
    minutosExtra: 3,
    bloqueaPaso: false,
  },
  {
    id: 'alt-2',
    linea: 'Linea 2',
    estacion: 'Hidalgo',
    tipo: 'mantenimiento',
    titulo: 'Revision en escaleras y pasillo de correspondencia',
    minutosExtra: 2,
    bloqueaPaso: false,
  },
  {
    id: 'alt-3',
    linea: 'Linea 12',
    estacion: 'Atlalilco',
    tramoHasta: 'Periferico Oriente',
    tipo: 'cierre_tramo',
    titulo: 'Servicio provisional / atencion en tramo de via',
    minutosExtra: 15,
    bloqueaPaso: true,
  },
]

export function obtenerEstacionesUnicas(): string[] {
  const set = new Set<string>()
  for (const estaciones of Object.values(RED_12_LINEAS)) {
    for (const est of estaciones) {
      set.add(est)
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
}

export function obtenerCorrespondencias(estacion: string, lineaActual: LineaId): LineaId[] {
  return (Object.keys(RED_12_LINEAS) as LineaId[]).filter(
    ln => ln !== lineaActual && RED_12_LINEAS[ln].includes(estacion)
  )
}
