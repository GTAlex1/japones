# 日本語の道 · Nihongo no Michi

PWA de japonés en español para cualquier objetivo. Publicación: Settings → Pages → main / (root).

- assets/css: estilos
- assets/js: lógica
- assets/icons: iconos
- content: lecciones publicadas
- docs: metodología
- llms.txt y llms-full.txt: contexto educativo para IA
- AGENTS.md: mantenimiento

El progreso es local y cada estudiante comienza sin notas precargadas. El contenido se publica manualmente conforme avanza el curso; no existe conexión automática con ChatGPT. En GitHub Pages de proyecto, robots.txt bajo /japones/ no controla el rastreo del dominio raíz. El manifest y service worker permanecen en raíz para conservar alcance y compatibilidad.

## Copia de progreso

En **Progreso → Exportar progreso** puedes guardar un JSON con exámenes, errores, tarjetas y lecciones completadas. Lleva el archivo al otro dispositivo y elige **Progreso → Importar copia**. La app muestra qué contiene antes de pedir confirmación. Importar reemplaza el progreso de este dispositivo y guarda automáticamente una copia local del anterior. Usa **Progreso → Deshacer importación** para recuperarlo siempre que el progreso no haya cambiado desde entonces. Solo se conserva la última importación que haya cambiado el progreso. No se envían los datos a un servidor ni es necesaria una cuenta.
