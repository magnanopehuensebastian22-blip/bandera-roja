import { load, type Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import { createClient } from "@supabase/supabase-js";
import { after, NextResponse } from "next/server";
import { actcFallbacks } from "@/data/actcFallback";

const CATEGORIAS = ["tc", "tcp", "tcm", "tcpm", "tcpk", "tcppk"] as const;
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
  category?: string | null;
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
  ganador?: string;
  lider?: string;
  poleman?: string;
  resultado?: string;
  tv: string;
};

type ProximaFechaTCPK = FechaTemporadaACTC & {
  sesiones: SesionTCPK[];
};

type DatosACTC = {
  categoria: CategoriaACTC;
  copaDeOro: FilaACTC[];
  campeonatoGeneral: FilaACTC[];
  resultados: Partial<Record<ClaveSesionACTC, string>>;
  fechaActual: string | null;
  proximaFecha: string | ProximaFechaTCPK | null;
  proxima_fecha?: string | null;
  temporadas: TemporadaACTC[];
  temporadaFinalizada: boolean;
  sesiones?: SesionTCPK[];
};

const fetchOptions: RequestInit = {
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "es-AR,es;q=0.9",
    Referer: "https://actc.org.ar/",
  },
  cache: "no-store",
};

const fetchACTC = (url: string | URL, options: RequestInit = {}) =>
  fetch(url, {
    ...options,
    signal: AbortSignal.timeout(2_500),
  });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const crearClienteSupabase = (serviceRole = false) => {
  const key = serviceRole ? supabaseServiceRoleKey : supabaseAnonKey;
  return supabaseUrl && key ? createClient(supabaseUrl, key) : null;
};

const esDatosACTC = (data: unknown, categoria: CategoriaACTC): data is DatosACTC =>
  typeof data === "object" &&
  data !== null &&
  "categoria" in data &&
  data.categoria === categoria &&
  "copaDeOro" in data &&
  Array.isArray(data.copaDeOro) &&
  "campeonatoGeneral" in data &&
  Array.isArray(data.campeonatoGeneral) &&
  "temporadas" in data &&
  Array.isArray(data.temporadas);

const leerCacheACTC = async (
  categoria: CategoriaACTC,
): Promise<DatosACTC | null> => {
  try {
    const cliente = crearClienteSupabase(Boolean(supabaseServiceRoleKey));
    if (!cliente) {
      console.error("No se pudo leer la caché ACTC: falta configurar Supabase.");
      return null;
    }

    const { data, error } = await cliente
      .from("actc_cache")
      .select("data")
      .eq("category", categoria)
      .abortSignal(AbortSignal.timeout(50))
      .maybeSingle();

    if (error) {
      console.error(`No se pudo leer la caché ACTC de ${categoria}:`, error);
      return null;
    }
    if (!data || !esDatosACTC(data.data, categoria)) return null;
    return data.data;
  } catch (error) {
    console.error(`No se pudo leer la caché ACTC de ${categoria}:`, error);
    return null;
  }
};

const guardarCacheACTC = async (data: DatosACTC) => {
  try {
    const supabaseAdmin = crearClienteSupabase(true);
    if (!supabaseAdmin) {
      console.error(
        "No se guardó la caché ACTC: falta configurar SUPABASE_SERVICE_ROLE_KEY.",
      );
      return;
    }

    const { error } = await supabaseAdmin.from("actc_cache").upsert(
      {
        category: data.categoria,
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "category" },
    );
    if (error) {
      console.error(
        `No se pudo guardar la caché ACTC de ${data.categoria}:`,
        error,
      );
    }
  } catch (error) {
    console.error(
      `No se pudo guardar la caché ACTC de ${data.categoria}:`,
      error,
    );
  }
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

const identificarCategoriaACTC = (contexto: string): CategoriaACTC | null => {
  const texto = contexto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const compacto = texto.replace(/\s+/g, "");

  if (
    compacto.includes("tcppk") ||
    texto.includes("tc pista pick up") ||
    texto.includes("tc pista pickup")
  ) {
    return "tcppk";
  }
  if (
    compacto.includes("tcpk") ||
    texto.includes("tc pick up") ||
    texto.includes("tc pickup")
  ) {
    return "tcpk";
  }
  if (compacto.includes("tcpm") || texto.includes("tc pista mouras")) {
    return "tcpm";
  }
  if (compacto.includes("tcm") || texto.includes("tc mouras")) {
    return "tcm";
  }
  if (compacto.includes("tcp") || texto.includes("tc pista")) {
    return "tcp";
  }
  if (compacto === "tc" || texto.includes("turismo carretera")) {
    return "tc";
  }
  return null;
};

const etiquetaCategoriaACTC = (categoria: CategoriaACTC) =>
  ({
    tc: "Turismo Carretera",
    tcp: "TC Pista",
    tcm: "TC Mouras",
    tcpm: "TC Pista Mouras",
    tcpk: "TC Pick Up",
    tcppk: "TC Pista Pick Up",
  })[categoria];

const parsearCronogramaACTC = (
  html: string,
  categoria: CategoriaACTC,
): SesionTCPK[] => {
  const $ = load(html);
  const sesiones: SesionTCPK[] = [];
  const clavesVistas = new Set<string>();
  const expresionHora =
    /(?:[01]?\d|2[0-3]):[0-5]\d(?:\s*[-–]\s*(?:[01]?\d|2[0-3]):[0-5]\d)?/;

  $("[data-category], [data-categoria], tr, .cronograma-item, .schedule-item")
    .toArray()
    .forEach((elemento) => {
      const fila = $(elemento);
      const textosCeldas = fila
        .find(
          "td, th, [data-session], [class*='session'], [class*='title'], [class*='name']",
        )
        .toArray()
        .map((celda) => limpiarTexto($(celda).text()))
        .filter(Boolean);
      const textoFila = limpiarTexto(fila.text());
      const contextoCategoria = [
        fila.attr("data-category"),
        fila.attr("data-categoria"),
        fila.attr("data-category-name"),
        textoFila,
      ]
        .filter(Boolean)
        .join(" ");

      if (identificarCategoriaACTC(contextoCategoria) !== categoria) return;

      const nombre =
        textosCeldas.find((texto) =>
          /entrenamiento|practica|clasificacion|serie|final/i.test(texto),
        ) ||
        textoFila.match(
          /(?:entrenamiento(?:\s+\d+)?|pr[aá]ctica(?:\s+\d+)?|clasificaci[oó]n(?:\s*[-·]?\s*grupo\s+[a-z])?|serie(?:\s+u[nñ]ica)?|final(?:\s+de\s+definici[oó]n)?)/i,
        )?.[0];
      const hora = textoFila.match(expresionHora)?.[0];
      if (!nombre || !hora) return;

      const textoNormalizado = textoFila
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const dia =
        textoNormalizado.includes("sabado")
          ? "Sábado"
          : textoNormalizado.includes("domingo")
            ? "Domingo"
            : "Fin de semana";
      const clave = `${dia}|${hora}|${nombre}`;
      if (clavesVistas.has(clave)) return;
      clavesVistas.add(clave);

      sesiones.push({
        dia,
        hora,
        nombre,
        estado: "Programado",
        detalle: `${etiquetaCategoriaACTC(categoria)} · Cronograma ACTC`,
        tv: "Canal 9 / Motorplay",
      });
    });

  return sesiones;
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

const parsearGanadores = (html: string, categoria: CategoriaACTC) => {
  const $ = load(html);
  const resultados: Partial<Record<ClaveSesionACTC, string>> = {};

  $("table")
    .toArray()
    .forEach((elementoTabla) => {
      const tabla = $(elementoTabla);
      const contexto = obtenerContextoTabla($, tabla);
      const categoriaTabla = identificarCategoriaACTC(contexto);
      if (categoriaTabla && categoriaTabla !== categoria) return;

      const sesion = encontrarSesion(contexto);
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

const agregarGanadoresACTC = (
  sesiones: SesionTCPK[],
  resultados: Partial<Record<ClaveSesionACTC, string>>,
): SesionTCPK[] =>
  sesiones.map((sesion) => {
    const clave = encontrarSesion(sesion.nombre);
    const ganador =
      sesion.ganador ||
      sesion.lider ||
      sesion.poleman ||
      (clave ? resultados[clave] : undefined);
    const nombreGanador = ganador?.replace(/^1\s*[°º]\s*/, "").trim();
    return nombreGanador
      ? { ...sesion, ganador: nombreGanador }
      : sesion;
  });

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
  const response = await fetchACTC(url, fetchOptions);
  if (esTablaCopa) {
    console.log("Status HTTP Copa:", response.status);
  }
  if (!response.ok) {
    throw new Error(
      `ACTC respondió con estado ${response.status} ${response.statusText} para ${url}.`,
    );
  }
  return response.text();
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
  const response = await fetchACTC(url, opcionesFetch);
  if (!response.ok) {
    throw new Error(
      `ACTC respondió con estado ${response.status} para el calendario ${anio}.`,
    );
  }

  const payload: RespuestaCalendarioACTC = await response.json();
  if (!payload.success || !Array.isArray(payload.data)) {
    throw new Error(`ACTC devolvió un calendario inválido para ${anio}.`);
  }
  return payload.data.filter(
    (evento) => identificarCategoriaACTC(evento.category || "") === categoria,
  );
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
  const response = await fetchACTC(url, {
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
  categoria: CategoriaACTC,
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
          ({
            tcpk: "TC Pick Up",
            tcppk: "TC Pista Pick Up",
            tcp: "TC Pista",
            tcm: "TC Mouras",
            tcpm: "TC Pista Mouras",
            tc: "Turismo Carretera",
          } satisfies Record<CategoriaACTC, string>)[categoria],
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
  if (!campeonatoGeneral.length) {
    throw new Error(`ACTC no devolvió posiciones generales para ${categoria}.`);
  }

  return {
    copaDeOro,
    campeonatoGeneral:
      categoria === "tc" ? campeonatoGeneral.slice(0, 45) : campeonatoGeneral,
  };
};

const sesionesDefinicionPickUp = (categoria: "tcpk" | "tcppk") =>
  actcFallbacks[categoria].sesiones;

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
  const sesionesCronograma = parsearCronogramaACTC(calendarioHtml, categoria);
  const sesiones =
    proximaCarrera?.fechaISO === "2026-12-13"
      ? sesionesCronograma.length
        ? sesionesCronograma
        : sesionesDefinicionPickUp(categoria)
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

const mismaAgenda = (primera: SesionTCPK[], segunda: SesionTCPK[]) =>
  primera.length > 0 &&
  primera.length === segunda.length &&
  primera.every(
    (sesion, indice) =>
      sesion.dia === segunda[indice].dia &&
      sesion.hora === segunda[indice].hora &&
      sesion.nombre === segunda[indice].nombre,
  );

const obtenerDatosRespaldo = async (
  categoria: CategoriaACTC,
): Promise<{ data: DatosACTC; cacheCorregida: boolean }> => {
  const cache = await leerCacheACTC(categoria);
  if (cache) {
    const esFechaDefinicion =
      cache.proxima_fecha === "2026-12-13" ||
      (typeof cache.proximaFecha === "object" &&
        cache.proximaFecha?.fechaISO === "2026-12-13") ||
      cache.temporadas.some((temporada) =>
        temporada.fechas.some((fecha) => fecha.fechaISO === "2026-12-13"),
      );
    const esPickUp = categoria === "tcpk" || categoria === "tcppk";
    const agendaSinCategoriaVerificable = cache.sesiones?.some(
      (sesion) =>
        identificarCategoriaACTC(`${sesion.detalle} ${sesion.nombre}`) !==
        categoria,
    );
    const agendaPickUpDuplicada =
      esPickUp &&
      esFechaDefinicion &&
      (!cache.sesiones?.length ||
        agendaSinCategoriaVerificable ||
        (categoria === "tcppk" &&
          mismaAgenda(cache.sesiones || [], actcFallbacks.tcpk.sesiones)));
    if (!agendaPickUpDuplicada) return { data: cache, cacheCorregida: false };

    const sesiones = actcFallbacks[categoria].sesiones;
    return {
      data: {
        ...cache,
        sesiones,
        proximaFecha:
          typeof cache.proximaFecha === "object" && cache.proximaFecha
            ? { ...cache.proximaFecha, sesiones }
            : cache.proximaFecha,
      },
      cacheCorregida: true,
    };
  }

  const respaldoEstatico = actcFallbacks[categoria];
  const hoy = fechaActualArgentina();
  const temporadas = respaldoEstatico.temporadas;
  const proximaCarrera = temporadas
    .flatMap((temporada) => temporada.fechas)
    .filter((fecha) => fecha.fechaISO >= hoy)
    .sort((a, b) => a.fechaISO.localeCompare(b.fechaISO))[0];
  const sesiones =
    (categoria === "tcpk" || categoria === "tcppk") &&
    proximaCarrera?.fechaISO === "2026-12-13"
      ? sesionesDefinicionPickUp(categoria)
      : [];
  const proximaFecha = proximaCarrera
    ? { ...proximaCarrera, sesiones }
    : null;

  return {
    data: {
      categoria,
      copaDeOro: respaldoEstatico.copaDeOro,
      campeonatoGeneral: respaldoEstatico.campeonatoGeneral,
      resultados: {},
      fechaActual: proximaCarrera?.fechaNumero || null,
      proximaFecha,
      proxima_fecha: proximaCarrera?.fechaISO || null,
      temporadas,
      temporadaFinalizada: !proximaCarrera,
      sesiones,
    },
    cacheCorregida: false,
  };
};

const obtenerDatosEnVivo = async (
  categoria: CategoriaACTC,
  anioActual: number,
): Promise<DatosACTC> => {
  if (categoria === "tcpk" || categoria === "tcppk") {
    const datosEnVivo = await obtenerDatosPickUp(categoria, anioActual);
    return {
      categoria,
      ...datosEnVivo,
      resultados: {},
      fechaActual: datosEnVivo.proximaFecha?.fechaNumero || null,
      proxima_fecha: datosEnVivo.proximaFecha?.fechaISO || null,
    };
  }

  const baseURL = `https://actc.org.ar/${categoria}`;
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
    categoria === "tc" ? await obtenerPosicionesACTC("tc", anioActual) : null;
  const copaDeOro =
    posicionesTC?.copaDeOro ?? parsearTablaCampeonato(copaHtml, "copa");
  const campeonatoGeneral =
    posicionesTC?.campeonatoGeneral ??
    parsearTablaCampeonato(campeonatoHtml, "general");
  if (!campeonatoGeneral.length) {
    throw new Error(
      `ACTC no devolvió posiciones generales para ${categoria}.`,
    );
  }

  console.log("ACTC Scraped:", copaDeOro);
  console.log("Filas leídas:", copaDeOro.length);

  const resultados = parsearGanadores(resultadosHtml, categoria);
  const sesiones = agregarGanadoresACTC(
    parsearCronogramaACTC(calendarioHtml, categoria),
    resultados,
  );

  return {
    categoria,
    copaDeOro,
    campeonatoGeneral,
    resultados,
    fechaActual: extraerFecha(textoResultados),
    proximaFecha: extraerProximaFecha(textoCalendario),
    temporadas,
    temporadaFinalizada,
    sesiones,
  };
};

const refrescosACTCPendientes = new Set<CategoriaACTC>();

const refrescarDatosACTC = async (
  categoria: CategoriaACTC,
  anioActual: number,
) => {
  if (refrescosACTCPendientes.has(categoria)) return;
  refrescosACTCPendientes.add(categoria);
  try {
    const data = await obtenerDatosEnVivo(categoria, anioActual);
    await guardarCacheACTC(data);
  } catch (error) {
    console.error(
      `Error al actualizar los datos ACTC de ${categoria} en segundo plano:`,
      error,
    );
  } finally {
    refrescosACTCPendientes.delete(categoria);
  }
};

export async function GET(request: Request) {
  let categoria: CategoriaACTC = "tc";
  try {
    const categoriaSolicitada =
      new URL(request.url).searchParams
        .get("categoria")
        ?.toLowerCase()
        .trim() || "tc";

    categoria = CATEGORIAS.includes(
      categoriaSolicitada as CategoriaACTC,
    )
      ? (categoriaSolicitada as CategoriaACTC)
      : "tc";
    const anioActual = Number(fechaActualArgentina().slice(0, 4));
    const { data, cacheCorregida } = await obtenerDatosRespaldo(categoria);
    after(async () => {
      if (cacheCorregida) await guardarCacheACTC(data);
      await refrescarDatosACTC(categoria, anioActual);
    });
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (error) {
    console.error(
      `Error al responder con caché ACTC para ${categoria}:`,
      error,
    );
    const respaldo = actcFallbacks[categoria];
    const sesiones =
      categoria === "tcpk" || categoria === "tcppk"
        ? respaldo.sesiones
        : [];
    return NextResponse.json(
      {
        ok: true,
        data: {
          categoria,
          copaDeOro: respaldo.copaDeOro,
          campeonatoGeneral: respaldo.campeonatoGeneral,
          resultados: {},
          fechaActual: null,
          proximaFecha: null,
          temporadas: respaldo.temporadas,
          temporadaFinalizada: false,
          sesiones,
        },
      },
      { status: 200 },
    );
  }
}
