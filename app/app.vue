<script setup lang="ts">
import { COLORES_LINEA } from './data/red12Lineas'
import { usePlanificadorStc } from './composables/usePlanificadorStc'
import PanelImpactoHorarioStc from './components/PanelImpactoHorarioStc.vue'
import ItinerarioOperativoStc from './components/ItinerarioOperativoStc.vue'

const {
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
} = usePlanificadorStc()
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand-block">
          <div class="logo-marco">
            <img
              src="/images/logo-stc.png"
              alt="Logo Movilidad Integrada y Metro STC"
              class="logo-stc-img"
            >
          </div>
          <div>
            <span class="badge-inst">SISTEMA DE TRANSPORTE COLECTIVO • RED DE 12 LINEAS • CCO</span>
            <h1>Planificador Operativo de Rutas, Horarios y Correspondencias</h1>
            <p class="subtitle">
              Estructura de consulta de rutas, hora de llegada e impacto de dia normal, feriado o afectacion en el servicio.
            </p>
          </div>
        </div>
        <div class="topbar-actions no-print">
          <div class="status-pill">
            <span class="dot" />
            <span>{{ horarioActual.etiquetaDia }} • {{ horarioActual.franjaEtiqueta }}</span>
          </div>
          <button type="button" class="btn-ghost" @click="imprimirReporte">
            Imprimir / PDF
          </button>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- Aviso de horario de servicio si aplica -->
      <section v-if="horarioActual.fueraDeServicio" class="aviso-horario mt-4">
        <strong>Horario de servicio del {{ horarioActual.etiquetaDia }}:</strong>
        El servicio opera de <strong>{{ horarioActual.horaInicioTexto }}</strong> a
        <strong>{{ horarioActual.horaFinTexto }}</strong>. La hora seleccionada ({{ horaSalida }}) esta fuera
        del horario habitual de operacion; el calculo proyecta la llegada de referencia desde la hora indicada.
      </section>

      <!-- Estructura comparativa de impacto horario -->
      <PanelImpactoHorarioStc
        :horario="horarioActual"
        :alertas-activas-count="alertasActivas.length"
        :minutos-alertas-actuales="resultado?.minutosAlertas ?? 0"
        :fallas-en-ruta-count="fallasEnRutaActual.length"
      />

      <!-- Banner de Alerta por Fallas en Ruta y Sugerencia de Rutas Alternas -->
      <section
        v-if="resultado && (!resultado.encontrada || fallasEnRutaActual.length > 0)"
        class="alerta-banner mt-16"
        :class="{ critico: !resultado.encontrada || fallasEnRutaActual.some(f => f.bloqueaPaso) }"
      >
        <div class="alerta-banner-head">
          <div>
            <span class="alerta-banner-tag">
              {{
                !resultado.encontrada
                  ? 'FALLA / CIERRE IMPIDE RUTA DIRECTA'
                  : 'ALERTA OPERATIVA DETECTADA EN EL TRAYECTO'
              }}
            </span>
            <h2 class="alerta-banner-titulo">
              {{
                !resultado.encontrada
                  ? `Sin paso libre entre ${origen} y ${destino} con las restricciones actuales`
                  : `${fallasEnRutaActual.length} incidencia(s) detectada(s) en la ruta seleccionada`
              }}
            </h2>
          </div>
        </div>

        <ul v-if="fallasEnRutaActual.length > 0" class="fallas-lista">
          <li v-for="falla in fallasEnRutaActual" :key="falla.id" class="falla-item">
            <span
              class="linea-chip"
              :style="{ backgroundColor: COLORES_LINEA[falla.linea] }"
            >
              {{ falla.linea }}
            </span>
            <div>
              <strong>{{ etiquetaTipoAlerta(falla.tipo) }}:</strong> {{ falla.titulo }}
              <span v-if="falla.estacion">
                • Estacion: <strong>{{ falla.estacion }}</strong>
                <span v-if="falla.tramoHasta"> -> {{ falla.tramoHasta }}</span>
              </span>
              <span v-if="falla.bloqueaPaso"> (Bloquea paso)</span>
              <span v-else> (+{{ falla.minutosExtra }} min estimados)</span>
            </div>
          </li>
        </ul>

        <div v-if="sugerenciasAlternas.length > 0" class="sugerencias-box mt-12">
          <div class="sugerencias-titulo">Rutas alternas disponibles para este trayecto:</div>
          <div class="sugerencias-grid mt-8">
            <div
              v-for="alt in sugerenciasAlternas"
              :key="`sug-${alt.id}`"
              class="sugerencia-card"
            >
              <div>
                <div class="sugerencia-nombre">{{ alt.etiqueta }}</div>
                <div class="sugerencia-datos">
                  Salida <strong>{{ alt.horaSalidaTexto }}</strong> -> Llegada <strong>{{ alt.horaLlegadaTexto }}</strong>
                  ({{ alt.minutosTotales }} min)
                </div>
                <div class="sugerencia-lineas">
                  {{ alt.totalEstaciones }} est. • {{ alt.totalTransbordos }} transbordo(s) •
                  {{ Array.from(new Set(alt.pasos.map(p => p.linea))).join(' -> ') }}
                </div>
              </div>
              <button
                type="button"
                class="btn-primary no-print"
                @click="rutaSeleccionadaId = alt.id"
              >
                Usar alterna
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Fila 1: Dia/Hora + Origen/Destino + Alertas -->
      <section class="panel-grid mt-18">
        <div class="card">
          <div class="card-header">
            <h2>Programacion de Viaje y Estaciones</h2>
            <button type="button" class="btn-secondary no-print" @click="intercambiarEstaciones">
              ⇅ Intercambiar
            </button>
          </div>

          <div class="horario-box">
            <div class="station-box-head">
              <span class="step-tag tag-horario">DIA Y HORA DE SALIDA</span>
              <button type="button" class="link-btn no-print" @click="usarFechaYHoraActual">
                Usar ahora
              </button>
            </div>
            <div class="two-cols mt-8">
              <div class="field-group">
                <label for="fecha-salida">Dia de viaje</label>
                <input
                  id="fecha-salida"
                  v-model="fechaSalida"
                  type="date"
                  class="input-text"
                >
              </div>
              <div class="field-group">
                <label for="hora-salida">Hora de salida</label>
                <input
                  id="hora-salida"
                  v-model="horaSalida"
                  type="time"
                  class="input-text"
                >
              </div>
            </div>
            <div class="horario-meta mt-8">
              <span><strong>{{ horarioActual.etiquetaDia }}</strong></span>
              <span>•</span>
              <span>{{ horarioActual.franjaEtiqueta }}</span>
              <span>•</span>
              <span>Servicio {{ horarioActual.horaInicioTexto }}–{{ horarioActual.horaFinTexto }}</span>
            </div>
          </div>

          <div class="station-box mt-12">
            <div class="station-box-head">
              <span class="step-tag tag-origen">ESTACION ORIGEN</span>
              <span class="muted-small">{{ estacionesOrigenFiltradas.length }} estaciones</span>
            </div>

            <div class="two-cols mt-8">
              <div class="field-group">
                <label for="linea-origen">Linea</label>
                <select id="linea-origen" v-model="lineaFiltroOrigen" class="select-control">
                  <option value="TODAS">Todas las lineas (12)</option>
                  <option v-for="ln in todasLasLineas" :key="`lo-${ln}`" :value="ln">
                    {{ ln }}
                  </option>
                </select>
              </div>
              <div class="field-group">
                <label for="buscar-origen">Buscar estacion</label>
                <input
                  id="buscar-origen"
                  v-model="busquedaOrigen"
                  type="text"
                  placeholder="Ej. Hidalgo, Pantitlan..."
                  class="input-text"
                >
              </div>
            </div>

            <div class="field-group mt-8">
              <label for="select-origen">Estacion de partida</label>
              <select id="select-origen" v-model="origen" class="select-control select-strong">
                <option
                  v-for="est in estacionesOrigenFiltradas"
                  :key="`orig-${est}`"
                  :value="est"
                >
                  {{ est }}
                </option>
              </select>
            </div>
          </div>

          <div class="station-box mt-12">
            <div class="station-box-head">
              <span class="step-tag tag-destino">ESTACION DESTINO</span>
              <span class="muted-small">{{ estacionesDestinoFiltradas.length }} estaciones</span>
            </div>

            <div class="two-cols mt-8">
              <div class="field-group">
                <label for="linea-destino">Linea</label>
                <select id="linea-destino" v-model="lineaFiltroDestino" class="select-control">
                  <option value="TODAS">Todas las lineas (12)</option>
                  <option v-for="ln in todasLasLineas" :key="`ld-${ln}`" :value="ln">
                    {{ ln }}
                  </option>
                </select>
              </div>
              <div class="field-group">
                <label for="buscar-destino">Buscar estacion</label>
                <input
                  id="buscar-destino"
                  v-model="busquedaDestino"
                  type="text"
                  placeholder="Ej. Universidad, Buenavista..."
                  class="input-text"
                >
              </div>
            </div>

            <div class="field-group mt-8">
              <label for="select-destino">Estacion de llegada</label>
              <select id="select-destino" v-model="destino" class="select-control select-strong">
                <option
                  v-for="est in estacionesDestinoFiltradas"
                  :key="`dest-${est}`"
                  :value="est"
                >
                  {{ est }}
                </option>
              </select>
            </div>
          </div>

          <div class="afluencia-box mt-12 no-print">
            <div class="station-box-head">
              <span class="label-bold">Condicion Operativa de Afluencia</span>
              <span class="muted-small">
                {{
                  nivelAfluencia === 'pico'
                    ? '+24% adicional'
                    : nivelAfluencia === 'valle'
                      ? '-8% ajuste'
                      : 'Sin ajuste extra'
                }}
              </span>
            </div>
            <div class="segmented-group mt-8">
              <button
                type="button"
                class="seg-btn"
                :class="{ activo: nivelAfluencia === 'valle' }"
                @click="nivelAfluencia = 'valle'"
              >
                Fluida
              </button>
              <button
                type="button"
                class="seg-btn"
                :class="{ activo: nivelAfluencia === 'moderada' }"
                @click="nivelAfluencia = 'moderada'"
              >
                Normal
              </button>
              <button
                type="button"
                class="seg-btn"
                :class="{ activo: nivelAfluencia === 'pico' }"
                @click="nivelAfluencia = 'pico'"
              >
                Saturada
              </button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>Avisos Operativos y Cierres en Red</h2>
            <span class="muted-small">{{ alertasActivas.length }} activas</span>
          </div>

          <div class="alertas-lista">
            <label
              v-for="alerta in alertas"
              :key="alerta.id"
              class="alerta-item"
              :class="{ activa: idsAlertasActivas.includes(alerta.id) }"
            >
              <input
                type="checkbox"
                :checked="idsAlertasActivas.includes(alerta.id)"
                @change="alternarAlerta(alerta.id)"
              >
              <div class="alerta-contenido">
                <div class="alerta-top">
                  <span
                    class="linea-chip"
                    :style="{ backgroundColor: COLORES_LINEA[alerta.linea] }"
                  >
                    {{ alerta.linea }}
                  </span>
                  <span class="alerta-tipo">{{ etiquetaTipoAlerta(alerta.tipo) }}</span>
                </div>
                <div class="alerta-titulo">{{ alerta.titulo }}</div>
                <div class="alerta-detalle">
                  Estacion: <strong>{{ alerta.estacion }}</strong>
                  <span v-if="alerta.tramoHasta"> -> {{ alerta.tramoHasta }}</span>
                  <span v-if="alerta.bloqueaPaso"> • Bloquea paso</span>
                  <span v-else> • +{{ alerta.minutosExtra }} min</span>
                </div>
              </div>
            </label>
          </div>

          <div class="nueva-alerta-box mt-12 no-print">
            <div class="station-box-head">
              <span class="label-bold">Registrar aviso operativo en estacion o tramo</span>
            </div>
            <div class="two-cols mt-8">
              <div class="field-group">
                <label for="nl-linea">Linea</label>
                <select id="nl-linea" v-model="nuevaLinea" class="select-control">
                  <option v-for="ln in todasLasLineas" :key="`nl-${ln}`" :value="ln">
                    {{ ln }}
                  </option>
                </select>
              </div>
              <div class="field-group">
                <label for="nl-tipo">Tipo</label>
                <select id="nl-tipo" v-model="nuevoTipo" class="select-control">
                  <option value="alta_afluencia">Alta afluencia</option>
                  <option value="mantenimiento">Mantenimiento</option>
                  <option value="cierre_tramo">Cierre de tramo</option>
                </select>
              </div>
            </div>
            <div class="two-cols mt-8">
              <div class="field-group">
                <label for="nl-est">Estacion inicial</label>
                <select id="nl-est" v-model="nuevaEstacion" class="select-control">
                  <option v-for="est in estacionesDeLineaAlerta" :key="`nle-${est}`" :value="est">
                    {{ est }}
                  </option>
                </select>
              </div>
              <div v-if="nuevoTipo === 'cierre_tramo'" class="field-group">
                <label for="nl-hasta">Tramo hasta (opcional)</label>
                <select id="nl-hasta" v-model="nuevoTramoHasta" class="select-control">
                  <option value="">Solo esta estacion</option>
                  <option v-for="est in estacionesDeLineaAlerta" :key="`nlh-${est}`" :value="est">
                    {{ est }}
                  </option>
                </select>
              </div>
              <div v-else class="field-group">
                <label for="nl-min">Minutos extra</label>
                <input
                  id="nl-min"
                  v-model.number="nuevosMinutos"
                  type="number"
                  min="1"
                  max="45"
                  class="input-text"
                >
              </div>
            </div>
            <div class="field-group mt-8">
              <label for="nl-tit">Descripcion del aviso</label>
              <div class="inline-add">
                <input
                  id="nl-tit"
                  v-model="nuevoTitulo"
                  type="text"
                  placeholder="Motivo del aviso..."
                  class="input-text flex-1"
                >
                <button type="button" class="btn-primary" @click="agregarAlertaPersonalizada">
                  + Agregar
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Opciones de Ruta Disponibles -->
      <section class="card mt-18">
        <div class="card-header">
          <div>
            <h2>Opciones de Ruta Disponibles ({{ rutasDisponibles.length }})</h2>
            <span class="muted-small">
              Selecciona una ruta para inspeccionar su hora de llegada, transbordos y desglose operativo
            </span>
          </div>
          <button
            type="button"
            class="btn-secondary no-print"
            :disabled="!resultado?.encontrada"
            @click="copiarItinerario"
          >
            {{ copiadoOk ? '✓ Itinerario copiado' : 'Copiar itinerario' }}
          </button>
        </div>

        <div class="rutas-grid">
          <button
            v-for="(ruta, rIdx) in rutasDisponibles"
            :key="ruta.id"
            type="button"
            class="ruta-card"
            :class="{
              activa: resultado?.id === ruta.id,
              'sin-disponibilidad': !ruta.encontrada,
            }"
            @click="rutaSeleccionadaId = ruta.id"
          >
            <div class="ruta-card-top">
              <span class="ruta-badge">Ruta {{ rIdx + 1 }} • {{ ruta.etiqueta }}</span>
              <span class="ruta-tiempo">
                {{ ruta.encontrada ? `Llega ${ruta.horaLlegadaTexto}` : 'Sin ruta' }}
              </span>
            </div>
            <p class="ruta-desc">{{ ruta.descripcion }}</p>
            <div v-if="ruta.encontrada" class="ruta-meta">
              <span><strong>{{ ruta.minutosTotales }} min</strong></span>
              <span>•</span>
              <span><strong>{{ ruta.totalEstaciones }}</strong> est.</span>
              <span>•</span>
              <span><strong>{{ ruta.totalTransbordos }}</strong> transb.</span>
              <span v-if="ruta.cambiaDeDia">• +1d</span>
            </div>
            <div v-if="ruta.encontrada" class="ruta-lineas-pill">
              {{ Array.from(new Set(ruta.pasos.map(p => p.linea))).join(' -> ') }}
            </div>
          </button>
        </div>

        <div v-if="resultado?.encontrada" class="desglose-strip mt-14">
          <div class="desglose-item">
            <span class="desglose-lbl">Hora de salida</span>
            <strong class="desglose-val">{{ resultado.horaSalidaTexto }}</strong>
          </div>
          <div class="desglose-item">
            <span class="desglose-lbl">Trayecto en tren</span>
            <strong class="desglose-val">{{ resultado.minutosBase }} min</strong>
          </div>
          <div class="desglose-item">
            <span class="desglose-lbl">Transbordos y recargos</span>
            <strong class="desglose-val">
              {{ (resultado.minutosTransbordos + resultado.minutosAlertas).toFixed(1) }} min
            </strong>
          </div>
          <div class="desglose-item destacado">
            <span class="desglose-lbl">Hora estimada de llegada</span>
            <strong class="desglose-val">
              {{ resultado.horaLlegadaTexto }} ({{ resultado.minutosTotales }} min)
            </strong>
          </div>
        </div>
      </section>

      <!-- KPIs principales -->
      <section v-if="resultado" class="kpis-grid mt-18">
        <div class="kpi-card">
          <span class="kpi-label">Hora de Llegada</span>
          <strong class="kpi-value">{{ resultado.encontrada ? resultado.horaLlegadaTexto : '—' }}</strong>
          <span class="kpi-sub">
            {{ resultado.encontrada ? `Salida ${resultado.horaSalidaTexto} (${resultado.minutosTotales} min)` : 'Sin ruta libre' }}
          </span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Estaciones en Ruta</span>
          <strong class="kpi-value">{{ resultado.encontrada ? resultado.totalEstaciones : 0 }}</strong>
          <span class="kpi-sub">{{ origen }} -> {{ destino }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Transbordos</span>
          <strong class="kpi-value">{{ resultado.encontrada ? resultado.totalTransbordos : 0 }}</strong>
          <span class="kpi-sub">Correspondencias entre lineas</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Estado Operativo</span>
          <strong class="kpi-value status-txt">
            {{ resultado.encontrada ? 'Disponible' : 'Sin ruta libre' }}
          </strong>
          <span class="kpi-sub">{{ fallasEnRutaActual.length }} alerta(s) en trayecto</span>
        </div>
      </section>

      <!-- Itinerario por Linea y Estacion -->
      <ItinerarioOperativoStc
        v-if="resultado"
        :resultado="resultado"
        :origen="origen"
        :destino="destino"
        :segmentos="segmentos"
        :lineas-del-trayecto="lineasDelTrayecto"
        :linea-resaltada="lineaResaltada"
        @update:linea-resaltada="lineaResaltada = $event"
      />

      <!-- Preferencia de lineas a evitar -->
      <section class="card mt-18 no-print">
        <div class="card-header">
          <div>
            <h2>Restriccion Opcional de Lineas</h2>
            <span class="muted-small">
              Marca lineas que prefieras evitar para priorizar rutas alternas
            </span>
          </div>
          <button
            v-if="lineasEvitar.length > 0"
            type="button"
            class="btn-secondary"
            @click="lineasEvitar = []"
          >
            Limpiar ({{ lineasEvitar.length }})
          </button>
        </div>

        <div class="lineas-evitar-grid">
          <button
            v-for="ln in todasLasLineas"
            :key="`ev-${ln}`"
            type="button"
            class="evitar-chip"
            :class="{ marcada: lineasEvitar.includes(ln) }"
            @click="alternarLineaEvitar(ln)"
          >
            <span class="punto-linea" :style="{ backgroundColor: COLORES_LINEA[ln] }" />
            <span>{{ ln }}</span>
            <span v-if="lineasEvitar.includes(ln)" class="evitar-x">✕</span>
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  background: linear-gradient(180deg, #eef2f6 0%, #f5f7fa 100%);
  color: #0f172a;
  font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
}

.topbar {
  background: linear-gradient(135deg, #0f1419 0%, #1d242d 60%, #262f3b 100%);
  color: #ffffff;
  border-bottom: 4px solid #ee7c11;
  padding: 22px 24px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.14);
}

.topbar-inner {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.brand-block {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-marco {
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  border: 1.5px solid rgba(255, 255, 255, 0.92);
  outline: 2px solid rgba(238, 124, 17, 0.75);
  outline-offset: 2px;
  border-radius: 14px;
  padding: 7px 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.8);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.logo-marco:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 26px rgba(238, 124, 17, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}



@media (max-width: 640px) {
  
}



.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.badge-inst {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.9px;
  color: #fb923c;
  text-transform: uppercase;
  margin-bottom: 3px;
}

h1 {
  margin: 0;
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.2px;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #cbd5e1;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
}

.btn-ghost {
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.04);
  color: #ffffff;
  border-radius: 8px;
  padding: 7px 13px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-ghost:hover {
  background: rgba(255, 255, 255, 0.14);
}

.container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 24px 48px;
}

.aviso-horario {
  background: #fff7ed;
  border: 1px solid #fdba74;
  border-left: 5px solid #ee7c11;
  color: #7c2d12;
  border-radius: 10px;
  padding: 12px 16px;
  font-size: 12.5px;
}

:deep(.impacto-horario-card) {
  border-top: 4px solid #1e293b;
}

:deep(.impacto-grid) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
  gap: 12px;
}

:deep(.impacto-box) {
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: all 0.15s ease;
}

:deep(.impacto-box.vigente) {
  background: #fffaf5;
  border-color: #ee7c11;
  box-shadow: 0 2px 8px rgba(238, 124, 17, 0.1);
}

:deep(.impacto-tag) {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.6px;
  color: #ee7c11;
}

:deep(.impacto-titulo) {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

:deep(.impacto-texto) {
  margin: 0;
  font-size: 12px;
  color: #334155;
  line-height: 1.42;
}

:deep(.impacto-pie) {
  font-size: 11.5px;
  color: #475569;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  padding: 7px 9px;
  margin-top: auto;
}

.alerta-banner {
  background: #fffbeb;
  border: 1.5px solid #f59e0b;
  border-left: 6px solid #d97706;
  border-radius: 12px;
  padding: 16px 18px;
  box-shadow: 0 2px 8px rgba(180, 83, 9, 0.08);
}

.alerta-banner.critico {
  background: #fef2f2;
  border-color: #ef4444;
  border-left-color: #dc2626;
}

.alerta-banner-tag {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.6px;
  color: #92400e;
  text-transform: uppercase;
}

.alerta-banner.critico .alerta-banner-tag {
  color: #991b1b;
}

.alerta-banner-titulo {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.fallas-lista {
  margin: 10px 0 0;
  padding-left: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.falla-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: #1f2937;
  flex-wrap: wrap;
}

.sugerencias-box {
  background: #ffffff;
  border: 1px solid #fde68a;
  border-radius: 9px;
  padding: 12px 14px;
}

.alerta-banner.critico .sugerencias-box {
  border-color: #fecaca;
}

.sugerencias-titulo {
  font-size: 12.5px;
  font-weight: 700;
  color: #111827;
}

.sugerencias-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 10px;
}

.sugerencia-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
}

.sugerencia-nombre {
  font-size: 12.5px;
  font-weight: 700;
  color: #181c20;
}

.sugerencia-datos {
  font-size: 12px;
  color: #374151;
  margin-top: 2px;
}

.sugerencia-lineas {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.panel-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 16px;
}

.card,
:deep(.card) {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px 20px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.045);
}

.card-header,
:deep(.card-header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

h2,
:deep(h2) {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.horario-box,
.station-box,
.afluencia-box,
.nueva-alerta-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
}

.horario-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: #475569;
}

.link-btn {
  border: none;
  background: transparent;
  color: #ee7c11;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}

.link-btn:hover {
  text-decoration: underline;
}

.station-box-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.label-bold {
  font-size: 12px;
  font-weight: 700;
  color: #1f2937;
}

.step-tag {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.6px;
  padding: 2px 8px;
  border-radius: 999px;
}

.tag-horario {
  background: #fef3c7;
  color: #92400e;
}

.tag-origen {
  background: #dbeafe;
  color: #1d4ed8;
}

.tag-destino {
  background: #dcfce7;
  color: #15803d;
}

.two-cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}

.field-group {
  display: flex;
  flex-direction: column;
}

label {
  font-size: 11.5px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 4px;
}

.input-text,
.select-control {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 13px;
  background: #ffffff;
  color: #111827;
}

.select-strong {
  font-weight: 600;
  padding: 8px 10px;
}

.input-text:focus,
.select-control:focus {
  outline: none;
  border-color: #ee7c11;
}

.segmented-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.seg-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #111827;
  border-radius: 7px;
  padding: 6px 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.seg-btn.activo {
  background: #181c20;
  color: #ffffff;
  border-color: #181c20;
}

.inline-add {
  display: flex;
  gap: 8px;
  align-items: center;
}

.flex-1 {
  flex: 1;
}

.btn-primary {
  border: none;
  background: #ee7c11;
  color: #ffffff;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn-primary:hover {
  background: #d96d08;
}

.btn-secondary {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #111827;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-secondary:hover:not(:disabled) {
  background: #eef2f6;
}

.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.alertas-lista {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 250px;
  overflow-y: auto;
  padding-right: 2px;
}

.alerta-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  cursor: pointer;
}

.alerta-item.activa {
  border-color: #f59e0b;
  background: #fffbeb;
}

.alerta-contenido {
  flex: 1;
}

.alerta-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.alerta-tipo {
  font-size: 11px;
  font-weight: 700;
  color: #92400e;
}

.alerta-titulo {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
}

.alerta-detalle {
  font-size: 11.5px;
  color: #4b5563;
  margin-top: 2px;
}

.linea-chip,
:deep(.linea-chip) {
  display: inline-block;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.35);
}

.rutas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.ruta-card {
  text-align: left;
  background: #f8fafc;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  padding: 13px 14px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: all 0.14s ease;
}

.ruta-card:hover {
  border-color: #ee7c11;
  background: #ffffff;
}

.ruta-card.activa {
  background: #fffaf5;
  border-color: #ee7c11;
  box-shadow: 0 3px 10px rgba(238, 124, 17, 0.14);
}

.ruta-card.sin-disponibilidad {
  background: #fef2f2;
  border-color: #fecaca;
}

.ruta-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.ruta-badge {
  font-size: 11.5px;
  font-weight: 800;
  color: #181c20;
}

.ruta-tiempo {
  font-size: 13px;
  font-weight: 800;
  color: #ee7c11;
}

.ruta-desc {
  margin: 0;
  font-size: 11.5px;
  color: #4b5563;
  line-height: 1.35;
}

.ruta-meta {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: #374151;
}

.ruta-lineas-pill {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 8px;
  margin-top: 2px;
}

.desglose-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
}

.desglose-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.desglose-item.destacado .desglose-val {
  color: #ee7c11;
}

.desglose-lbl {
  font-size: 11px;
  color: #64748b;
  font-weight: 600;
}

.desglose-val {
  font-size: 14px;
  font-weight: 700;
  color: #111827;
}

.kpis-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}

.kpi-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-top: 4px solid #ee7c11;
  border-radius: 10px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.kpi-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.kpi-sub {
  font-size: 11.5px;
  color: #4b5563;
}

:deep(.filtro-lineas) {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

:deep(.chip-filtro) {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #111827;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

:deep(.chip-filtro.activo:not(.linea-btn)) {
  background: #181c20;
  color: #ffffff;
  border-color: #181c20;
}

.punto-linea,
:deep(.punto-linea) {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

:deep(.segmentos-barra) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

:deep(.segmento-card) {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-left-width: 4px;
  border-radius: 8px;
  padding: 10px 12px;
  transition: opacity 0.15s ease;
}

:deep(.segmento-card.atenuado),
:deep(.paso-fila.paso-atenuado) {
  opacity: 0.35;
}

:deep(.segmento-top) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

:deep(.segmento-meta) {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
}

:deep(.segmento-tramo) {
  font-size: 12.5px;
  color: #111827;
  margin-top: 6px;
}

:deep(.segmento-nota) {
  font-size: 11px;
  color: #b45309;
  font-weight: 600;
  margin-top: 4px;
}

:deep(.timeline) {
  display: flex;
  flex-direction: column;
  margin-top: 6px;
}

:deep(.paso-fila) {
  display: grid;
  grid-template-columns: 78px 28px 1fr;
  gap: 10px;
  align-items: stretch;
  min-height: 54px;
  transition: opacity 0.15s ease;
}

:deep(.paso-fila.paso-transbordo .paso-info) {
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 6px;
}

:deep(.paso-tiempo) {
  font-size: 12.5px;
  font-weight: 800;
  color: #181c20;
  padding-top: 3px;
}

:deep(.paso-delta) {
  display: block;
  font-size: 10.5px;
  font-weight: 600;
  color: #64748b;
}

:deep(.paso-eje) {
  display: flex;
  flex-direction: column;
  align-items: center;
}

:deep(.nodo-circulo) {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ffffff;
  border: 3px solid #ee7c11;
  margin-top: 5px;
  z-index: 1;
}

:deep(.nodo-extremo) {
  width: 14px;
  height: 14px;
}

:deep(.conector-vertical) {
  width: 3px;
  flex: 1;
  margin-top: 2px;
  opacity: 0.75;
}

:deep(.paso-info) {
  padding-bottom: 12px;
}

:deep(.paso-cabecera) {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

:deep(.paso-estacion) {
  font-size: 14px;
  font-weight: 700;
  color: #111827;
}

:deep(.badge-rol) {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
}

:deep(.badge-origen) {
  background: #dbeafe;
  color: #1d4ed8;
}

:deep(.badge-destino) {
  background: #dcfce7;
  color: #15803d;
}

:deep(.badge-transbordo) {
  background: #ee7c11;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
}

:deep(.paso-corresp) {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: #475569;
  margin-top: 4px;
}

:deep(.corr-pill) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
  padding: 1px 7px;
  font-size: 11px;
  font-weight: 600;
  color: #111827;
}

:deep(.paso-alerta) {
  font-size: 11.5px;
  font-weight: 600;
  color: #b45309;
  margin-top: 3px;
}

.lineas-evitar-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.evitar-chip {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #111827;
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.evitar-chip.marcada {
  background: #fef2f2;
  border-color: #ef4444;
  color: #991b1b;
}

.evitar-x {
  font-size: 11px;
  font-weight: 800;
}

:deep(.sin-ruta) {
  padding: 16px;
  border-radius: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 13.5px;
}

.muted-small,
:deep(.muted-small) {
  font-size: 12px;
  color: #64748b;
}

.mt-4 {
  margin-top: 4px;
}

.mt-8 {
  margin-top: 8px;
}

.mt-12 {
  margin-top: 12px;
}

.mt-14 {
  margin-top: 14px;
}

.mt-16 {
  margin-top: 16px;
}

.mt-18 {
  margin-top: 18px;
}

@media print {
  .no-print,
  :deep(.no-print) {
    display: none !important;
  }
  .app-shell {
    background: #ffffff;
  }
  .card,
  :deep(.card),
  .kpi-card {
    box-shadow: none;
    break-inside: avoid;
  }
}
</style>





