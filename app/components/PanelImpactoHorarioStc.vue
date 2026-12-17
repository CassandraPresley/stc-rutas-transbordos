<script setup lang="ts">
import type { InfoHorarioDia } from '../services/motorRutasStc'

defineProps<{
  horario: InfoHorarioDia
  alertasActivasCount: number
  minutosAlertasActuales: number
  fallasEnRutaCount: number
}>()
</script>

<template>
  <section class="card impacto-horario-card mt-16">
    <div class="card-header">
      <div>
        <h2>Impacto Operativo del Horario: Dia Normal vs. Feriado vs. Afectacion</h2>
        <span class="muted-small">
          Regla vigente: <strong>{{ horario.etiquetaDia }}</strong> ({{ horario.franjaEtiqueta }}) • Factor de tiempo <strong>x{{ horario.factorHorario.toFixed(2) }}</strong>
        </span>
      </div>
    </div>

    <div class="impacto-grid">
      <div class="impacto-box" :class="{ vigente: horario.tipoDia === 'habil' }">
        <div class="impacto-tag">DIA NORMAL (LUN–VIE)</div>
        <div class="impacto-titulo">Inicio 05:00 • Picos laborales</div>
        <p class="impacto-texto">
          En dia normal hay horas pico con mayor saturacion y tiempos de traslado mas largos; en horario valle el desplazamiento es mas fluido.
        </p>
        <div class="impacto-pie">{{ horario.explicacionDia }}</div>
      </div>

      <div
        class="impacto-box"
        :class="{ vigente: horario.tipoDia === 'domingo_festivo' || horario.tipoDia === 'sabado' }"
      >
        <div class="impacto-tag">FERIADO / FIN DE SEMANA</div>
        <div class="impacto-titulo">Feriado/Dom 07:00 • Sab 06:00</div>
        <p class="impacto-texto">
          En dia feriado o domingo el servicio abre mas tarde y no tiene los picos laborales habituales, modificando la cadencia de trenes y la hora de llegada.
        </p>
        <div class="impacto-pie">{{ horario.explicacionFranja }}</div>
      </div>

      <div class="impacto-box" :class="{ vigente: fallasEnRutaCount > 0 || alertasActivasCount > 0 }">
        <div class="impacto-tag">AFECTACION EN EL SERVICIO</div>
        <div class="impacto-titulo">Demoras, afluencia o cierre de tramo</div>
        <p class="impacto-texto">
          Cuando hay una incidencia en estacion, linea o tramo se suman minutos extra o se bloquea el paso, recalculando llegada y rutas alternas.
        </p>
        <div class="impacto-pie">
          Alertas activas: <strong>{{ alertasActivasCount }}</strong> • Recargo en ruta: <strong>+{{ minutosAlertasActuales }} min</strong>
        </div>
      </div>
    </div>
  </section>
</template>
