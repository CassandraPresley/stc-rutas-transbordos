# Sistema de Transbordos y Rutas - STC Metro CDMX

Aplicacion web en Nuxt, Vue.js y TypeScript para consultar rutas, transbordos, horas estimadas de llegada e itinerarios operativos del STC Metro (Dia normal, Feriado / fin de semana y Afectacion) con logotipo en el encabezado.

## Lenguajes
- TypeScript, Vue.js, Nuxt, HTML5, CSS3 y JavaScript (Node.js / npm).

## Partes y codigo
- app/app.vue: vista principal, encabezado con logotipo y resultados de rutas.
- app/ y motorRutasStc.ts: calculo de rutas, transbordos y ajuste por escenario operativo.
- public/images/logo-stc.png: logotipo institucional en el encabezado.
- nuxt.config.ts, tsconfig.json, package.json y .gitignore: configuracion, dependencias y exclusiones de Git.
