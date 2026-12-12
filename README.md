This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Fórmula 2 y Fórmula 3

Las posiciones actuales se leen desde las filas de `campeonatos` en Supabase con
`categoria_id` 3 (F2) y 4 (F3). Cuando todavía no hay filas, se muestra el plantel
real de 2026, marcado como provisional y sin posiciones ni puntos inventados.

El calendario y los horarios se obtienen de los archivos públicos de Sportstimes.
Las sesiones sin horario publicado se omiten de la tabla.

## IndyCar Series

El calendario anual y los horarios de carrera se consultan desde el scoreboard
público de ESPN; los horarios se muestran en hora de Argentina y el canal es
Disney+ / ESPN. Las posiciones se leen desde `campeonatos` con `categoria_id`
5. El historial local incluye los campeones del campeonato desde 1996 y sus
estadísticas de títulos.

## Categorías internacionales adicionales

MotoGP y Fórmula E leen sus calendarios públicos de Sportstimes; NASCAR Cup
Series usa el scoreboard público de ESPN. Los horarios publicados se convierten
a la hora de Argentina y las posiciones se leen desde `campeonatos` con
`categoria_id` 6 a 9.

El calendario público configurado para WEC no está disponible. No se usa la
fecha de Bahréin propuesta como fallback porque no cuenta con verificación
actual; WEC se mantiene en el menú como “Sin calendario”, sin horarios
inventados ni una fecha próxima, hasta contar con un calendario verificable.
Inicio solo muestra categorías con una próxima fecha conocida.

## WRC (Mundial de Rally)

La categoría WRC (`id = 11`) conserva el estado finalizado de la temporada 2026
con fecha 18 de octubre, mientras se consulta de forma segura el calendario de
la temporada siguiente en TheSportsDB (liga `4409`). Si la API todavía no
publica eventos, la categoría sigue disponible en el menú con su historial
descendente de campeones y estadísticas de títulos.

## Caché ACTC en Supabase

Las categorías TC, TC Pista, TC Mouras, TC Pista Mouras, TC Pick Up y TC Pista
Pick Up guardan las posiciones y temporadas obtenidas en vivo en `actc_cache`.
Si ACTC no responde, la API devuelve la última copia de Supabase; para las dos
categorías Pick Up también hay un respaldo estático local.

Aplicá `supabase/migrations/20261212000000_actc_cache.sql` en el proyecto
Supabase y configurá `SUPABASE_SERVICE_ROLE_KEY` como variable secreta del
servidor en Vercel. El navegador puede leer la caché, pero solo el servidor
puede actualizarla. Los registros manuales existentes en `categorias` y
`campeonatos` mantienen prioridad sobre los datos scrapeados.

## Navegación por categorías

La pantalla de Inicio muestra las temporadas activas ordenadas por su próxima
fecha. El menú lateral agrupa las categorías nacionales e internacionales y
permite abrir cada una, incluidas las temporadas finalizadas, en una vista
dedicada con su tarjeta y el historial completo disponible.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
