import {
  MINUTOS_ENTRE_ESTACIONES,
  MINUTOS_TRANSBORDO,
  RED_12_LINEAS,
} from '../data/red12Lineas'
import type {
  AlertaOperativa,
  LineaId,
  PasoRuta,
  ResultadoRuta,
} from '../types/red'

export type PerfilRuta =
  | 'optima'
  | 'menos_transbordos'
  | 'alternativa'
  | 'alternativa_2'
  | 'alternativa_3'

export type NivelAfluencia = 'valle' | 'moderada' | 'pico'
export type TipoDiaOperacion = 'habil' | 'sabado' | 'domingo_festivo'

export interface InfoHorarioDia {
  tipoDia: TipoDiaOperacion
  etiquetaDia: string
  horaInicioMin: number
  horaFinMin: number
  horaInicioTexto: string
  horaFinTexto: string
  fueraDeServicio: boolean
  franjaEtiqueta: string
  factorHorario: number
  explicacionDia: string
  explicacionFranja: string
}

export interface PasoProgramado extends PasoRuta {
  horaEstimadaTexto: string
}

export interface OpcionesCalculoRuta {
  alertasActivas?: AlertaOperativa[]
  perfil?: PerfilRuta
  nivelAfluencia?: NivelAfluencia
  lineasEvitar?: LineaId[]
  estacionesEvitar?: string[]
  fechaSalida?: string
  horaSalida?: string
}

export interface RutaCandidata extends Omit<ResultadoRuta, 'pasos'> {
  id: string
  perfil: PerfilRuta
  etiqueta: string
  descripcion: string
  minutosBase: number
  minutosTransbordos: number
  minutosAlertas: number
  horaSalidaTexto: string
  horaLlegadaTexto: string
  cambiaDeDia: boolean
  horarioInfo: InfoHorarioDia
  pasos: PasoProgramado[]
}

interface NodoEstado {
  estacion: string
  linea: LineaId
  clave: string
}

interface Arista {
  hacia: NodoEstado
  costoMinutos: number
  costoBase: number
  costoTransbordo: number
  costoAlerta: number
  esTransbordo: boolean
  alerta?: AlertaOperativa
}

const FACTOR_AFLUENCIA: Record<NivelAfluencia, number> = {
  valle: 0.92,
  moderada: 1.0,
  pico: 1.24,
}

const FESTIVOS_FIJOS = new Set([
  '01-01',
  '02-05',
  '03-21',
  '05-01',
  '09-16',
  '11-20',
  '12-25',
])

function parsearMinutosDesdeMedianoche(horaTexto?: string): number {
  if (!horaTexto) return 9 * 60
  const partes = horaTexto.split(':')
  const hh = Number(partes[0] ?? 9)
  const mm = Number(partes[1] ?? 0)
  if (Number.isNaN(hh) || Number.isNaN(mm)) return 9 * 60
  return Math.max(0, Math.min(23 * 60 + 59, hh * 60 + mm))
}

export function formatearHoraDesdeMinutos(minTotales: number): {
  texto: string
  cambiaDeDia: boolean
} {
  const redondeado = Math.max(0, Math.round(minTotales))
  const cambiaDeDia = redondeado >= 24 * 60
  const mod = redondeado % (24 * 60)
  const hh = Math.floor(mod / 60)
  const mm = mod % 60
  return {
    texto: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    cambiaDeDia,
  }
}

export function evaluarHorarioOperacion(
  fechaTexto?: string,
  horaTexto?: string
): InfoHorarioDia {
  let fechaObj = new Date()
  if (fechaTexto) {
    const [y, m, d] = fechaTexto.split('-').map(Number)
    if (y && m && d) {
      fechaObj = new Date(y, m - 1, d)
    }
  }

  const diaSemana = fechaObj.getDay()
  const mm = String(fechaObj.getMonth() + 1).padStart(2, '0')
  const dd = String(fechaObj.getDate()).padStart(2, '0')
  const esFestivo = FESTIVOS_FIJOS.has(`${mm}-${dd}`)

  let tipoDia: TipoDiaOperacion = 'habil'
  let etiquetaDia = 'Dia Normal (Lun-Vie)'
  let horaInicioMin = 5 * 60
  let horaInicioTexto = '05:00'
  let explicacionDia =
    'En dia normal laboral (Lun-Vie) el servicio inicia a las 05:00 y registra picos de afluencia en manana y tarde con mayor saturacion.'

  if (esFestivo || diaSemana === 0) {
    tipoDia = 'domingo_festivo'
    etiquetaDia = esFestivo ? 'Dia Feriado' : 'Domingo'
    horaInicioMin = 7 * 60
    horaInicioTexto = '07:00'
    explicacionDia = esFestivo
      ? 'En dia feriado el servicio inicia a las 07:00 con dinamica festiva e intervalos distintos a un dia laboral.'
      : 'En domingo el servicio inicia a las 07:00 con cadencia de fin de semana y sin pico laboral matutino.'
  } else if (diaSemana === 6) {
    tipoDia = 'sabado'
    etiquetaDia = 'Sabado'
    horaInicioMin = 6 * 60
    horaInicioTexto = '06:00'
    explicacionDia =
      'En sabado el servicio inicia a las 06:00 con afluencia moderada a media-alta en corredores comerciales.'
  }

  const horaFinMin = 24 * 60
  const horaFinTexto = '24:00'
  const minSalida = parsearMinutosDesdeMedianoche(horaTexto)
  const fueraDeServicio = minSalida < horaInicioMin || minSalida >= horaFinMin

  let franjaEtiqueta = 'Intervalo Regular'
  let factorHorario = 1.0
  let explicacionFranja = 'Aplica ritmo operativo base del dia seleccionado.'

  if (tipoDia === 'habil') {
    if (minSalida >= 7 * 60 && minSalida <= 9 * 60 + 30) {
      franjaEtiqueta = 'Hora Pico Matutina'
      factorHorario = 1.18
      explicacionFranja =
        'Hora pico matutina en dia normal: mayor demanda y ascenso de trenes (+18% en tiempo de desplazamiento).'
    } else if (minSalida >= 17 * 60 + 30 && minSalida <= 20 * 60 + 30) {
      franjaEtiqueta = 'Hora Pico Vespertina'
      factorHorario = 1.2
      explicacionFranja =
        'Hora pico vespertina en dia normal: alta concentracion de retorno (+20% en tiempo estimado).'
    } else if (minSalida >= 22 * 60 + 30) {
      franjaEtiqueta = 'Cierre Nocturno'
      factorHorario = 1.12
      explicacionFranja =
        'Tramo nocturno: intervalos ajustados hacia el cierre de operacion (+12%).'
    } else {
      franjaEtiqueta = 'Horario Valle / Intermedio'
      factorHorario = 0.96
      explicacionFranja =
        'Horario valle en dia normal: menor saturacion en andenes y transbordos mas fluidos (-4%).'
    }
  } else if (tipoDia === 'sabado') {
    if (minSalida >= 13 * 60 && minSalida <= 19 * 60) {
      franjaEtiqueta = 'Afluencia Sabatina Media-Alta'
      factorHorario = 1.08
      explicacionFranja =
        'Franja sabatina de mayor movimiento (+8% de ajuste respecto a base).'
    } else {
      franjaEtiqueta = 'Intervalo Sabatino'
      factorHorario = 0.98
      explicacionFranja =
        'Intervalo regular de sabado (-2% respecto a base).'
    }
  } else {
    franjaEtiqueta = esFestivo ? 'Operacion de Dia Feriado' : 'Operacion Dominical'
    factorHorario = 1.02
    explicacionFranja =
      'Ritmo de dia festivo/domingo: sin pico laboral matutino, con cadencia constante (+2% sobre base).'
  }

  return {
    tipoDia,
    etiquetaDia,
    horaInicioMin,
    horaFinMin,
    horaInicioTexto,
    horaFinTexto,
    fueraDeServicio,
    franjaEtiqueta,
    factorHorario,
    explicacionDia,
    explicacionFranja,
  }
}

function claveNodo(estacion: string, linea: LineaId): string {
  return `${linea}::${estacion}`
}

function buscarAlertaAplicable(
  linea: LineaId,
  estacion: string,
  siguienteEstacion: string | null,
  alertas: AlertaOperativa[]
): AlertaOperativa | undefined {
  for (const alerta of alertas) {
    if (alerta.linea !== linea) continue

    if (alerta.tipo === 'cierre_tramo' && alerta.estacion) {
      const ests = RED_12_LINEAS[linea]
      const idxA = ests.indexOf(alerta.estacion)
      const idxB = alerta.tramoHasta ? ests.indexOf(alerta.tramoHasta) : idxA
      if (idxA !== -1 && idxB !== -1) {
        const [minIdx, maxIdx] = idxA < idxB ? [idxA, idxB] : [idxB, idxA]
        const tramoBloqueado = new Set(ests.slice(minIdx, maxIdx + 1))
        if (
          tramoBloqueado.has(estacion) ||
          (siguienteEstacion && tramoBloqueado.has(siguienteEstacion))
        ) {
          return alerta
        }
      }
    } else if (alerta.estacion === estacion) {
      return alerta
    }
  }
  return undefined
}

function construirGrafo(
  alertasActivas: AlertaOperativa[],
  perfil: PerfilRuta,
  nivelAfluencia: NivelAfluencia,
  lineasEvitar: LineaId[],
  estacionesEvitar: string[],
  factorHorario: number,
  bloquearLineasEvitar = false,
  bloquearEstacionesEvitar = false
): Map<string, Arista[]> {
  const grafo = new Map<string, Arista[]>()
  const nodosPorEstacion = new Map<string, NodoEstado[]>()
  const factor = FACTOR_AFLUENCIA[nivelAfluencia] * factorHorario
  const evitarLineasSet = new Set<LineaId>(lineasEvitar)
  const evitarEstacionesSet = new Set<string>(estacionesEvitar)

  const extraTransbordo =
    perfil === 'menos_transbordos'
      ? 7.5
      : perfil === 'alternativa'
        ? 1.5
        : perfil === 'alternativa_2'
          ? 0.5
          : -1.2

  const asegurarLista = (clave: string) => {
    if (!grafo.has(clave)) grafo.set(clave, [])
    return grafo.get(clave)!
  }

  for (const [lineaRaw, estaciones] of Object.entries(RED_12_LINEAS)) {
    const linea = lineaRaw as LineaId
    if (bloquearLineasEvitar && evitarLineasSet.has(linea)) continue
    const penalizacionLinea = evitarLineasSet.has(linea) ? 18 : 0

    for (let i = 0; i < estaciones.length; i++) {
      const estActual = estaciones[i]
      if (bloquearEstacionesEvitar && evitarEstacionesSet.has(estActual)) continue

      const nodoActual: NodoEstado = {
        estacion: estActual,
        linea,
        clave: claveNodo(estActual, linea),
      }
      asegurarLista(nodoActual.clave)

      if (!nodosPorEstacion.has(estActual)) {
        nodosPorEstacion.set(estActual, [])
      }
      nodosPorEstacion.get(estActual)!.push(nodoActual)

      const vecinos = [estaciones[i - 1], estaciones[i + 1]].filter(Boolean)
      for (const estVecina of vecinos) {
        if (bloquearEstacionesEvitar && evitarEstacionesSet.has(estVecina)) continue

        const alertaTramo = buscarAlertaAplicable(
          linea,
          estActual,
          estVecina,
          alertasActivas
        )
        if (alertaTramo?.bloqueaPaso) continue

        const penalizacionEst =
          evitarEstacionesSet.has(estActual) || evitarEstacionesSet.has(estVecina)
            ? 15
            : 0

        const base = MINUTOS_ENTRE_ESTACIONES * factor
        const alertCost =
          (alertaTramo?.minutosExtra ?? 0) + penalizacionLinea + penalizacionEst
        const nodoVecino: NodoEstado = {
          estacion: estVecina,
          linea,
          clave: claveNodo(estVecina, linea),
        }

        asegurarLista(nodoActual.clave).push({
          hacia: nodoVecino,
          costoMinutos: Math.max(0.5, base + alertCost),
          costoBase: base,
          costoTransbordo: 0,
          costoAlerta: alertCost,
          esTransbordo: false,
          alerta: alertaTramo,
        })
      }
    }
  }

  for (const [estacion, nodos] of nodosPorEstacion.entries()) {
    if (bloquearEstacionesEvitar && evitarEstacionesSet.has(estacion)) continue
    if (nodos.length < 2) continue
    for (const origenNodo of nodos) {
      for (const destinoNodo of nodos) {
        if (origenNodo.linea === destinoNodo.linea) continue
        const alertaEst = buscarAlertaAplicable(
          destinoNodo.linea,
          estacion,
          null,
          alertasActivas
        )
        if (alertaEst?.bloqueaPaso) continue

        const penalizacionEst = evitarEstacionesSet.has(estacion) ? 18 : 0
        const transbCost = Math.max(
          1.0,
          MINUTOS_TRANSBORDO * factor + extraTransbordo + penalizacionEst
        )
        const alertCost = alertaEst?.minutosExtra ?? 0

        asegurarLista(origenNodo.clave).push({
          hacia: destinoNodo,
          costoMinutos: transbCost + alertCost,
          costoBase: 0,
          costoTransbordo: transbCost,
          costoAlerta: alertCost,
          esTransbordo: true,
          alerta: alertaEst,
        })
      }
    }
  }

  return grafo
}

function ejecutarDijkstra(
  origen: string,
  destino: string,
  alertasActivas: AlertaOperativa[],
  opciones: Omit<OpcionesCalculoRuta, 'alertasActivas'>,
  etiqueta: string,
  descripcion: string,
  bloquearLineasEvitar = false,
  bloquearEstacionesEvitar = false
): RutaCandidata {
  const perfil = opciones.perfil ?? 'optima'
  const nivelAfluencia = opciones.nivelAfluencia ?? 'moderada'
  const lineasEvitar = opciones.lineasEvitar ?? []
  const estacionesEvitar = opciones.estacionesEvitar ?? []
  const horarioInfo = evaluarHorarioOperacion(opciones.fechaSalida, opciones.horaSalida)
  const minSalida = parsearMinutosDesdeMedianoche(opciones.horaSalida)
  const salidaFmt = formatearHoraDesdeMinutos(minSalida)

  if (!origen || !destino || origen === destino) {
    const lineaInicial =
      (Object.keys(RED_12_LINEAS) as LineaId[]).find(ln =>
        RED_12_LINEAS[ln].includes(origen)
      ) ?? 'Linea 1'

    return {
      id: perfil,
      perfil,
      etiqueta,
      descripcion,
      origen,
      destino,
      encontrada: Boolean(origen && destino),
      minutosTotales: 0,
      minutosBase: 0,
      minutosTransbordos: 0,
      minutosAlertas: 0,
      horaSalidaTexto: salidaFmt.texto,
      horaLlegadaTexto: salidaFmt.texto,
      cambiaDeDia: false,
      horarioInfo,
      totalEstaciones: origen ? 1 : 0,
      totalTransbordos: 0,
      pasos: origen
        ? [
            {
              estacion: origen,
              linea: lineaInicial,
              esTransbordo: false,
              minutosAcumulados: 0,
              horaEstimadaTexto: salidaFmt.texto,
            },
          ]
        : [],
      alertasAplicadas: [],
    }
  }

  const grafo = construirGrafo(
    alertasActivas,
    perfil,
    nivelAfluencia,
    lineasEvitar,
    estacionesEvitar,
    horarioInfo.factorHorario,
    bloquearLineasEvitar,
    bloquearEstacionesEvitar
  )

  const distancias = new Map<string, number>()
  const previo = new Map<string, { anterior: string; arista: Arista }>()
  const nodosMeta = new Map<string, NodoEstado>()
  const visitados = new Set<string>()
  const cola: Array<{ clave: string; costo: number }> = []

  for (const [lineaRaw, estaciones] of Object.entries(RED_12_LINEAS)) {
    const linea = lineaRaw as LineaId
    if (estaciones.includes(origen)) {
      const clave = claveNodo(origen, linea)
      if (grafo.has(clave)) {
        const nodo = { estacion: origen, linea, clave }
        nodosMeta.set(clave, nodo)
        distancias.set(clave, 0)
        cola.push({ clave, costo: 0 })
      }
    }
    for (const est of estaciones) {
      const k = claveNodo(est, linea)
      if (!nodosMeta.has(k)) {
        nodosMeta.set(k, { estacion: est, linea, clave: k })
      }
    }
  }

  while (cola.length > 0) {
    cola.sort((a, b) => a.costo - b.costo)
    const actual = cola.shift()!
    if (visitados.has(actual.clave)) continue
    visitados.add(actual.clave)

    const nodoActual = nodosMeta.get(actual.clave)!
    if (nodoActual.estacion === destino) {
      const cadena: Array<{ nodo: NodoEstado; arista?: Arista }> = []
      let cursor: string | undefined = actual.clave
      while (cursor) {
        const infoPrev = previo.get(cursor)
        cadena.unshift({
          nodo: nodosMeta.get(cursor)!,
          arista: infoPrev?.arista,
        })
        cursor = infoPrev?.anterior
      }

      const pasos: PasoProgramado[] = []
      const alertasMap = new Map<string, AlertaOperativa>()
      let acumMin = 0
      let sumBase = 0
      let sumTransb = 0
      let sumAlert = 0
      let transbordos = 0

      for (let i = 0; i < cadena.length; i++) {
        const item = cadena[i]
        const pasoAnterior = i > 0 ? pasos[i - 1] : undefined
        const esTransbordo = Boolean(item.arista?.esTransbordo)
        if (esTransbordo) transbordos++

        if (item.arista) {
          acumMin += item.arista.costoMinutos
          sumBase += item.arista.costoBase
          sumTransb += item.arista.costoTransbordo
          sumAlert += item.arista.costoAlerta
        }
        if (item.arista?.alerta) {
          alertasMap.set(item.arista.alerta.id, item.arista.alerta)
        }

        const horaPaso = formatearHoraDesdeMinutos(minSalida + acumMin).texto

        if (
          esTransbordo &&
          pasos.length > 0 &&
          pasos[pasos.length - 1].estacion === item.nodo.estacion
        ) {
          pasos[pasos.length - 1] = {
            ...pasos[pasos.length - 1],
            linea: item.nodo.linea,
            lineaAnterior: pasoAnterior?.linea,
            esTransbordo: true,
            minutosAcumulados: Number(acumMin.toFixed(1)),
            horaEstimadaTexto: horaPaso,
            alerta: item.arista?.alerta ?? pasos[pasos.length - 1].alerta,
          }
        } else {
          pasos.push({
            estacion: item.nodo.estacion,
            linea: item.nodo.linea,
            esTransbordo,
            lineaAnterior: esTransbordo ? pasoAnterior?.linea : undefined,
            minutosAcumulados: Number(acumMin.toFixed(1)),
            horaEstimadaTexto: horaPaso,
            alerta: item.arista?.alerta,
          })
        }
      }

      const minutosTotales = Math.round(acumMin)
      const llegadaFmt = formatearHoraDesdeMinutos(minSalida + minutosTotales)

      return {
        id: perfil,
        perfil,
        etiqueta,
        descripcion,
        origen,
        destino,
        encontrada: true,
        minutosTotales,
        minutosBase: Number(sumBase.toFixed(1)),
        minutosTransbordos: Number(sumTransb.toFixed(1)),
        minutosAlertas: Number(sumAlert.toFixed(1)),
        horaSalidaTexto: salidaFmt.texto,
        horaLlegadaTexto: llegadaFmt.texto,
        cambiaDeDia: llegadaFmt.cambiaDeDia,
        horarioInfo,
        totalEstaciones: pasos.length,
        totalTransbordos: transbordos,
        pasos,
        alertasAplicadas: Array.from(alertasMap.values()),
      }
    }

    const aristas = grafo.get(actual.clave) ?? []
    for (const arista of aristas) {
      if (visitados.has(arista.hacia.clave)) continue
      const nuevaDist = actual.costo + arista.costoMinutos
      const prevDist = distancias.get(arista.hacia.clave) ?? Number.POSITIVE_INFINITY
      if (nuevaDist < prevDist) {
        distancias.set(arista.hacia.clave, nuevaDist)
        previo.set(arista.hacia.clave, { anterior: actual.clave, arista })
        cola.push({ clave: arista.hacia.clave, costo: nuevaDist })
      }
    }
  }

  return {
    id: perfil,
    perfil,
    etiqueta,
    descripcion,
    origen,
    destino,
    encontrada: false,
    minutosTotales: 0,
    minutosBase: 0,
    minutosTransbordos: 0,
    minutosAlertas: 0,
    horaSalidaTexto: salidaFmt.texto,
    horaLlegadaTexto: '—',
    cambiaDeDia: false,
    horarioInfo,
    totalEstaciones: 0,
    totalTransbordos: 0,
    pasos: [],
    alertasAplicadas: [],
  }
}

export function calcularMejorRuta(
  origen: string,
  destino: string,
  alertasActivas: AlertaOperativa[] = [],
  opciones: Omit<OpcionesCalculoRuta, 'alertasActivas'> = {}
): RutaCandidata {
  const lista = calcularAlternativasRuta(origen, destino, {
    ...opciones,
    alertasActivas,
  })
  return lista[0]
}

export function calcularAlternativasRuta(
  origen: string,
  destino: string,
  opciones: OpcionesCalculoRuta = {}
): RutaCandidata[] {
  const alertas = opciones.alertasActivas ?? []
  const nivelAfluencia = opciones.nivelAfluencia ?? 'moderada'
  const lineasEvitarBase = opciones.lineasEvitar ?? []
  const estacionesEvitarBase = opciones.estacionesEvitar ?? []
  const fechaSalida = opciones.fechaSalida
  const horaSalida = opciones.horaSalida
  const horarioInfo = evaluarHorarioOperacion(fechaSalida, horaSalida)
  const minSalida = parsearMinutosDesdeMedianoche(horaSalida)
  const salidaFmt = formatearHoraDesdeMinutos(minSalida)

  const optima = ejecutarDijkstra(
    origen,
    destino,
    alertas,
    {
      perfil: 'optima',
      nivelAfluencia,
      lineasEvitar: lineasEvitarBase,
      estacionesEvitar: estacionesEvitarBase,
      fechaSalida,
      horaSalida,
    },
    'Mas Rapida',
    'Menor tiempo estimado considerando tramos, transbordos y horario.'
  )

  if (!optima.encontrada) {
    return [
      {
        ...optima,
        id: 'sin-ruta',
        etiqueta: 'Sin Ruta Disponible',
        descripcion: 'No hay paso libre con las restricciones actuales.',
      },
    ]
  }

  const menosTransb = ejecutarDijkstra(
    origen,
    destino,
    alertas,
    {
      perfil: 'menos_transbordos',
      nivelAfluencia,
      lineasEvitar: lineasEvitarBase,
      estacionesEvitar: estacionesEvitarBase,
      fechaSalida,
      horaSalida,
    },
    'Menos Transbordos',
    'Prioriza trayectos continuos reduciendo cambios de linea.'
  )

  const lineasOptima = Array.from(new Set(optima.pasos.map(p => p.linea)))
  const estacionesTransb = optima.pasos
    .filter(p => p.esTransbordo)
    .map(p => p.estacion)
  const estacionesConAlerta = alertas
    .map(a => a.estacion)
    .filter((e): e is string => Boolean(e))
  const lineasConAlerta = Array.from(
    new Set([...alertas.map(a => a.linea), ...lineasEvitarBase])
  )

  const estrategias: Array<{
    perfil: PerfilRuta
    lineasEvitar: LineaId[]
    estacionesEvitar: string[]
    bloquearLineas: boolean
    bloquearEstaciones: boolean
    etiqueta: string
    descripcion: string
  }> = []

  lineasOptima.forEach((ln, idx) => {
    estrategias.push({
      perfil: idx === 0 ? 'alternativa' : idx === 1 ? 'alternativa_2' : 'alternativa_3',
      lineasEvitar: Array.from(new Set([...lineasEvitarBase, ln])),
      estacionesEvitar: estacionesEvitarBase,
      bloquearLineas: false,
      bloquearEstaciones: false,
      etiqueta: `Alterna sin ${ln}`,
      descripcion: `Busca un enlace distinto evitando ${ln}.`,
    })
  })

  estacionesTransb.slice(0, 3).forEach((est) => {
    estrategias.push({
      perfil: 'alternativa_2',
      lineasEvitar: lineasEvitarBase,
      estacionesEvitar: Array.from(new Set([...estacionesEvitarBase, est])),
      bloquearLineas: false,
      bloquearEstaciones: false,
      etiqueta: `Alterna sin ${est}`,
      descripcion: `Cambia de punto de correspondencia evitando ${est}.`,
    })
  })

  for (const lnAf of lineasConAlerta) {
    estrategias.push({
      perfil: 'alternativa_3',
      lineasEvitar: [lnAf],
      estacionesEvitar: [],
      bloquearLineas: true,
      bloquearEstaciones: false,
      etiqueta: `Desvio libre de ${lnAf}`,
      descripcion: `Excluye por completo ${lnAf} ante afectacion operativa.`,
    })
  }

  if (estacionesConAlerta.length > 0) {
    estrategias.push({
      perfil: 'alternativa_3',
      lineasEvitar: [],
      estacionesEvitar: estacionesConAlerta,
      bloquearLineas: false,
      bloquearEstaciones: true,
      etiqueta: 'Desvio sin estacion afectada',
      descripcion: 'Evita directamente las estaciones con aviso activo.',
    })
  }

  for (const est of [
    'Hidalgo',
    'Balderas',
    'Pino Suarez',
    'Chabacano',
    'La Raza',
    'Tacuba',
    'Pantitlan',
    'San Lazaro',
    'Zapata',
    'Atlalilco',
    'Consulado',
    'Centro Medico',
  ]) {
    estrategias.push({
      perfil: 'alternativa_3',
      lineasEvitar: [],
      estacionesEvitar: [est],
      bloquearLineas: false,
      bloquearEstaciones: false,
      etiqueta: 'Ruta Alterna',
      descripcion: 'Trayecto alternativo en la red de 12 lineas.',
    })
  }

  const unicas: RutaCandidata[] = []
  const firmas = new Set<string>()

  const agregarSiUnica = (cand: RutaCandidata, etiquetaFinal?: string, descFinal?: string) => {
    if (!cand.encontrada) return
    const firma = cand.pasos.map(p => `${p.linea}:${p.estacion}`).join('>')
    if (firmas.has(firma)) return
    firmas.add(firma)
    const idx = unicas.length
    unicas.push({
      ...cand,
      id: `ruta-${idx + 1}`,
      etiqueta:
        etiquetaFinal ??
        (idx === 0
          ? 'Mas Rapida'
          : idx === 1
            ? 'Menos Transbordos'
            : `Alterna ${idx - 1}`),
      descripcion: descFinal ?? cand.descripcion,
    })
  }

  agregarSiUnica(optima, 'Mas Rapida', optima.descripcion)
  agregarSiUnica(menosTransb, 'Menos Transbordos', menosTransb.descripcion)

  for (const est of estrategias) {
    if (unicas.length >= 7) break
    const res = ejecutarDijkstra(
      origen,
      destino,
      alertas,
      {
        perfil: est.perfil,
        nivelAfluencia,
        lineasEvitar: est.lineasEvitar,
        estacionesEvitar: est.estacionesEvitar,
        fechaSalida,
        horaSalida,
      },
      est.etiqueta,
      est.descripcion,
      est.bloquearLineas,
      est.bloquearEstaciones
    )
    agregarSiUnica(res, est.etiqueta, est.descripcion)
  }

  if (unicas.length < 5) {
    const intermedias = optima.pasos.slice(1, -1).map(p => p.estacion)
    for (const estIntermedia of intermedias) {
      if (unicas.length >= 5) break
      const desv = ejecutarDijkstra(
        origen,
        destino,
        alertas,
        {
          perfil: 'alternativa_3',
          nivelAfluencia,
          lineasEvitar: lineasEvitarBase,
          estacionesEvitar: Array.from(new Set([...estacionesEvitarBase, estIntermedia])),
          fechaSalida,
          horaSalida,
        },
        `Variante sin ${estIntermedia}`,
        `Recorrido alterno rodeando ${estIntermedia}.`,
        false,
        false
      )
      agregarSiUnica(desv, `Variante sin ${estIntermedia}`, `Recorrido alterno rodeando ${estIntermedia}.`)
    }
  }

  if (unicas.length > 1) {
    const [primera, ...resto] = unicas
    resto.sort((a, b) => a.minutosTotales - b.minutosTotales)
    return [primera, ...resto].map((r, i) => ({
      ...r,
      id: `ruta-${i + 1}`,
    }))
  }

  return unicas.length > 0
    ? unicas
    : [
        {
          ...optima,
          id: 'ruta-1',
          horaSalidaTexto: salidaFmt.texto,
        },
      ]
}
