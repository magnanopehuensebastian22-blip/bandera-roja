import type {
  FeederRace,
  FeederSeriesData,
  FeederSeriesId,
} from "@/lib/feeder-series";

type UnknownRecord = Record<string, unknown>;

const esObjeto = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const SERIES: {
  id: FeederSeriesId;
}[] = [{ id: "f2" }, { id: "f3" }];

const obtenerCalendario = async (
  id: FeederSeriesId,
  season: string,
): Promise<{ races: FeederRace[]; error?: string }> => {
  try {
    const response = await fetch(
      `https://raw.githubusercontent.com/sportstimes/f1/main/_db/${id}/${season}.json`,
      { cache: "no-store", signal: AbortSignal.timeout(12_000) },
    );
    if (!response.ok) {
      throw new Error(`Sportstimes respondió con estado ${response.status}.`);
    }

    const payload: unknown = await response.json();
    if (!esObjeto(payload) || !Array.isArray(payload.races)) {
      throw new Error("Sportstimes devolvió un calendario inválido.");
    }

    const races = payload.races.flatMap((entry, index): FeederRace[] => {
      if (!esObjeto(entry) || typeof entry.name !== "string") return [];
      const sessions: FeederRace["sessions"] = {};
      if (esObjeto(entry.sessions)) {
        for (const key of ["practice", "qualifying", "sprint", "feature"] as const) {
          const date = entry.sessions[key];
          if (typeof date === "string" && !Number.isNaN(Date.parse(date))) {
            sessions[key] = date;
          }
        }
      }
      return [
        {
          name: entry.name,
          location:
            typeof entry.location === "string" ? entry.location : entry.name,
          round:
            typeof entry.round === "number" && Number.isFinite(entry.round)
              ? entry.round
              : index + 1,
          sessions,
        },
      ];
    });

    if (races.length === 0) {
      throw new Error("Sportstimes no devolvió carreras válidas.");
    }
    return { races };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error desconocido al cargar el calendario.";
    return { races: [], error: message };
  }
};

export async function GET(request: Request) {
  const season =
    new URL(request.url).searchParams.get("season") ??
    String(new Date().getFullYear());
  if (!/^\d{4}$/.test(season)) {
    return Response.json({ error: "La temporada debe tener formato YYYY." }, { status: 400 });
  }

  const series: FeederSeriesData[] = await Promise.all(
    SERIES.map(async ({ id }) => {
      const calendarResult = await obtenerCalendario(id, season);
      return {
        id,
        races: calendarResult.races,
        errors: calendarResult.error
          ? [`Calendario ${id.toUpperCase()}: ${calendarResult.error}`]
          : [],
      };
    }),
  );

  return Response.json({ season, series });
}
