<script setup lang="ts">
import { COLORES_LINEA, obtenerCorrespondencias } from '../data/red12Lineas'
import type { LineaId, PasoRuta } from '../types/red'
import type { RutaCandidata } from '../services/motorRutasStc'

export interface SegmentoLinea {
  linea: LineaId
  estacionInicio: string
  estacionFin: string
  cantidadEstaciones: number
  minutosTramo: number
  horaInicioTexto: string
  horaFinTexto: string
  esTransbordoInicio: boolean
  lineaAnterior?: LineaId
}

interface PasoConHora extends PasoRuta {
  horaEstimadaTexto?: string
}

defineProps<{
  resultado: RutaCandidata
  origen: string
  destino: string
  segmentos: SegmentoLinea[]
  lineasDelTrayecto: LineaId[]
  lineaResaltada: 'TODAS' | LineaId
}>()

const emit = defineEmits<{
  'update:lineaResaltada': [valor: 'TODAS' | LineaId]
}>()

function rolPaso(
  paso: PasoRuta,
  idx: number,
  total: number
): 'origen' | 'destino' | 'transbordo' | 'intermedia' {
  if (idx === 0) return 'origen'
  if (idx === total - 1) return 'destino'
  if (paso.esTransbordo) return 'transbordo'
  return 'intermedia'
}
</script>

<template>
  <section class="card mt-18">
    <div class="card-header recorrido-header">
      <div>
        <h2>Itinerario por Linea y Estacion ({{ resultado.etiqueta }})</h2>
        <span class="muted-small">
          {{ resultado.origen }} ({{ resultado.horaSalidaTexto }}) -> {{ resultado.destino }} ({{ resultado.horaLlegadaTexto }}) • {{ segmentos.length }} tramo(s)
        </span>
      </div>

      <div v-if="resultado.encontrada && lineasDelTrayecto.length > 0" class="filtro-lineas no-print">
        <button
          type="button"
          class="chip-filtro"
          :class="{ activo: lineaResaltada === 'TODAS' }"
          @click="emit('update:lineaResaltada', 'TODAS')"
        >
          Todas
        </button>
        <button
          v-for="ln in lineasDelTrayecto"
          :key="`res-${ln}`"
          type="button"
          class="chip-filtro linea-btn"
          :class="{ activo: lineaResaltada === ln }"
          :style="{
            backgroundColor: lineaResaltada === ln ? COLORES_LINEA[ln] : '#ffffff',
            borderColor: COLORES_LINEA[ln],
            color: lineaResaltada === ln ? '#ffffff' : '#111827',
          }"
          @click="emit('update:lineaResaltada', lineaResaltada === ln ? 'TODAS' : ln)"
        >
          <span class="punto-linea" :style="{ backgroundColor: COLORES_LINEA[ln] }" />
          {{ ln }}
        </button>
      </div>
    </div>

    <div v-if="!resultado.encontrada" class="sin-ruta">
      No se encontro una ruta disponible entre <strong>{{ origen }}</strong> y <strong>{{ destino }}</strong>
      con los cierres o restricciones activas actuales. Revisa las rutas alternas sugeridas o desactiva una alerta de cierre.
    </div>

    <template v-else>
      <div class="segmentos-barra">
        <div
          v-for="(seg, sIdx) in segmentos"
          :key="`seg-${seg.linea}-${sIdx}`"
          class="segmento-card"
          :class="{
            atenuado: lineaResaltada !== 'TODAS' && lineaResaltada !== seg.linea,
          }"
          :style="{ borderLeftColor: COLORES_LINEA[seg.linea] }"
        >
          <div class="segmento-top">
            <span
              class="linea-chip"
              :style="{ backgroundColor: COLORES_LINEA[seg.linea] }"
            >
              {{ seg.linea }}
            </span>
            <span class="segmento-meta">
              {{ seg.horaInicioTexto }}–{{ seg.horaFinTexto }} • {{ seg.cantidadEstaciones }} est.
            </span>
          </div>
          <div class="segmento-tramo">
            <strong>{{ seg.estacionInicio }}</strong>
            <span> -> </span>
            <strong>{{ seg.estacionFin }}</strong>
          </div>
          <div v-if="seg.esTransbordoInicio && seg.lineaAnterior" class="segmento-nota">
            Inicia tras transbordo desde {{ seg.lineaAnterior }}
          </div>
        </div>
      </div>

      <div class="timeline">
        <div
          v-for="(paso, idx) in (resultado.pasos as PasoConHora[])"
          :key="`${paso.linea}-${paso.estacion}-${idx}`"
          class="paso-fila"
          :class="{
            'paso-transbordo': paso.esTransbordo,
            'paso-atenuado': lineaResaltada !== 'TODAS' && lineaResaltada !== paso.linea,
          }"
        >
          <div class="paso-tiempo">
            <div>{{ paso.horaEstimadaTexto ?? resultado.horaSalidaTexto }}</div>
            <span class="paso-delta">+{{ paso.minutosAcumulados.toFixed(1) }}m</span>
          </div>

          <div class="paso-eje">
            <span
              class="nodo-circulo"
              :class="{
                'nodo-extremo': idx === 0 || idx === resultado.pasos.length - 1,
              }"
              :style="{
                borderColor: COLORES_LINEA[paso.linea],
                backgroundColor:
                  idx === 0 || idx === resultado.pasos.length - 1 || paso.esTransbordo
                    ? COLORES_LINEA[paso.linea]
                    : '#ffffff',
              }"
            />
            <span
              v-if="idx < resultado.pasos.length - 1"
              class="conector-vertical"
              :style="{ backgroundColor: COLORES_LINEA[paso.linea] }"
            />
          </div>

          <div class="paso-info">
            <div class="paso-cabecera">
              <span class="paso-estacion">{{ paso.estacion }}</span>
              <span
                class="linea-chip"
                :style="{ backgroundColor: COLORES_LINEA[paso.linea] }"
              >
                {{ paso.linea }}
              </span>

              <span
                v-if="rolPaso(paso, idx, resultado.pasos.length) === 'origen'"
                class="badge-rol badge-origen"
              >
                Salida {{ resultado.horaSalidaTexto }}
              </span>
              <span
                v-else-if="rolPaso(paso, idx, resultado.pasos.length) === 'destino'"
                class="badge-rol badge-destino"
              >
                Llegada {{ paso.horaEstimadaTexto ?? resultado.horaLlegadaTexto }}
              </span>
              <span
                v-else-if="paso.esTransbordo && paso.lineaAnterior"
                class="badge-transbordo"
              >
                Transbordo {{ paso.lineaAnterior }} -> {{ paso.linea }}
              </span>
            </div>

            <div
              v-if="obtenerCorrespondencias(paso.estacion, paso.linea).length > 0"
              class="paso-corresp"
            >
              Correspondencia en estacion:
              <span
                v-for="corr in obtenerCorrespondencias(paso.estacion, paso.linea)"
                :key="`c-${paso.estacion}-${corr}`"
                class="corr-pill"
                :style="{ borderColor: COLORES_LINEA[corr] }"
              >
                <span class="punto-linea" :style="{ backgroundColor: COLORES_LINEA[corr] }" />
                {{ corr }}
              </span>
            </div>

            <div v-if="paso.alerta" class="paso-alerta">
              Alerta en estacion/tramo: {{ paso.alerta.titulo }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
