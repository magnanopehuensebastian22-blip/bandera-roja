import { load, type Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import { NextResponse } from "next/server";

const CATEGORIAS = ["tc", "tcp", "tcpk", "tcppk"] as const;
type CategoriaACTC = (typeof CATEGORIAS)[number];

type FilaACTC = {
  pos: number;
  piloto: string;
  equipo: string;
  pg: number;
  puntos: number | null;
};

type ClaveSesionACTC =
  | "entrenamientos"
  | "clasificacion"
  | "serie1"
  | "serie2"
  | "serie3"
  | "final";

type ElementosACTC = Cheerio<AnyNode>;

type EventoCalendarioACTC = {
  title?: string | null;
  raceDate?: string | null;
  order?: number | null;
  circuit?: {
    name?: string | null;
    location?: string | null;
  } | null;
  podium?: {
    position?: number | null;
    driver?: string | null;
  }[] | null;
  podiumAutomatic?: {
    position?: number | null;
    driver?: string | null;
  }[] | null;
};

type RespuestaCalendarioACTC = {
  success: boolean;
  data?: EventoCalendarioACTC[];
};

type PilotoAPIActc = {
  position?: number | null;
  fullName?: string | null;
  givenName?: string | null;
  surname?: string | null;
  team?: string | null;
  points?: number | string | null;
  championshipEventWins?: unknown[];
};

type RespuestaCampeonatoACTC = {
  success: boolean;
  data?: {
    drivers?: PilotoAPIActc[];
  };
};

type RespuestaCopaACTC = {
  success: boolean;
  data?: {
    copas?: {
      drivers?: PilotoAPIActc[];
    }[];
  };
};

type FechaTemporadaACTC = {
  fechaNumero: string;
  fechaTexto: string;
  fechaISO: string;
  circuito: string;
  ganador: string;
};

type TemporadaACTC = {
  anio: number;
  fechas: FechaTemporadaACTC[];
};

type SesionTCPK = {
  dia: string;
  hora: string;
  nombre: string;
  estado: string;
  detalle: string;
  tv: string;
};

type ProximaFechaTCPK = FechaTemporadaACTC & {
  sesiones: SesionTCPK[];
};

const fetchOptions: RequestInit = {
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "es-AR,es;q=0.9,en-US;q=0.8,en;q=0.7",
  },
  cache: "no-store",
};

const limpiarTexto = (value: string) => value.replace(/\s+/g, " ").trim();

const formatearNombrePiloto = (nombre: string) => {
  const normalizarMayusculas = (texto: string) =>
    texto
      .toLocaleLowerCase("es-AR")
      .replace(
        /(^|[\s'-])(\p{L})/gu,
        (_, separador: string, letra: string) =>
          `${separador}${letra.toLocaleUpperCase("es-AR")}`,
      );
  const [apellido, nombres] = nombre.split(",", 2).map((parte) => parte.trim());

  return nombres
    ? `${normalizarMayusculas(nombres)} ${normalizarMayusculas(apellido)}`
    : normalizarMayusculas(nombre);
};

const parsearNumero = (value: string) => {
  const normalizado = limpiarTexto(value)
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const numero = Number.parseFloat(normalizado);
  return Number.isFinite(numero) ? numero : null;
};

const obtenerEncabezados = ($: ReturnType<typeof load>, tabla: ElementosACTC) =>
  tabla
    .find("thead tr")
    .first()
    .find("th, td")
    .map((_, cell) =>
      limpiarTexto($(cell).text())
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, ""),
    )
    .get();

const parsearTablaCampeonato = (
  html: string,
  tipo: "copa" | "general",
): FilaACTC[] => {
  const $ = load(html);
  const filas: FilaACTC[] = [];

  $("table tr").each((_, el) => {
    if ($(el).find("th").length > 0) return;
    const cols = $(el).find("td");
    if (cols.length < 5) return;

    const pos = Number.parseInt(cols.eq(0).text().trim(), 10);
    const pilotoCrudo = cols
      .eq(2)
      .text()
      .trim()
      .split(/\r?\n/)[0]
      .replace(/°\s*en\s*el\s*campeonato.*$/i, "")
      .replace(/\bprovisorio\b.*$/i, "")
      .trim();
    const piloto = formatearNombrePiloto(limpiarTexto(pilotoCrudo));
    const pgTexto = cols.eq(3).text().trim().replace(/\D/g, "");
    const pg = Number.parseInt(pgTexto, 10) || 0;
    const marcaSrc = cols.eq(4).find("img").attr("src")?.toLowerCase() || "";
    let equipo = "";

    if (marcaSrc.includes("ford")) equipo = "Ford Mustang";
    else if (marcaSrc.includes("chevrolet")) equipo = "Chevrolet Camaro";
    else if (marcaSrc.includes("dodge")) equipo = "Dodge Challenger";
    else if (marcaSrc.includes("toyota")) equipo = "Toyota Camry";
    else if (marcaSrc.includes("torino")) equipo = "Torino NG";
    else if (marcaSrc.includes("mercedes")) equipo = "Mercedes-Benz";

    // Tomamos el puntaje exacto, haya barra ("95.5 / 330") o no la haya ("95.5")
    const textoPuntaje = cols.eq(5).text().trim();
    const partesPuntaje = textoPuntaje.split("/");
    const puntosTexto =
      partesPuntaje.length > 1
        ? partesPuntaje[tipo === "copa" ? 0 : 1].trim()
        : textoPuntaje;
    const puntos = parseFloat(puntosTexto.replace(",", "."));

    if (!Number.isFinite(pos) || !piloto) return;

    filas.push({
      pos,
      piloto,
      equipo,
      pg,
      puntos: Number.isFinite(puntos) ? puntos : null,
    });
  });

  return filas;
};

const encontrarSesion = (contexto: string): ClaveSesionACTC | null => {
  const texto = contexto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (/final|carrera/.test(texto)) return "final";
  if (
    /serie\s*(?:nro\.?\s*)?3|tercera\s+serie|3(?:ra|era)\s+serie/.test(texto)
  ) {
    return "serie3";
  }
  if (
    /serie\s*(?:nro\.?\s*)?2|segunda\s+serie|2(?:da|nda)\s+serie/.test(texto)
  ) {
    return "serie2";
  }
  if (
    /serie\s*(?:nro\.?\s*)?1|primera\s+serie|1(?:ra|era)\s+serie/.test(texto)
  ) {
    return "serie1";
  }
  if (/clasificacion|qualifying|qualy/.test(texto)) return "clasificacion";
  if (/entrenamiento|practica|practice/.test(texto)) return "entrenamientos";
  return null;
};

const obtenerContextoTabla = (
  $: ReturnType<typeof load>,
  tabla: ElementosACTC,
) =>
  [
    tabla.attr("class"),
    tabla.attr("id"),
    tabla.prevAll("h1, h2, h3, h4, h5, [class*='title']").first().text(),
    ...tabla
      .parents()
      .toArray()
      .map((elemento) => {
        const padre = $(elemento);
        return [
          padre.attr("class"),
          padre.attr("id"),
          padre.children("h1, h2, h3, h4, h5, [class*='title']").first().text(),
          padre.children("a, button").first().text(),
        ].join(" ");
      }),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const parsearGanadores = (html: string) => {
  const $ = load(html);
  const resultados: Partial<Record<ClaveSesionACTC, string>> = {};

  $("table")
    .toArray()
    .forEach((elementoTabla) => {
      const tabla = $(elementoTabla);
      const sesion = encontrarSesion(obtenerContextoTabla($, tabla));
      if (!sesion) return;

      const encabezados = obtenerEncabezados($, tabla);
      const indicePiloto = encabezados.findIndex((encabezado) =>
        /piloto|driver|competidor|nombre/.test(encabezado),
      );
      const filas = tabla.find("tbody tr").toArray();
      const filaGanadora =
        filas.find(
          (fila) => parsearNumero($(fila).find("td").first().text()) === 1,
        ) ?? filas[0];
      if (!filaGanadora) return;

      const celdas = $(filaGanadora).find("td");
      const piloto = limpiarTexto(
        celdas
          .eq(indicePiloto >= 0 ? indicePiloto : 1)
          .find(".piloto, .driver, .name, .nombre, a")
          .first()
          .text() || celdas.eq(indicePiloto >= 0 ? indicePiloto : 1).text(),
      );
      if (piloto) resultados[sesion] = `1° ${piloto}`;
    });

  return resultados;
};

const extraerFecha = (texto: string) => {
  const coincidencia = texto.match(
    /(?:fecha|ronda)\s*(?:n[°ºo.]?\s*)?(\d{1,2})/i,
  );
  return coincidencia ? `Fecha ${coincidencia[1]}` : null;
};

const extraerProximaFecha = (texto: string) => {
  const coincidencia = texto.match(
    /pr[oó]xima\s+fecha\s*(?:n[°ºo.]?\s*)?(\d{1,2})/i,
  );
  return coincidencia ? `Fecha ${coincidencia[1]}` : null;
};

const obtenerTextoPagina = (html: string) =>
  limpiarTexto(load(html)("body").text());

const obtenerHTML = async (url: string, esTablaCopa = false) => {
  try {
    const response = await fetch(url, fetchOptions);
    if (esTablaCopa) {
      console.log("Status HTTP Copa:", response.status);
    }
    if (!response.ok) {
      console.error(
        `ACTC respondió con estado ${response.status} ${response.statusText} para ${url}.`,
      );
      return "";
    }
    return await response.text();
  } catch (error) {
    console.error(`Error al consultar ${url} en ACTC:`, error);
    return "";
  }
};

const obtenerAniosCalendario = (
  html: string,
  categoria: CategoriaACTC,
  anioActual: number,
) => {
  const $ = load(html);
  const anios = new Set<number>();
  $("#calendar-year option").each((_, option) => {
    const anio = Number.parseInt($(option).attr("value") || "", 10);
    const anioMinimo =
      categoria === "tcppk" ? 2023 : categoria === "tcpk" ? 2018 : 1900;
    if (
      Number.isInteger(anio) &&
      anio >= anioMinimo &&
      anio <= anioActual + 1
    ) {
      anios.add(anio);
    }
  });
  if (categoria === "tcpk") {
    for (let anio = 2018; anio <= Math.min(anioActual, 2026); anio += 1) {
      anios.add(anio);
    }
  }
  if (categoria === "tcppk") {
    for (let anio = 2023; anio <= Math.min(anioActual, 2026); anio += 1) {
      anios.add(anio);
    }
  }
  anios.add(anioActual);
  return Array.from(anios).sort((a, b) => b - a);
};

const obtenerEventosCalendario = async (
  categoria: CategoriaACTC,
  anio: number,
): Promise<EventoCalendarioACTC[]> => {
  const url = new URL("https://actc.org.ar/api/calendar-events/actc");
  url.searchParams.set("category", categoria);
  url.searchParams.set("year", String(anio));

  const opcionesFetch: RequestInit =
    anio >= 2010 && anio <= 2025
      ? {
          headers: fetchOptions.headers,
          next: { revalidate: 3600 },
        }
      : fetchOptions;
  const response = await fetch(url, opcionesFetch);
  if (!response.ok) {
    throw new Error(
      `ACTC respondió con estado ${response.status} para el calendario ${anio}.`,
    );
  }

  const payload: RespuestaCalendarioACTC = await response.json();
  if (!payload.success || !Array.isArray(payload.data)) {
    throw new Error(`ACTC devolvió un calendario inválido para ${anio}.`);
  }
  return payload.data;
};

const fechaISOValida = (valor: string | null | undefined) => {
  const fechaISO = valor?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  if (!fechaISO) return null;
  const fecha = new Date(`${fechaISO}T00:00:00Z`);
  return Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== fechaISO
    ? null
    : fechaISO;
};

const formatearFechaCalendario = (fechaISO: string) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${fechaISO}T00:00:00Z`));

const mapearTemporadaACTC = (
  anio: number,
  eventos: EventoCalendarioACTC[],
): TemporadaACTC => ({
  anio,
  fechas: eventos
    .map((evento, index) => {
      const fechaISO = fechaISOValida(evento.raceDate);
      if (!fechaISO || Number(fechaISO.slice(0, 4)) !== anio) return null;

      const podio = [...(evento.podium || []), ...(evento.podiumAutomatic || [])];
      const ganador =
        podio.find(
          (puesto) =>
            puesto.position === 1 && Boolean(puesto.driver?.trim()),
        )?.driver?.trim() || "";
      const nombreCircuito = limpiarTexto(evento.circuit?.name || "");
      const lugar = limpiarTexto(evento.circuit?.location || "");
      const nombreNormalizado = nombreCircuito.toLowerCase();
      const lugarNormalizado = lugar.toLowerCase();
      const circuito = !nombreCircuito
        ? lugar
        : !lugar
          ? nombreCircuito
          : lugarNormalizado.includes(nombreNormalizado)
            ? lugar
            : nombreNormalizado.includes(lugarNormalizado)
              ? nombreCircuito
              : `${nombreCircuito} — ${lugar}`;
      const ronda =
        evento.order !== null && evento.order !== undefined
          ? evento.order + 1
          : Number.parseInt(
              evento.title?.match(/\bfecha\s*(\d+)/i)?.[1] || "",
              10,
            ) || index + 1;

      return {
        fechaNumero: `Fecha ${ronda}`,
        fechaTexto: formatearFechaCalendario(fechaISO),
        fechaISO,
        circuito,
        ganador,
      };
    })
    .filter((fecha): fecha is FechaTemporadaACTC => Boolean(fecha))
    .sort((a, b) => a.fechaISO.localeCompare(b.fechaISO)),
});

const cargarTemporadasACTC = async (
  categoria: CategoriaACTC,
  htmlCalendario: string,
  anioActual: number,
): Promise<TemporadaACTC[]> => {
  const anios = obtenerAniosCalendario(
    htmlCalendario,
    categoria,
    anioActual,
  );
  const temporadas: TemporadaACTC[] = [];

  for (let indice = 0; indice < anios.length; indice += 5) {
    const lote = anios.slice(indice, indice + 5);
    const resultados = await Promise.allSettled(
      lote.map(async (anio) => ({
        anio,
        eventos: await obtenerEventosCalendario(categoria, anio),
      })),
    );

    resultados.forEach((resultado, indiceResultado) => {
      if (resultado.status === "fulfilled") {
        temporadas.push(
          mapearTemporadaACTC(resultado.value.anio, resultado.value.eventos),
        );
      } else {
        console.error(
          `No se pudo cargar el calendario ACTC de ${lote[indiceResultado]}.`,
          resultado.reason,
        );
      }
    });
  }

  if (!temporadas.some((temporada) => temporada.anio === anioActual)) {
    throw new Error(`ACTC no devolvió el calendario vigente de ${anioActual}.`);
  }

  return temporadas.sort((a, b) => b.anio - a.anio);
};

const fechaActualArgentina = () => {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value || "";
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
};

const obtenerJSON = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, {
    ...fetchOptions,
    headers: {
      ...fetchOptions.headers,
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(
      `ACTC respondió con estado ${response.status} para ${url}.`,
    );
  }
  return response.json() as Promise<T>;
};

const mapearPilotosAPI = (
  pilotos: PilotoAPIActc[] = [],
  categoria: "tc" | "tcpk" | "tcppk",
): FilaACTC[] =>
  pilotos
    .map((piloto, indice) => {
      const nombre = limpiarTexto(
        piloto.fullName ||
          [piloto.givenName, piloto.surname].filter(Boolean).join(" "),
      );
      const posicion = Number(piloto.position);
      const puntos = Number(piloto.points);
      if (!nombre) return null;
      return {
        pos: Number.isInteger(posicion) && posicion > 0 ? posicion : indice + 1,
        piloto: nombre,
        equipo:
          limpiarTexto(piloto.team || "") ||
          (categoria === "tcppk"
            ? "TC Pista Pick Up"
            : categoria === "tcpk"
              ? "TC Pick Up"
              : "Turismo Carretera"),
        pg: Array.isArray(piloto.championshipEventWins)
          ? piloto.championshipEventWins.length
          : 0,
        puntos: Number.isFinite(puntos) ? puntos : null,
      };
    })
    .filter((fila): fila is FilaACTC => fila !== null);

const obtenerPosicionesACTC = async (
  categoria: "tc" | "tcpk" | "tcppk",
  anio: number,
) => {
  const [campeonato, copa] = await Promise.all([
    obtenerJSON<RespuestaCampeonatoACTC>(
      `https://actc.org.ar/api/championship/actc?category=${categoria}&year=${anio}`,
    ),
    obtenerJSON<RespuestaCopaACTC>(
      `https://actc.org.ar/api/copa/standings?category=${categoria}&year=${anio}`,
    ),
  ]);
  if (!campeonato.success || !copa.success) {
    throw new Error(`ACTC devolvió posiciones ${categoria.toUpperCase()} inválidas.`);
  }

  const copaDeOro = mapearPilotosAPI(
    copa.data?.copas?.[0]?.drivers,
    categoria,
  ).sort((a, b) => a.pos - b.pos);
  const campeonatoGeneral = mapearPilotosAPI(
    campeonato.data?.drivers,
    categoria,
  ).sort((a, b) => a.pos - b.pos);

  return {
    copaDeOro,
    campeonatoGeneral:
      categoria === "tc" ? campeonatoGeneral.slice(0, 45) : campeonatoGeneral,
  };
};

const sesionesDefinicionTCPK = (): SesionTCPK[] => [
  {
    dia: "Sábado",
    hora: "10:40 - 11:10",
    nombre: "Entrenamiento 1",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "12:35 - 13:00",
    nombre: "Entrenamiento 2",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:12 - 16:22",
    nombre: "Clasificación · Grupo A",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:28 - 16:36",
    nombre: "Clasificación · Grupo B",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:42 - 16:50",
    nombre: "Clasificación · Grupo C",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "10:35",
    nombre: "Serie única",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "13:10 - 13:50",
    nombre: "Final",
    estado: "Programado",
    detalle: "Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
];

const obtenerDatosPickUp = async (
  categoria: "tcpk" | "tcppk",
  anioActual: number,
) => {
  const calendarioURL = `https://actc.org.ar/${categoria}/calendario`;
  const [calendarioHtml, posiciones] = await Promise.all([
    obtenerHTML(calendarioURL),
    obtenerPosicionesACTC(categoria, anioActual),
  ]);

  const temporadas = await cargarTemporadasACTC(
    categoria,
    calendarioHtml,
    anioActual,
  );
  const temporadaVigente = temporadas.find(
    (temporada) => temporada.anio === anioActual,
  );
  if (!temporadaVigente) {
    throw new Error(`ACTC no devolvió el calendario TCPK de ${anioActual}.`);
  }

  const hoy = fechaActualArgentina();
  const proximaCarrera = temporadaVigente.fechas.find(
    (fecha) => fecha.fechaISO >= hoy,
  );
  const temporadaFinalizada = !proximaCarrera;
  const sesiones =
    proximaCarrera?.fechaISO === "2026-12-13"
      ? sesionesDefinicionTCPK()
      : [];
  const proximaFecha: ProximaFechaTCPK | null = proximaCarrera
    ? { ...proximaCarrera, sesiones }
    : null;

  return {
    ...posiciones,
    temporadas,
    proximaFecha,
    sesiones,
    temporadaFinalizada,
  };
};

export async function GET(request: Request) {
  const categoriaSolicitada =
    new URL(request.url).searchParams
      .get("categoria")
      ?.toLowerCase()
      .trim() || "tc";

  if (!CATEGORIAS.includes(categoriaSolicitada as CategoriaACTC)) {
    return NextResponse.json(
      { ok: false, data: null, error: "Categoría ACTC no válida." },
      { status: 400 },
    );
  }

  const categoria = categoriaSolicitada as CategoriaACTC;
  const anioActual = Number(fechaActualArgentina().slice(0, 4));

  if (categoria === "tcpk" || categoria === "tcppk") {
    try {
      const data = await obtenerDatosPickUp(categoria, anioActual);
      return NextResponse.json({
        ok: true,
        data: {
          categoria,
          ...data,
          resultados: {},
          fechaActual: data.proximaFecha?.fechaNumero || null,
          proxima_fecha: data.proximaFecha?.fechaISO || null,
        },
      });
    } catch (error) {
      console.error(
        `Error al obtener los datos de ACTC para ${categoria}:`,
        error,
      );
      return NextResponse.json(
        {
          ok: false,
          data: null,
          error: `No se pudieron obtener los datos de ${categoria === "tcppk" ? "TC Pista Pick Up" : "TC Pick Up"} en ACTC.`,
        },
        { status: 502 },
      );
    }
  }

  const baseURL = `https://actc.org.ar/${categoria}`;

  try {
    const [copaHtml, campeonatoHtml, resultadosHtml, calendarioHtml] =
      await Promise.all([
        obtenerHTML(`${baseURL}/copa-de-oro.html`, true),
        obtenerHTML(`${baseURL}/campeonato.html`),
        obtenerHTML(`${baseURL}/resultados.html`),
        obtenerHTML(`${baseURL}/calendario`),
      ]);

    const textoResultados = obtenerTextoPagina(resultadosHtml);
    const textoCalendario = obtenerTextoPagina(calendarioHtml);
    const temporadas = await cargarTemporadasACTC(
      categoria,
      calendarioHtml,
      anioActual,
    );
    const hoy = fechaActualArgentina();
    const fechasDisponibles = temporadas.flatMap(
      (temporada) => temporada.fechas,
    );
    const temporadaFinalizada =
      fechasDisponibles.length > 0 &&
      !fechasDisponibles.some((fecha) => fecha.fechaISO >= hoy);

    const posicionesTC =
      categoria === "tc"
        ? await obtenerPosicionesACTC("tc", anioActual)
        : null;
    const copaDeOro =
      posicionesTC?.copaDeOro ?? parsearTablaCampeonato(copaHtml, "copa");
    const campeonatoGeneral =
      posicionesTC?.campeonatoGeneral ??
      parsearTablaCampeonato(campeonatoHtml, "general");

    console.log("ACTC Scraped:", copaDeOro);
    console.log("Filas leídas:", copaDeOro.length);

    return NextResponse.json({
      ok: true,
      data: {
        categoria,
        copaDeOro,
        campeonatoGeneral,
        resultados: parsearGanadores(resultadosHtml),
        fechaActual: extraerFecha(textoResultados),
        proximaFecha: extraerProximaFecha(textoCalendario),
        temporadas,
        temporadaFinalizada,
      },
    });
  } catch (error) {
    console.error(
      `Error al obtener los datos de ACTC para ${categoria}:`,
      error,
    );
    return NextResponse.json(
      {
        ok: false,
        data: null,
        error: "No se pudieron obtener los datos de ACTC.",
      },
      { status: 502 },
    );
  }
}
