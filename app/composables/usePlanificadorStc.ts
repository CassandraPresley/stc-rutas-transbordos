import { computed, ref, watch } from 'vue'
import {
  ALERTAS_INICIALES,
  RED_12_LINEAS,
  obtenerEstacionesUnicas,
} from '../data/red12Lineas'
import type { AlertaOperativa, LineaId, PasoRuta, TipoAlerta } from '../types/red'
import {
  calcularAlternativasRuta,
  evaluarHorarioOperacion,
  type NivelAfluencia,
  type RutaCandidata,
} from '../services/motorRutasStc'
import type { SegmentoLinea } from '../components/ItinerarioOperativoStc.vue'

interface PasoConHora extends PasoRuta {
  horaEstimadaTexto?: string
}

export function usePlanificadorStc() {
  const todasLasLineas = Object.keys(RED_12_LINEAS) as LineaId[]
  const estacionesDisponibles = obtenerEstacionesUnicas()

  const ahora = new Date()
  const fechaHoyStr = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`
  const horaActualStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`

  const fechaSalida = ref<string>(fechaHoyStr)
  const horaSalida = ref<string>(horaActualStr)

  const lineaFiltroOrigen = ref<'TODAS' | LineaId>('TODAS')
  const lineaFiltroDestino = ref<'TODAS' | LineaId>('TODAS')

  const origen = ref<string>('Universidad')
  const destino = ref<string>('Buenavista')
  const busquedaOrigen = ref<string>('')
  const busquedaDestino = ref<string>('')
  const nivelAfluencia = ref<NivelAfluencia>('moderada')
  const lineasEvitar = ref<LineaId[]>([])
  const lineaResaltada = ref<'TODAS' | LineaId>('TODAS')
  const rutaSeleccionadaId = ref<string>('ruta-1')
  const copiadoOk = ref<boolean>(false)

  const alertas = ref<AlertaOperativa[]>(
    ALERTAS_INICIALES.map(item => ({ ...item }))
  )
  const idsAlertasActivas = ref<string[]>(['alt-1', 'alt-2'])

  const nuevaLinea = ref<LineaId>('Linea 3')
  const nuevoTipo = ref<TipoAlerta>('alta_afluencia')
  const nuevaEstacion = ref<string>('Zapata')
  const nuevoTramoHasta = ref<string>('')
  const nuevoTitulo = ref<string>('Demora por alta demanda en anden')
  const nuevosMinutos = ref<number>(4)

  const estacionesDeLineaAlerta = computed(() => RED_12_LINEAS[nuevaLinea.value] ?? [])

  watch(nuevaLinea, (ln) => {
    const ests = RED_12_LINEAS[ln] ?? []
    if (ests.length > 0 && !ests.includes(nuevaEstacion.value)) {
      nuevaEstacion.value = ests[0]
    }
    nuevoTramoHasta.value = ''
  })

  const horarioActual = computed(() =>
    evaluarHorarioOperacion(fechaSalida.value, horaSalida.value)
  )

  function usarFechaYHoraActual() {
    const now = new Date()
    fechaSalida.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    horaSalida.value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  }

  function estacionesDeLinea(linea: 'TODAS' | LineaId, filtroTexto: string): string[] {
    const base =
      linea === 'TODAS'
        ? estacionesDisponibles
        : Array.from(new Set(RED_12_LINEAS[linea]))
    const q = filtroTexto.trim().toLowerCase()
    if (!q) return base
    return base.filter(est => est.toLowerCase().includes(q))
  }

  const estacionesOrigenFiltradas = computed(() =>
    estacionesDeLinea(lineaFiltroOrigen.value, busquedaOrigen.value)
  )

  const estacionesDestinoFiltradas = computed(() =>
    estacionesDeLinea(lineaFiltroDestino.value, busquedaDestino.value)
  )

  watch(estacionesOrigenFiltradas, (lista) => {
    if (lista.length > 0 && !lista.includes(origen.value)) {
      origen.value = lista[0]
    }
  })

  watch(estacionesDestinoFiltradas, (lista) => {
    if (lista.length > 0 && !lista.includes(destino.value)) {
      destino.value = lista[0]
    }
  })

  const alertasActivas = computed(() =>
    alertas.value.filter(a => idsAlertasActivas.value.includes(a.id))
  )

  const rutasDisponibles = computed<RutaCandidata[]>(() =>
    calcularAlternativasRuta(origen.value, destino.value, {
      alertasActivas: alertasActivas.value,
      nivelAfluencia: nivelAfluencia.value,
      lineasEvitar: lineasEvitar.value,
      fechaSalida: fechaSalida.value,
      horaSalida: horaSalida.value,
    })
  )

  watch(rutasDisponibles, (lista) => {
    if (!lista.some(r => r.id === rutaSeleccionadaId.value) && lista.length > 0) {
      rutaSeleccionadaId.value = lista[0].id
    }
  })

  const resultado = computed<RutaCandidata>(() => {
    return (
      rutasDisponibles.value.find(r => r.id === rutaSeleccionadaId.value) ??
      rutasDisponibles.value[0]
    )
  })

  const fallasEnRutaActual = computed<AlertaOperativa[]>(() => {
    if (!resultado.value) return []
    const lineasEnRuta = new Set(resultado.value.pasos.map(p => p.linea))
    const estacionesEnRuta = new Set(resultado.value.pasos.map(p => p.estacion))
    const directas = new Map<string, AlertaOperativa>()

    for (const al of resultado.value.alertasAplicadas) {
      directas.set(al.id, al)
    }

    for (const al of alertasActivas.value) {
      if (
        (al.estacion && estacionesEnRuta.has(al.estacion)) ||
        (!al.estacion && lineasEnRuta.has(al.linea))
      ) {
        directas.set(al.id, al)
      }
    }

    return Array.from(directas.values())
  })

  const sugerenciasAlternas = computed<RutaCandidata[]>(() => {
    if (!resultado.value) return []
    return rutasDisponibles.value
      .filter(r => r.encontrada && r.id !== resultado.value.id)
      .slice(0, 5)
  })

  const lineasDelTrayecto = computed<LineaId[]>(() => {
    if (!resultado.value) return []
    const set = new Set<LineaId>()
    for (const p of resultado.value.pasos) {
      set.add(p.linea)
    }
    return Array.from(set)
  })

  watch(lineasDelTrayecto, (lineas) => {
    if (lineaResaltada.value !== 'TODAS' && !lineas.includes(lineaResaltada.value)) {
      lineaResaltada.value = 'TODAS'
    }
  })

  const segmentos = computed<SegmentoLinea[]>(() => {
    if (!resultado.value?.encontrada || resultado.value.pasos.length === 0) return []
    const pasos = resultado.value.pasos as PasoConHora[]
    const lista: SegmentoLinea[] = []
    let inicioIdx = 0

    for (let i = 1; i <= pasos.length; i++) {
      const finTramo = i === pasos.length || pasos[i].linea !== pasos[inicioIdx].linea
      if (finTramo) {
        const primero = pasos[inicioIdx]
        const ultimo = pasos[i - 1]
        const minInicio = inicioIdx === 0 ? 0 : pasos[inicioIdx - 1].minutosAcumulados
        const minFin = ultimo.minutosAcumulados
        const horaInicioSeg =
          inicioIdx === 0
            ? resultado.value.horaSalidaTexto
            : (pasos[inicioIdx - 1].horaEstimadaTexto ?? resultado.value.horaSalidaTexto)
        const horaFinSeg = ultimo.horaEstimadaTexto ?? resultado.value.horaLlegadaTexto

        lista.push({
          linea: primero.linea,
          estacionInicio: primero.estacion,
          estacionFin: ultimo.estacion,
          cantidadEstaciones: i - inicioIdx,
          minutosTramo: Number(Math.max(0, minFin - minInicio).toFixed(1)),
          horaInicioTexto: horaInicioSeg,
          horaFinTexto: horaFinSeg,
          esTransbordoInicio: Boolean(primero.esTransbordo),
          lineaAnterior: primero.lineaAnterior,
        })
        inicioIdx = i
      }
    }

    return lista
  })

  function alternarAlerta(id: string) {
    if (idsAlertasActivas.value.includes(id)) {
      idsAlertasActivas.value = idsAlertasActivas.value.filter(item => item !== id)
    } else {
      idsAlertasActivas.value = [...idsAlertasActivas.value, id]
    }
  }

  function agregarAlertaPersonalizada() {
    if (!nuevaEstacion.value || !nuevoTitulo.value.trim()) return
    const id = `alt-custom-${Date.now()}`
    const bloquea = nuevoTipo.value === 'cierre_tramo'
    const creada: AlertaOperativa = {
      id,
      linea: nuevaLinea.value,
      estacion: nuevaEstacion.value,
      tramoHasta: bloquea && nuevoTramoHasta.value ? nuevoTramoHasta.value : undefined,
      tipo: nuevoTipo.value,
      titulo: nuevoTitulo.value.trim(),
      minutosExtra: bloquea ? 15 : Math.max(1, Number(nuevosMinutos.value) || 2),
      bloqueaPaso: bloquea,
    }
    alertas.value = [creada, ...alertas.value]
    idsAlertasActivas.value = [id, ...idsAlertasActivas.value]
  }

  function alternarLineaEvitar(ln: LineaId) {
    if (lineasEvitar.value.includes(ln)) {
      lineasEvitar.value = lineasEvitar.value.filter(item => item !== ln)
    } else {
      lineasEvitar.value = [...lineasEvitar.value, ln]
    }
  }

  function intercambiarEstaciones() {
    const tempLinea = lineaFiltroOrigen.value
    lineaFiltroOrigen.value = lineaFiltroDestino.value
    lineaFiltroDestino.value = tempLinea

    const tempEst = origen.value
    origen.value = destino.value
    destino.value = tempEst
  }

  function etiquetaTipoAlerta(tipo: AlertaOperativa['tipo']): string {
    if (tipo === 'cierre_tramo') return 'Falla / Cierre de tramo'
    if (tipo === 'mantenimiento') return 'Mantenimiento en estacion/linea'
    return 'Falla de afluencia / saturacion'
  }

  async function copiarItinerario() {
    if (!resultado.value?.encontrada) return
    const pasosConHora = resultado.value.pasos as PasoConHora[]
    const lineasTexto = [
      `STC METRO - ${resultado.value.etiqueta.toUpperCase()}`,
      `Fecha y horario: ${fechaSalida.value} | Salida ${resultado.value.horaSalidaTexto} -> Llegada ${resultado.value.horaLlegadaTexto} (${resultado.value.horarioInfo.etiquetaDia})`,
      `Trayecto: ${resultado.value.origen} -> ${resultado.value.destino}`,
      `Tiempo estimado: ${resultado.value.minutosTotales} min | Estaciones: ${resultado.value.totalEstaciones} | Transbordos: ${resultado.value.totalTransbordos}`,
      '----------------------------------------',
      ...pasosConHora.map(p => {
        const extra = p.esTransbordo && p.lineaAnterior
          ? ` [TRANSBORDO ${p.lineaAnterior} -> ${p.linea}]`
          : ''
        const horaTxt = p.horaEstimadaTexto ? `${p.horaEstimadaTexto} ` : ''
        return `${horaTxt}(+${p.minutosAcumulados.toFixed(1)} min) | ${p.estacion} (${p.linea})${extra}`
      }),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(lineasTexto)
      copiadoOk.value = true
      setTimeout(() => {
        copiadoOk.value = false
      }, 2000)
    } catch {
      copiadoOk.value = false
    }
  }

  function imprimirReporte() {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  return {
    todasLasLineas,
    fechaSalida,
    horaSalida,
    lineaFiltroOrigen,
    lineaFiltroDestino,
    origen,
    destino,
    busquedaOrigen,
    busquedaDestino,
    nivelAfluencia,
    lineasEvitar,
    lineaResaltada,
    rutaSeleccionadaId,
    copiadoOk,
    alertas,
    idsAlertasActivas,
    nuevaLinea,
    nuevoTipo,
    nuevaEstacion,
    nuevoTramoHasta,
    nuevoTitulo,
    nuevosMinutos,
    estacionesDeLineaAlerta,
    horarioActual,
    estacionesOrigenFiltradas,
    estacionesDestinoFiltradas,
    alertasActivas,
    rutasDisponibles,
    resultado,
    fallasEnRutaActual,
    sugerenciasAlternas,
    lineasDelTrayecto,
    segmentos,
    usarFechaYHoraActual,
    alternarAlerta,
    agregarAlertaPersonalizada,
    alternarLineaEvitar,
    intercambiarEstaciones,
    etiquetaTipoAlerta,
    copiarItinerario,
    imprimirReporte,
  }
}
