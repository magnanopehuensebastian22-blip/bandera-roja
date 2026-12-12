import { load } from "cheerio";
import { NextResponse } from "next/server";

type FilaTN = {
  posicion: number;
  piloto: string;
  equipo: string;
  auto: string;
  puntos: number | null;
  victorias?: number | null;
  lastre?: number | null;
};

type EventoTN = {
  fechaNumero: number | null;
  fechaTexto: string;
  fechaISO: string | null;
  circuito: string;
  lugar: string;
  ganadorClase3: string | null;
  ganadorClase2: string | null;
};

type TemporadaTN = {
  anio: number;
  fechas: {
    fechaNumero: string;
    fechaTexto: string;
    circuito: string;
    ganadorClase3: string;
    ganadorClase2: string;
  }[];
};

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const fetchOptions: RequestInit = {
  headers: {
    "User-Agent": USER_AGENT,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "es-AR,es;q=0.9,en-US;q=0.8,en;q=0.7",
  },
  cache: "no-store",
};

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const limpiarTexto = (value: string) => value.replace(/\s+/g, " ").trim();

const normalizarTexto = (value: string) =>
  limpiarTexto(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const formatearNombre = (nombre: string) => {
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

const parsearNumero = (value: string): number | null => {
  let normalizado = limpiarTexto(value).replace(/[^\d,.-]/g, "");
  if (!normalizado) return null;

  const ultimaComa = normalizado.lastIndexOf(",");
  const ultimoPunto = normalizado.lastIndexOf(".");
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    normalizado =
      ultimaComa > ultimoPunto
        ? normalizado.replace(/\./g, "").replace(",", ".")
        : normalizado.replace(/,/g, "");
  } else {
    normalizado = normalizado.replace(",", ".");
  }

  const numero = Number.parseFloat(normalizado);
  return Number.isFinite(numero) ? numero : null;
};

const parsearPosiciones = (html: string): FilaTN[] => {
  const $ = load(html);
  const filas: FilaTN[] = [];

  $("table").each((_, tablaElement) => {
    const tabla = $(tablaElement);
    const filaEncabezado = tabla.find("thead tr").first();
    const celdaEncabezado = filaEncabezado.length
      ? filaEncabezado
      : tabla.find("tr").first();
    const encabezados = celdaEncabezado
      .find("th, td")
      .map((_, celda) => normalizarTexto($(celda).text()))
      .get();
    const indicePosicion = encabezados.findIndex((texto) =>
      /^(pos|posicion|puesto)$/.test(texto),
    );
    const indicePiloto = encabezados.findIndex((texto) => /piloto/.test(texto));
    const indiceEquipo = encabezados.findIndex((texto) => /equipo|team/.test(texto));
    const indiceAuto = encabezados.findIndex((texto) =>
      /marca|modelo|auto/.test(texto),
    );
    const indicePuntos = encabezados.findIndex((texto) =>
      /puntos|points|^pts$/.test(texto),
    );
    const indiceVictorias = encabezados.findIndex((texto) =>
      /victorias|wins|victories/.test(texto),
    );
    const indiceLastre = encabezados.findIndex((texto) => /lastre|ballast/.test(texto));

    if (indicePiloto < 0 || indicePuntos < 0) return;

    const filasTabla = tabla.find("tbody tr").toArray();
    const filasSinBody = tabla.find("tr").slice(1).toArray();

    (filasTabla.length > 0 ? filasTabla : filasSinBody).forEach((fila) => {
      const celdas = $(fila).find("td");
      if (celdas.length <= Math.max(indicePiloto, indicePuntos)) return;

      const textoPosicion = celdas
        .eq(indicePosicion >= 0 ? indicePosicion : 0)
        .text()
        .replace(/[^\d]/g, "");
      const posicion = Number.parseInt(textoPosicion, 10);
      const celdaPiloto = celdas.eq(indicePiloto);
      const pilotoCrudo = limpiarTexto(
        celdaPiloto.find("strong, b, .piloto, .nombre").first().text() ||
          celdaPiloto.text(),
      );
      if (!Number.isFinite(posicion) || !pilotoCrudo) return;

      const filaResultado: FilaTN = {
        posicion,
        piloto: formatearNombre(pilotoCrudo),
        equipo:
          indiceEquipo >= 0
            ? limpiarTexto(celdas.eq(indiceEquipo).text())
            : "",
        auto:
          indiceAuto >= 0 ? limpiarTexto(celdas.eq(indiceAuto).text()) : "",
        puntos: parsearNumero(celdas.eq(indicePuntos).text()),
      };

      if (indiceVictorias >= 0) {
        filaResultado.victorias = parsearNumero(
          celdas.eq(indiceVictorias).text(),
        );
      }
      if (indiceLastre >= 0) {
        filaResultado.lastre = parsearNumero(celdas.eq(indiceLastre).text());
      }

      filas.push(filaResultado);
    });
  });

  return filas;
};

const parsearGanadorResultado = (html: string) => {
  const $ = load(html);
  const resultado = $("table")
    .toArray()
    .map((tablaElement) => {
      const tabla = $(tablaElement);
      const filaEncabezado = tabla.find("thead tr").first();
      const celdasEncabezado = filaEncabezado.length
        ? filaEncabezado.find("th, td")
        : tabla.find("tr").first().find("th, td");
      const encabezados = celdasEncabezado
        .map((_, celda) => normalizarTexto($(celda).text()))
        .get();
      const indicePuesto = encabezados.findIndex((texto) =>
        /puesto|posicion|^pos$/.test(texto),
      );
      const indicePiloto = encabezados.findIndex((texto) => /piloto/.test(texto));
      if (indicePiloto < 0) return null;

      const filas = tabla.find("tbody tr").toArray();
      const ganador = filas.find((fila) => {
        const celdas = $(fila).find("td");
        const puesto = celdas
          .eq(indicePuesto >= 0 ? indicePuesto : 0)
          .text()
          .replace(/[^\d]/g, "");
        return Number.parseInt(puesto, 10) === 1;
      });
      if (!ganador) return null;

      const celdaPiloto = $(ganador).find("td").eq(indicePiloto);
      const nombre = limpiarTexto(
        celdaPiloto.find("strong, b").first().text() || celdaPiloto.text(),
      );
      return nombre ? formatearNombre(nombre) : null;
    })
    .find(Boolean);

  return resultado || null;
};

const anioActualArgentina = () =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
    }).format(new Date()),
  );

const fechaActualArgentina = () => {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value || "";
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
};

const obtenerAnioPagina = (html: string, anioFallback: number) => {
  const texto = load(html)("title, h1, h2, h3").text();
  const coincidencia = normalizarTexto(texto).match(
    /(?:calendario|temporada|campeonato)\D{0,40}(20\d{2})/i,
  );
  return coincidencia ? Number(coincidencia[1]) : anioFallback;
};

const parsearFecha = (
  texto: string,
  anioFallback: number,
): { fechaISO: string; fechaTexto: string } | null => {
  const fechaISO = texto.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  let anio = fechaISO ? Number(fechaISO[1]) : anioFallback;
  let mes = fechaISO ? Number(fechaISO[2]) : 0;
  let dia = fechaISO ? Number(fechaISO[3]) : 0;

  if (!fechaISO) {
    const textoNormalizado = normalizarTexto(texto);
    const fechaTexto = textoNormalizado.match(
      /\b(\d{1,2})\s*(?:de\s*)?(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)(?:\s*(?:de\s*)?(20\d{2}))?\b/,
    );
    if (!fechaTexto) return null;

    dia = Number(fechaTexto[1]);
    const mesTexto = fechaTexto[2];
    mes =
      MESES.findIndex((nombreMes) => nombreMes.startsWith(mesTexto)) + 1;
    if (fechaTexto[3]) anio = Number(fechaTexto[3]);
  }

  const iso = `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
  const fechaValidada = new Date(`${iso}T00:00:00Z`);
  if (
    !mes ||
    !dia ||
    Number.isNaN(fechaValidada.getTime()) ||
    fechaValidada.toISOString().slice(0, 10) !== iso
  ) {
    return null;
  }

  return {
    fechaISO: iso,
    fechaTexto: `${dia} de ${MESES[mes - 1][0].toUpperCase()}${MESES[mes - 1].slice(1)}`,
  };
};

const extraerNumeroFecha = (texto: string) => {
  const normalizado = normalizarTexto(texto);
  const directa = normalizado.match(
    /(?:fecha|ronda)\s*(?:n(?:ro|umero)?\.?\s*)?(\d{1,2})/,
  );
  const ordinal = normalizado.match(
    /(\d{1,2})(?:\s*(?:ra|da|ta|°|º))?\s*(?:fecha|ronda)/,
  );
  const numero = Number.parseInt(directa?.[1] || ordinal?.[1] || "", 10);
  return Number.isFinite(numero) ? numero : null;
};

const leerGanadores = (
  $: ReturnType<typeof load>,
  elemento: ReturnType<ReturnType<typeof load>>,
) => {
  let ganadorClase2: string | null = null;
  let ganadorClase3: string | null = null;

  elemento.find(".ganador-item, .tn-ganador, [class*='ganador-clase']").each((_, item) => {
    const ganador = $(item);
    const contenido = normalizarTexto(ganador.text());
    const clase = normalizarTexto(
      ganador.find(".badge, [class*='clase']").first().text(),
    );
    const nombre = limpiarTexto(
      ganador.find(".ganador-nombre, .winner-name, [class*='nombre']").first()
        .text() || ganador.text().replace(/c[23]|clase [23]/i, ""),
    );
    if (!nombre) return;
    if (/\bc2\b|clase 2/.test(clase || contenido)) {
      ganadorClase2 = formatearNombre(nombre);
    } else if (/\bc3\b|clase 3/.test(clase || contenido)) {
      ganadorClase3 = formatearNombre(nombre);
    }
  });

  return { ganadorClase3, ganadorClase2 };
};

const parsearEventoCalendario = (
  $: ReturnType<typeof load>,
  elemento: ReturnType<ReturnType<typeof load>>,
  anio: number,
): EventoTN | null => {
  const fechaElemento = elemento.find(
    ".carrera-fecha-badge, [class*='fecha-calendario'], [class*='fecha-badge'], [class*='fecha-item']",
  );
  const dia = elemento.find(".fecha-dia, [class*='fecha-dia']").first().text();
  const mesAnio = elemento
    .find(".fecha-mes-anio, [class*='mes-anio']")
    .first()
    .text();
  const enlaceFecha =
    elemento
      .find("a[href*='/resultados/c2/'], a[href*='/resultados/c3/']")
      .first()
      .attr("href") || "";
  const textoFecha =
    limpiarTexto(`${dia} ${mesAnio}`) ||
    limpiarTexto(fechaElemento.text()) ||
    limpiarTexto(elemento.find("[datetime]").first().attr("datetime") || "");
  const fecha =
    parsearFecha(enlaceFecha, anio) ||
    parsearFecha(
      limpiarTexto(
        `${textoFecha} ${elemento.find("[datetime]").first().attr("datetime") || ""}`,
      ),
      anio,
    );
  if (!fecha) return null;

  const circuito = limpiarTexto(
    elemento
      .find(
        ".carrera-circuito-nombre, .tn-calendario-circuito, [class*='circuito-nombre'], [class*='nombre-circuito']",
      )
      .first()
      .text() ||
      elemento.find("h2, h3, h4, h5").first().text(),
  );
  if (!circuito) return null;

  const lugar = limpiarTexto(
    elemento
      .find(
        ".carrera-ubicacion, .tn-calendario-lugar, [class*='ubicacion'], [class*='lugar']",
      )
      .first()
      .text(),
  );
  const ganadores = leerGanadores($, elemento);

  return {
    fechaNumero: extraerNumeroFecha(elemento.text()),
    fechaTexto: fecha.fechaTexto,
    fechaISO: fecha.fechaISO,
    circuito,
    lugar,
    ...ganadores,
  };
};

const parsearCalendario = (html: string, anioFallback: number): EventoTN[] => {
  const $ = load(html);
  const anio = obtenerAnioPagina(html, anioFallback);
  const selectores = [
    ".card-carrera-historico",
    ".tn-calendario-item",
    ".tn-calendario-fecha",
    ".tn-fecha-item",
    ".fecha-calendario",
    ".calendario-fecha",
    ".calendario-item",
    ".fecha-card",
  ].join(", ");

  const eventos = $(selectores)
    .toArray()
    .map((elemento) => parsearEventoCalendario($, $(elemento), anio))
    .filter((evento): evento is EventoTN => Boolean(evento));

  const eventosUnicos = new Map<string, EventoTN>();
  eventos.forEach((evento) => {
    const clave =
      evento.fechaISO ||
      `${evento.fechaNumero || ""}-${normalizarTexto(evento.circuito)}`;
    const existente = eventosUnicos.get(clave);
    eventosUnicos.set(clave, {
      ...evento,
      circuito: existente?.circuito || evento.circuito,
      lugar: existente?.lugar || evento.lugar,
      ganadorClase3: existente?.ganadorClase3 || evento.ganadorClase3,
      ganadorClase2: existente?.ganadorClase2 || evento.ganadorClase2,
      fechaNumero: existente?.fechaNumero ?? evento.fechaNumero,
    });
  });

  return Array.from(eventosUnicos.values()).sort((a, b) =>
    (a.fechaISO || "").localeCompare(b.fechaISO || ""),
  );
};

const completarNumerosDeFecha = (eventos: EventoTN[]) =>
  eventos.map((evento, index) => ({
    ...evento,
    fechaNumero: evento.fechaNumero ?? index + 1,
  }));

const combinarCalendarios = (eventos: EventoTN[]) => {
  const unicos = new Map<string, EventoTN>();
  eventos.forEach((evento) => {
    const clave =
      evento.fechaISO ||
      `${evento.fechaNumero || ""}-${normalizarTexto(evento.circuito)}`;
    const existente = unicos.get(clave);
    unicos.set(clave, {
      ...evento,
      circuito: existente?.circuito || evento.circuito,
      lugar: existente?.lugar || evento.lugar,
      ganadorClase3: existente?.ganadorClase3 || evento.ganadorClase3,
      ganadorClase2: existente?.ganadorClase2 || evento.ganadorClase2,
      fechaNumero: existente?.fechaNumero ?? evento.fechaNumero,
    });
  });

  return Array.from(unicos.values()).sort((a, b) =>
    (a.fechaISO || "").localeCompare(b.fechaISO || ""),
  );
};

const obtenerHTML = async (url: string) => {
  const response = await fetch(url, fetchOptions);
  if (!response.ok) {
    throw new Error(`APAT respondió ${response.status} para ${url}.`);
  }
  return response.text();
};

const resultadoCumplido = (resultado: PromiseSettledResult<string>) =>
  resultado.status === "fulfilled" ? resultado.value : "";

const extraerAniosHistoricos = (html: string, anioActual: number) => {
  const $ = load(html);
  const anios = new Set<number>();
  $("#selectorAnio option").each((_, option) => {
    const anio = Number.parseInt($(option).attr("value") || "", 10);
    if (Number.isInteger(anio) && anio >= 1900 && anio <= anioActual + 1) {
      anios.add(anio);
    }
  });
  $("a[href*='/resultados/historico/']").each((_, link) => {
    const coincidencia = $(link)
      .attr("href")
      ?.match(/\/resultados\/historico\/(20\d{2})/);
    if (coincidencia) anios.add(Number(coincidencia[1]));
  });

  if (anios.size === 0) {
    anios.add(obtenerAnioPagina(html, anioActual));
  }

  return Array.from(anios).sort((a, b) => b - a);
};

const cargarPaginasHistoricas = async (
  htmlActual: string,
  anioActual: number,
): Promise<{ anio: number; html: string }[]> => {
  const anios = extraerAniosHistoricos(htmlActual, anioActual);
  const anioDePagina = obtenerAnioPagina(htmlActual, anioActual);
  const paginas = new Map<number, string>();
  if (htmlActual) paginas.set(anioDePagina, htmlActual);

  const pendientes = anios.filter((anio) => !paginas.has(anio));
  for (let indice = 0; indice < pendientes.length; indice += 5) {
    const lote = pendientes.slice(indice, indice + 5);
    const resultados = await Promise.allSettled(
      lote.map(async (anio) => ({
        anio,
        html: await obtenerHTML(
          `https://apat.org.ar/resultados/historico/${anio}`,
        ),
      })),
    );
    resultados.forEach((resultado, indiceResultado) => {
      if (resultado.status === "fulfilled") {
        paginas.set(resultado.value.anio, resultado.value.html);
      } else {
        console.error(
          `No se pudo cargar el historial APAT de ${lote[indiceResultado]}.`,
          resultado.reason,
        );
      }
    });
  }

  return Array.from(paginas, ([anio, html]) => ({ anio, html })).sort(
    (a, b) => b.anio - a.anio,
  );
};

const agruparTemporadas = (eventos: EventoTN[]): TemporadaTN[] => {
  const grupos = new Map<number, EventoTN[]>();
  combinarCalendarios(eventos).forEach((evento) => {
    if (!evento.fechaISO) return;
    const anio = Number(evento.fechaISO.slice(0, 4));
    if (!Number.isInteger(anio)) return;
    const fechas = grupos.get(anio) || [];
    fechas.push(evento);
    grupos.set(anio, fechas);
  });

  return Array.from(grupos, ([anio, fechas]) => ({
    anio,
    fechas: completarNumerosDeFecha(fechas).map((fecha) => ({
      fechaNumero: String(fecha.fechaNumero),
      fechaTexto: fecha.fechaTexto,
      circuito: [fecha.circuito, fecha.lugar].filter(Boolean).join(", "),
      ganadorClase3: fecha.ganadorClase3 || "",
      ganadorClase2: fecha.ganadorClase2 || "",
    })),
  })).sort((a, b) => b.anio - a.anio);
};

export async function GET() {
  const anioActual = anioActualArgentina();
  const hoy = fechaActualArgentina();
  const urlsSolicitadas = [
    "https://apat.org.ar/posiciones/3",
    "https://apat.org.ar/posiciones/2",
    "https://apat.org.ar/calendario",
  ];

  try {
    const [clase3Inicial, clase2Inicial, calendarioInicial] =
      await Promise.allSettled(urlsSolicitadas.map(obtenerHTML));
    const htmlClase3Inicial = resultadoCumplido(clase3Inicial);
    const htmlClase2Inicial = resultadoCumplido(clase2Inicial);
    const htmlCalendarioInicial = resultadoCumplido(calendarioInicial);
    const posicionesClase3Inicial = parsearPosiciones(htmlClase3Inicial);
    const posicionesClase2Inicial = parsearPosiciones(htmlClase2Inicial);
    const calendarioInicialParseado = parsearCalendario(
      htmlCalendarioInicial,
      anioActual,
    );

    const [
      clase3Respaldo,
      clase2Respaldo,
      paginaPrincipal,
      calendarioCampeonato,
      historialResultados,
    ] = await Promise.allSettled([
      posicionesClase3Inicial.length > 0
        ? Promise.resolve(htmlClase3Inicial)
        : obtenerHTML("https://apat.org.ar/campeonato/ranking/c3"),
      posicionesClase2Inicial.length > 0
        ? Promise.resolve(htmlClase2Inicial)
        : obtenerHTML("https://apat.org.ar/campeonato/ranking/c2"),
      obtenerHTML("https://apat.org.ar/"),
      obtenerHTML("https://apat.org.ar/campeonato/calendario"),
      obtenerHTML("https://apat.org.ar/resultados/historico"),
    ]);

    const campeonatoClase3 =
      posicionesClase3Inicial.length > 0
        ? posicionesClase3Inicial
        : parsearPosiciones(resultadoCumplido(clase3Respaldo));
    const campeonatoClase2 =
      posicionesClase2Inicial.length > 0
        ? posicionesClase2Inicial
        : parsearPosiciones(resultadoCumplido(clase2Respaldo));
    const calendarioPrincipal = parsearCalendario(
      resultadoCumplido(paginaPrincipal),
      anioActual,
    );
    const calendarioCampeonatoParseado = parsearCalendario(
      resultadoCumplido(calendarioCampeonato),
      anioActual,
    );
    const paginasHistoricas = await cargarPaginasHistoricas(
      resultadoCumplido(historialResultados),
      anioActual,
    );
    let eventosHistoricos = paginasHistoricas.flatMap(({ anio, html }) =>
      parsearCalendario(html, anio).filter((evento) =>
        evento.fechaISO?.startsWith(String(anio)),
      ),
    );
    let historialCalendario = eventosHistoricos.filter((evento) =>
      evento.fechaISO?.startsWith(String(anioActual)),
    );
    const ultimaFechaSinGanadores = historialCalendario
      .slice()
      .sort((a, b) => (b.fechaISO || "").localeCompare(a.fechaISO || ""))
      .find((evento) => !evento.ganadorClase2 || !evento.ganadorClase3);

    if (ultimaFechaSinGanadores?.fechaISO) {
      const [resultadoClase2, resultadoClase3] = await Promise.allSettled([
        ultimaFechaSinGanadores.ganadorClase2
          ? Promise.resolve("")
          : obtenerHTML(
              `https://apat.org.ar/resultados/c2/${ultimaFechaSinGanadores.fechaISO}`,
            ),
        ultimaFechaSinGanadores.ganadorClase3
          ? Promise.resolve("")
          : obtenerHTML(
              `https://apat.org.ar/resultados/c3/${ultimaFechaSinGanadores.fechaISO}`,
            ),
      ]);
      const ganadorClase2 = parsearGanadorResultado(
        resultadoCumplido(resultadoClase2),
      );
      const ganadorClase3 = parsearGanadorResultado(
        resultadoCumplido(resultadoClase3),
      );
      historialCalendario = historialCalendario.map((evento) =>
        evento.fechaISO === ultimaFechaSinGanadores.fechaISO
          ? {
              ...evento,
              ganadorClase2: evento.ganadorClase2 || ganadorClase2,
              ganadorClase3: evento.ganadorClase3 || ganadorClase3,
            }
          : evento,
      );
      eventosHistoricos = eventosHistoricos.map((evento) =>
        evento.fechaISO === ultimaFechaSinGanadores.fechaISO
          ? {
              ...evento,
              ganadorClase2: evento.ganadorClase2 || ganadorClase2,
              ganadorClase3: evento.ganadorClase3 || ganadorClase3,
            }
          : evento,
      );
    }

    const calendarioPreferido = [
      ...calendarioInicialParseado,
      ...calendarioCampeonatoParseado,
      ...calendarioPrincipal,
    ];
    const aniosPreferidos = new Set(
      calendarioPreferido
        .map((evento) => evento.fechaISO?.slice(0, 4))
        .filter((anio): anio is string => Boolean(anio)),
    );
    const calendarioCandidato =
      calendarioPreferido.length > 0
        ? [...calendarioPreferido, ...historialCalendario].filter(
            (evento) =>
              !evento.fechaISO ||
              aniosPreferidos.size === 0 ||
              aniosPreferidos.has(evento.fechaISO.slice(0, 4)),
          )
        : historialCalendario.length > 0
          ? historialCalendario
          : calendarioInicialParseado;
    const calendario = completarNumerosDeFecha(
      combinarCalendarios(calendarioCandidato),
    );
    const temporadas = agruparTemporadas([
      ...eventosHistoricos,
      ...calendarioPreferido,
    ]);
    const proximaFecha =
      calendario.find((evento) => evento.fechaISO && evento.fechaISO >= hoy) ||
      null;
    const temporadaFinalizada =
      calendario.length > 0 &&
      calendario.every(
        (evento) => Boolean(evento.fechaISO) && evento.fechaISO! < hoy,
      );

    if (campeonatoClase3.length === 0 && campeonatoClase2.length === 0) {
      throw new Error("APAT no devolvió posiciones para ninguna clase.");
    }
    if (campeonatoClase3.length === 0 || campeonatoClase2.length === 0) {
      console.error("APAT devolvió posiciones incompletas para Turismo Nacional.");
    }
    if (calendario.length === 0) {
      console.warn("APAT no publicó fechas del calendario del Turismo Nacional.");
    }

    return NextResponse.json({
      ok: true,
      data: {
        campeonatoClase3,
        campeonatoClase2,
        calendario,
        proximaFecha,
        temporadas,
        temporadaFinalizada,
      },
    });
  } catch (error) {
    console.error("Error al obtener los datos de Turismo Nacional desde APAT:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "No se pudieron obtener los datos del Turismo Nacional.",
      },
      { status: 502 },
    );
  }
}
