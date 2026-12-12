import { NextResponse } from "next/server";

const ANIO_INICIAL = 2000;
const ANIO_FINAL = 2026;
const TAMANO_LOTE = 5;

type ResultadoJolpica = {
  position?: string;
  Driver?: {
    givenName?: string;
    familyName?: string;
  };
  Constructor?: {
    name?: string;
  };
};

type CarreraJolpica = {
  season?: string;
  round?: string;
  raceName?: string;
  date?: string;
  Circuit?: {
    circuitName?: string;
    Location?: {
      country?: string;
    };
  };
  Results?: ResultadoJolpica[];
};

type RespuestaJolpica = {
  MRData?: {
    RaceTable?: {
      Races?: CarreraJolpica[];
    };
  };
};

type FechaTemporadaF1 = {
  fechaNumero: string;
  fechaTexto: string;
  fechaISO: string;
  circuito: string;
  ganador: string;
};

type TemporadaF1 = {
  anio: number;
  fechas: FechaTemporadaF1[];
};

const crearTemporadasVacias = (): TemporadaF1[] =>
  Array.from(
    { length: ANIO_FINAL - ANIO_INICIAL + 1 },
    (_, indice) => ({
      anio: ANIO_FINAL - indice,
      fechas: [],
    }),
  );

const fetchResultadosTemporada = async (anio: number) => {
  const url = new URL(
    `https://api.jolpi.ca/ergast/f1/${anio}/results/1.json`,
  );
  url.searchParams.set("limit", String(100));

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0",
    },
    cache: "force-cache",
  });
  if (!response.ok) {
    throw new Error(
      `Jolpica respondió con estado ${response.status} para ${anio}.`,
    );
  }
  return (await response.json()) as RespuestaJolpica;
};

const obtenerResultados = async () => {
  const anios = Array.from(
    { length: ANIO_FINAL - ANIO_INICIAL + 1 },
    (_, indice) => ANIO_FINAL - indice,
  );
  const carreras: CarreraJolpica[] = [];
  let temporadasFallidas = 0;

  for (let indice = 0; indice < anios.length; indice += TAMANO_LOTE) {
    const lote = anios.slice(indice, indice + TAMANO_LOTE);
    const respuestas = await Promise.allSettled(
      lote.map((anio) => fetchResultadosTemporada(anio)),
    );

    respuestas.forEach((respuesta, indiceRespuesta) => {
      if (respuesta.status === "fulfilled") {
        carreras.push(
          ...(respuesta.value.MRData?.RaceTable?.Races || []),
        );
      } else {
        temporadasFallidas += 1;
        console.error(
          `No se pudieron cargar los resultados Jolpica de ${lote[indiceRespuesta]}.`,
          respuesta.reason,
        );
      }
    });
  }

  return {
    carreras,
    esParcial: temporadasFallidas > 0,
    sinResultados: temporadasFallidas === anios.length,
  };
};

const formatearFecha = (fechaISO: string) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${fechaISO}T00:00:00Z`));

const mapearCarrera = (
  carrera: CarreraJolpica,
): { anio: number; ronda: number; fecha: FechaTemporadaF1 } | null => {
  const anio = Number(carrera.season);
  const ronda = Number(carrera.round);
  const fechaISO = carrera.date;
  const ganador = carrera.Results?.find(
    (resultado) => resultado.position === "1",
  );
  const nombrePiloto = [
    ganador?.Driver?.givenName,
    ganador?.Driver?.familyName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (
    !Number.isInteger(anio) ||
    anio < ANIO_INICIAL ||
    anio > ANIO_FINAL ||
    !Number.isInteger(ronda) ||
    !fechaISO ||
    !nombrePiloto
  ) {
    return null;
  }

  const nombreGP = carrera.raceName?.trim() || "Gran Premio";
  const circuito = carrera.Circuit?.circuitName?.trim();
  const pais = carrera.Circuit?.Location?.country?.trim();
  const nombreCircuito = [
    circuito,
    pais && !circuito?.toLowerCase().includes(pais.toLowerCase())
      ? pais
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const escuderia = ganador?.Constructor?.name?.trim();

  return {
    anio,
    ronda,
    fecha: {
      fechaNumero: `Ronda ${ronda}`,
      fechaTexto: formatearFecha(fechaISO),
      fechaISO,
      circuito: nombreCircuito ? `${nombreGP} — ${nombreCircuito}` : nombreGP,
      ganador: escuderia
        ? `${nombrePiloto} (${escuderia})`
        : nombrePiloto,
    },
  };
};

export async function GET() {
  try {
    const { carreras, esParcial, sinResultados } = await obtenerResultados();
    if (sinResultados) {
      return NextResponse.json({
        ok: true,
        data: { temporadas: crearTemporadasVacias() },
        source: "fallback",
      });
    }
    const temporadas = crearTemporadasVacias();
    const temporadasPorAnio = new Map(
      temporadas.map((temporada) => [temporada.anio, temporada]),
    );

    carreras.forEach((carrera) => {
      const resultado = mapearCarrera(carrera);
      if (resultado) {
        temporadasPorAnio
          .get(resultado.anio)
          ?.fechas.push(resultado.fecha);
      }
    });

    temporadas.forEach((temporada) => {
      temporada.fechas.sort((a, b) => {
        const rondaA = Number(a.fechaNumero.replace(/\D/g, ""));
        const rondaB = Number(b.fechaNumero.replace(/\D/g, ""));
        return rondaA - rondaB;
      });
    });

    return NextResponse.json({
      ok: true,
      data: { temporadas },
      source: esParcial ? "jolpica-partial" : "jolpica",
    });
  } catch (error) {
    console.error("No se pudieron cargar las temporadas de F1 desde Jolpica:", error);
    return NextResponse.json({
      ok: true,
      data: { temporadas: crearTemporadasVacias() },
      source: "fallback",
      error:
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las temporadas desde Jolpica.",
    });
  }
}
