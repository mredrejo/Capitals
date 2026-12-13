# Capitals Quest 🌍

Aplicación web educativa para practicar **los países y las capitales de Europa y Asia, y las comunidades autónomas y provincias de España**, creada en **2026** como material de apoyo para alumnado de **Educación Primaria** y **ESO (Educación Secundaria Obligatoria) en la Comunidad de Madrid**.

Nació como un proyecto familiar para que mis hijos estudiaran las capitales de Europa jugando, y se ha ampliado con las capitales de Asia, una sección sobre España y un mapa real que se puede ampliar en el móvil. La app se ha desarrollado con ayuda de asistentes de IA (GitHub Copilot, ChatGPT y Claude).

▶️ **Jugar:** https://coutrycapital.vercel.app/
✏️ **Editar en StackBlitz:** https://stackblitz.com/~/github.com/mredrejo/Capitals

## Qué se puede hacer

- **Elegir continente:** Europa (50 países), Asia (48) o ambos. Los países transcontinentales (Rusia, Turquía, Georgia, Armenia, Azerbaiyán y Chipre) aparecen en los dos.
- **Cuatro modos de juego:**
  - País → capital
  - Capital → país
  - Reto del mapa: localizar el país tocando su capital o su territorio
  - Práctica mixta
- **Mapa real ampliable**, pensado para el móvil: se puede pellizcar para hacer zoom, arrastrar, usar los botones + / − y abrirlo a pantalla completa. Después de cada respuesta, el mapa se acerca solo al país correcto.
- **Sección España** (en español), con dos niveles abiertos desde el principio:
  - **Nivel 1 · Comunidades y capitales** (17 comunidades y las ciudades autónomas de Ceuta y Melilla): comunidad → capital, capital → comunidad, mapa y mixto.
  - **Nivel 2 · Comunidades y provincias** (50 provincias): ¿de qué comunidad es?, encuentra la provincia en el mapa, *De memoria* (marcar todas las provincias de una comunidad en la lista completa, sin mapa) y mixto.
- **Puntos, rachas, niveles y reto de 60 segundos.**
- **Aprendizaje adaptativo:** los países que se fallan salen con más frecuencia.
- **Privacidad:** el progreso se guarda solo en el propio dispositivo (localStorage), sin cuentas ni envío de datos.

> La interfaz y los nombres de países y capitales de Europa y Asia están en inglés, para que la app sirva también para practicar el vocabulario geográfico en inglés (por ejemplo, en programas bilingües).

## Notas sobre los contenidos

- Las fronteras proceden de Natural Earth (paquete `world-atlas`). Crimea aparece como parte de Ucrania, conforme al derecho internacional.
- Se incluyen los Estados miembros de la ONU de cada continente, además de Kosovo y la Ciudad del Vaticano en Europa. No se incluyen Taiwán ni Palestina.
- España: Canarias tiene capitalidad compartida (Santa Cruz de Tenerife y Las Palmas de Gran Canaria) y la app pide las dos. El Estatuto de Castilla y León no fija capital; se toma Valladolid, sede de sus instituciones, igual que Vitoria-Gasteiz en el País Vasco. El mapa de España procede del paquete `es-atlas` (licencia MIT), con Canarias en un recuadro.
- Algunas capitales tienen matices que conviene comentar en clase: por ejemplo, Sri Jayawardenepura Kotte (Sri Lanka), Naypyidaw (Myanmar), Astana (Kazajistán) o Jerusalén (Israel), cuyo estatus es objeto de disputa internacional.

## Estructura del código

| Archivo | Contenido |
|---|---|
| `src/data/countries.ts` | Lista de países, capitales, coordenadas y región. Aquí se añaden o corrigen países. |
| `src/data/world.json` | Fronteras de los países de Europa, Asia y alrededores. |
| `src/data/spain.ts` | Comunidades, capitales y provincias de España. |
| `src/data/spain.json` | Fronteras de comunidades y provincias (es-atlas). |
| `src/questions.ts` | Cómo se generan las preguntas de cada modo. |
| `src/components/ZoomMap.tsx` | Mapa con zoom, arrastre y pantalla completa. |
| `src/components/mapSources.ts` | Proyecciones de los mapas (mundo y España con Canarias en recuadro). |
| `src/components/MemoryQuestion.tsx` | Modo *De memoria*. |
| `src/App.tsx` | Pantallas, puntuación y progreso. |

## Desarrollo

Hecho con React, Vite, Tailwind CSS, d3-geo y framer-motion.

```bash
npm install
npm run dev      # servidor local
npm run build    # versión de producción (la usa Vercel)
```

Cada `push` a la rama `main` de GitHub se publica automáticamente en Vercel.
