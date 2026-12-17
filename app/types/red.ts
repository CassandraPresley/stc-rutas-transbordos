export type LineaId =
  | 'Linea 1'
  | 'Linea 2'
  | 'Linea 3'
  | 'Linea 4'
  | 'Linea 5'
  | 'Linea 6'
  | 'Linea 7'
  | 'Linea 8'
  | 'Linea 9'
  | 'Linea A'
  | 'Linea B'
  | 'Linea 12'

export type TipoAlerta = 'alta_afluencia' | 'mantenimiento' | 'cierre_tramo'

export interface AlertaOperativa {
  id: string
  linea: LineaId
  estacion?: string
  tramoHasta?: string
  tipo: TipoAlerta
  titulo: string
  minutosExtra: number
  bloqueaPaso: boolean
}

export interface PasoRuta {
  estacion: string
  linea: LineaId
  esTransbordo: boolean
  lineaAnterior?: LineaId
  minutosAcumulados: number
  alerta?: AlertaOperativa
}

export interface ResultadoRuta {
  origen: string
  destino: string
  encontrada: boolean
  minutosTotales: number
  totalEstaciones: number
  totalTransbordos: number
  pasos: PasoRuta[]
  alertasAplicadas: AlertaOperativa[]
}
