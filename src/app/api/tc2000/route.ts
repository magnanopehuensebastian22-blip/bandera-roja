import { load } from "cheerio";
import { NextResponse } from "next/server";
import type { PilotoCampeonato, Sesion, TemporadaCategoria } from "@/data/categorias";

type CarreraTC2000 = {
  fechaNumero: string;
  fechaTexto: string;
  fechaISO: string;
  circuito: string;
  ganador: string;
  detalleUrl?: string;
};

type FechaTC2000 = Omit<CarreraTC2000, "detalleUrl">;

type DatosTC2000 = {
  campeonato: PilotoCampeonato[];
  temporadas: TemporadaCategoria[];
  proximaFecha: FechaTC2000 | null;
  proxima_fecha: string | null;
  sesiones: Sesion[];
  temporadaFinalizada: boolean;
};

const BASE_URL = "https://tc2000.com.ar";
const FECHA_FINAL_2026: CarreraTC2000 = {
  fechaNumero: "Fecha 12",
  fechaTexto: "13 de diciembre",
  fechaISO: "2026-12-13",
  circuito: "Autódromo Oscar Cabalén — Córdoba",
  ganador: "",
};

const opcionesFetch: RequestInit = {
  cache: "no-store",
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml",
    "Accept-Language": "es-AR,es;q=0.9",
  },
};

const limpiarTexto = (texto: string) => texto.replace(/\s+/g, " ").trim();

const fechaArgentina = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const CRONOGRAMA_FECHA_12: Sesion[] = [
  {
    dia: "Sábado",
    hora: "09:25",
    nombre: "Shakedown (todos juntos)",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports 2",
  },
  {
    dia: "Sábado",
    hora: "11:15",
    nombre: "Práctica oficial 1",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports 2",
  },
  {
    dia: "Sábado",
    hora: "13:25",
    nombre: "Práctica oficial 2",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports 2",
  },
  {
    dia: "Sábado",
    hora: "16:10",
    nombre: "Clasificación (1 vuelta lanzada)",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports 2",
  },
  {
    dia: "Domingo",
    hora: "09:45",
    nombre: "Warm Up",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports",
  },
  {
    dia: "Domingo",
    hora: "13:05",
    nombre: "Carrera final (35 minutos + 1 vuelta)",
    estado: "Programado",
    detalle: "Fecha 12 · Córdoba",
    tv: "TyC Sports",
  },
];

const sesionesDelEvento = (): Sesion[] =>
  CRONOGRAMA_FECHA_12.map((sesion) => ({ ...sesion }));

const temporadaVacia = (anio: number): TemporadaCategoria => ({
  anio,
  fechas: [],
});

const fallbackTC2000 = (): DatosTC2000 => {
  const hoy = fechaArgentina();
  const finalPendiente = FECHA_FINAL_2026.fechaISO >= hoy;
  const temporada: TemporadaCategoria = {
    anio: 2026,
    fechas: [
      {
        fechaNumero: "Fecha 12",
        fechaTexto: FECHA_FINAL_2026.fechaTexto,
        fechaISO: FECHA_FINAL_2026.fechaISO,
        circuito: FECHA_FINAL_2026.circuito,
        ganador: "",
      },
    ],
  };
  return {
    campeonato: [],
    temporadas: [temporada, temporadaVacia(2025)],
    proximaFecha: finalPendiente ? FECHA_FINAL_2026 : null,
    proxima_fecha: finalPendiente ? FECHA_FINAL_2026.fechaISO : null,
    sesiones: finalPendiente ? sesionesDelEvento() : [],
    temporadaFinalizada: !finalPendiente,
  };
};

const fetchHtml = async (url: string) => {
  const response = await fetch(url, {
    ...opcionesFetch,
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    throw new Error(`TC2000 respondió ${response.status} para ${url}.`);
  }
  return response.text();
};

const parsearPuntos = (texto: string): number | null => {
  const valor = Number.parseFloat(
    texto.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""),
  );
  return Number.isFinite(valor) ? valor : null;
};

const parsearCampeonato = (html: string): PilotoCampeonato[] => {
  const $ = load(html);
  const filas: PilotoCampeonato[] = [];

  $("#tabs-1 .puntajes").each((_, lista) => {
    const fila = $(lista);
    const piloto = limpiarTexto(fila.find(".piloto").first().text());
    const puntos = parsearPuntos(fila.find(".total").first().text());
    if (!piloto || puntos === null) return;

    const posicionTexto = limpiarTexto(
      fila.find(".posicion").first().text(),
    );
    const posicion =
      Number.parseInt(posicionTexto.replace(/\D/g, ""), 10) ||
      filas.length + 1;
    const marca = limpiarTexto(
      fila.find(".marca img").attr("title") ||
        fila.find(".marca img").attr("alt") ||
        "",
    );
    const equipo = limpiarTexto(
      fila.find(".equipo, .team, [class*='equipo']").first().text(),
    );
    filas.push({
      pos: posicion,
      piloto,
      equipo: [equipo, marca].filter(Boolean).join(" / ") || marca || "—",
      pg: 0,
      puntos,
    });
  });

  if (filas.length) return filas;

  $("table tbody tr").each((_, elemento) => {
    const celdas = $(elemento).find("td");
    const valores = celdas
      .map((__, celda) => limpiarTexto($(celda).text()))
      .get();
    if (valores.length < 3) return;
    const posicion = Number.parseInt(valores[0].replace(/\D/g, ""), 10);
    const puntos = parsearPuntos(valores[valores.length - 1]);
    const piloto = valores.find((valor, indice) => indice > 0 && !parsearPuntos(valor));
    if (!piloto || puntos === null) return;
    filas.push({
      pos: Number.isInteger(posicion) && posicion > 0 ? posicion : filas.length + 1,
      piloto,
      equipo: "TC2000",
      pg: 0,
      puntos,
    });
  });
  return filas;
};

const fechaISODesdePartes = (dia: number, mes: number, anio: number) =>
  `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

const fechaTextoDesdePartes = (dia: number, mes: number) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, mes - 1, dia)));

const parsearCalendarioActual = (html: string): CarreraTC2000[] => {
  const $ = load(html);
  const carreras: CarreraTC2000[] = [];
  $(".box-fechas").each((indice, elemento) => {
    const tarjeta = $(elemento);
    const fechaRaw = limpiarTexto(tarjeta.find(".gris").first().text());
    const match = fechaRaw.match(/^(\d{1,2})-(\d{1,2})$/);
    const dia = Number(match?.[1]);
    const mes = Number(match?.[2]);
    const circuito = limpiarTexto(tarjeta.find("h3").first().text());
    const href = tarjeta.find("a[href*='accion=historial']").attr("href");
    if (!dia || !mes || !circuito) return;

    carreras.push({
      fechaNumero: `Fecha ${indice + 1}`,
      fechaTexto: fechaTextoDesdePartes(dia, mes),
      fechaISO: fechaISODesdePartes(dia, mes, 2026),
      circuito,
      ganador: "",
      ...(href ? { detalleUrl: new URL(href, BASE_URL).toString() } : {}),
    });
  });
  return carreras;
};

const parsearArchivoTemporada = (
  html: string,
  anio: number,
): CarreraTC2000[] => {
  const $ = load(html);
  const carreras: CarreraTC2000[] = [];
  $(".listado_multimedia").each((_, elemento) => {
    const tarjeta = $(elemento);
    const textoFecha = limpiarTexto(tarjeta.find(".overlay h2").first().text());
    const match = textoFecha.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s*-\s*(.+)$/,
    );
    const href = tarjeta.find("a[href*='accion=historial']").attr("href");
    if (!match || Number(match[3]) !== anio) return;
    const dia = Number(match[1]);
    const mes = Number(match[2]);
    carreras.push({
      fechaNumero: `Fecha ${carreras.length + 1}`,
      fechaTexto: fechaTextoDesdePartes(dia, mes),
      fechaISO: fechaISODesdePartes(dia, mes, anio),
      circuito: limpiarTexto(match[4]),
      ganador: "",
      ...(href ? { detalleUrl: new URL(href, BASE_URL).toString() } : {}),
    });
  });
  return carreras.sort((a, b) => a.fechaISO.localeCompare(b.fechaISO));
};

const parsearGanador = (html: string) => {
  const $ = load(html);
  const resumen = $(".datos_carrera li")
    .toArray()
    .map((elemento) => limpiarTexto($(elemento).text()))
    .find((texto) => /último ganador|ultimo ganador/i.test(texto));
  if (!resumen) return "";
  return limpiarTexto(
    resumen
      .replace(/^.*?último ganador\s*:?\s*/i, "")
      .replace(/^.*?ultimo ganador\s*:?\s*/i, "")
      .replace(/\s+(?:-\s*)?\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*$/, ""),
  );
};

const parsearCircuito = (html: string) => {
  const $ = load(html);
  return limpiarTexto(
    $(".detalle_autodromo h4").first().text() ||
      $("img.plano").attr("alt") ||
      "",
  );
};

const cargarGanadores = async (carreras: CarreraTC2000[]) => {
  const hoy = fechaArgentina();
  for (let indice = 0; indice < carreras.length; indice += 5) {
    const lote = carreras.slice(indice, indice + 5);
    const resultados = await Promise.allSettled(
      lote.map(async (carrera) => {
        if (!carrera.detalleUrl) return { carrera, html: "" };
        return {
          carrera,
          html: await fetchHtml(carrera.detalleUrl),
        };
      }),
    );
    resultados.forEach((resultado) => {
      if (resultado.status === "fulfilled") {
        const { carrera, html } = resultado.value;
        const circuito = parsearCircuito(html);
        if (circuito) {
          carrera.circuito = carrera.circuito
            .toLocaleLowerCase("es-AR")
            .includes(circuito.toLocaleLowerCase("es-AR"))
            ? carrera.circuito
            : `${circuito} — ${carrera.circuito}`;
        }
        if (carrera.fechaISO < hoy) carrera.ganador = parsearGanador(html);
      } else {
        console.error("No se pudo cargar un resultado histórico de TC2000:", resultado.reason);
      }
    });
  }
};

const toTemporada = (
  anio: number,
  carreras: CarreraTC2000[],
): TemporadaCategoria => ({
  anio,
  fechas: carreras.map(({ fechaNumero, fechaTexto, fechaISO, circuito, ganador }) => ({
    fechaNumero,
    fechaTexto,
    fechaISO,
    circuito,
    ganador,
  })),
});

const obtenerDatosTC2000 = async (): Promise<DatosTC2000> => {
  const [campeonatoResult, calendarioResult, archivo2025Result, archivo2024Result] =
    await Promise.allSettled([
      fetchHtml(`${BASE_URL}/estadisticas.php?accion=posiciones`),
      fetchHtml(`${BASE_URL}/carreras.php?evento=calendario`),
      fetchHtml(`${BASE_URL}/estadisticas.php?accion=temporadas&anio=2025`),
      fetchHtml(`${BASE_URL}/estadisticas.php?accion=temporadas&anio=2024`),
    ]);

  if (
    campeonatoResult.status === "rejected" ||
    calendarioResult.status === "rejected"
  ) {
    throw new Error("No se pudieron cargar las posiciones o el calendario actual.");
  }
  const htmlCampeonato = campeonatoResult.value;
  const htmlCalendario = calendarioResult.value;
  const html2025 =
    archivo2025Result.status === "fulfilled" ? archivo2025Result.value : "";
  const html2024 =
    archivo2024Result.status === "fulfilled" ? archivo2024Result.value : "";
  if (archivo2025Result.status === "rejected") {
    console.error("No se pudo cargar el archivo TC2000 de 2025:", archivo2025Result.reason);
  }
  if (archivo2024Result.status === "rejected") {
    console.error("No se pudo cargar el archivo TC2000 de 2024:", archivo2024Result.reason);
  }

  const carreras2026 = parsearCalendarioActual(htmlCalendario);
  const carreras2025 = parsearArchivoTemporada(html2025, 2025);
  const carreras2024 = parsearArchivoTemporada(html2024, 2024);
  const campeonato = parsearCampeonato(htmlCampeonato);
  if (!campeonato.length || !carreras2026.length) {
    throw new Error("TC2000 no publicó posiciones o calendario reconocibles.");
  }
  const carrerasParaGanadores = [
    ...carreras2026,
    ...carreras2025,
    ...carreras2024,
  ];
  await cargarGanadores(carrerasParaGanadores);

  const hoy = fechaArgentina();
  const proximaFecha =
    carreras2026
      .filter((carrera) => carrera.fechaISO >= hoy)
      .sort((a, b) => a.fechaISO.localeCompare(b.fechaISO))[0] || null;
  const temporadas = [
    toTemporada(2026, carreras2026),
    toTemporada(2025, carreras2025),
    toTemporada(2024, carreras2024),
  ].filter((temporada) => temporada.fechas.length > 0);

  return {
    campeonato,
    temporadas,
    proximaFecha,
    proxima_fecha: proximaFecha?.fechaISO || null,
    sesiones:
      proximaFecha?.fechaISO === FECHA_FINAL_2026.fechaISO
        ? sesionesDelEvento()
        : [],
    temporadaFinalizada: !proximaFecha,
  };
};

export async function GET() {
  try {
    const data = await obtenerDatosTC2000();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("Error al consultar el sitio oficial del TC2000:", error);
    return NextResponse.json({ ok: true, data: fallbackTC2000() });
  }
}
