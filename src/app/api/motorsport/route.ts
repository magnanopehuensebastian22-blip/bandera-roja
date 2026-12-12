import { load } from "cheerio";

const CATEGORIAS: Record<string, string> = {
  f1: "f1",
  motogp: "motogp",
  f2: "fia-f2",
  f3: "fiaf3",
  indycar: "indycar",
  wec: "wec",
  nascar: "nascar-cup",
  "nascar-cup": "nascar-cup",
  "formula-e": "formula-e",
  fe: "formula-e",
  wrc: "wrc",
  tc: "turismo-carretera",
  "turismo-carretera": "turismo-carretera",
  "turismo-nacional": "turismo-nacional",
  tc2000: "tc2000",
};

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

type SessionKey =
  | "practica"
  | "practica1"
  | "practica2"
  | "practica3"
  | "clasificacion"
  | "sprint"
  | "warmup"
  | "carrera";

type SessionLinks = Partial<Record<SessionKey, string>>;

const SESSION_NAMES: Record<SessionKey, string> = {
  practica: "Práctica",
  practica1: "Práctica 1",
  practica2: "Práctica 2",
  practica3: "Práctica 3",
  clasificacion: "Clasificación",
  sprint: "Sprint",
  warmup: "Warm Up",
  carrera: "Carrera",
};

const limpiarTexto = (value: string) => value.replace(/\s+/g, " ").trim();

const limpiarTextoCelda = (value: string) => {
  let texto = limpiarTexto(value);
  let duplicado = texto.match(/^(.+?)\s+\1$/i)?.[1];
  while (duplicado) {
    texto = duplicado;
    duplicado = texto.match(/^(.+?)\s+\1$/i)?.[1];
  }
  return texto;
};

const inferirSubtabla = (
  $: ReturnType<typeof load>,
  tabla: ReturnType<ReturnType<typeof load>>,
  encabezados: string[],
) => {
  const contextoAncestros = tabla
    .parents()
    .toArray()
    .map((parent) => {
      const elemento = $(parent);
      return [elemento.attr("class"), elemento.attr("id")].join(" ");
    })
    .join(" ");
  const tituloCercano = tabla
    .parents()
    .toArray()
    .map((parent) => {
      const elemento = $(parent);
      return elemento
        .children("h1, h2, h3, h4, [class*='title']")
        .first()
        .text();
    })
    .find(Boolean);
  const contexto = [
    tabla.attr("class"),
    tabla.attr("id"),
    tabla.attr("aria-label"),
    tabla.prevAll("h1, h2, h3, h4").first().text(),
    encabezados.join(" "),
    tituloCercano,
    contextoAncestros,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    /constructor|constructores|teams|team standings|escuder[ií]as|equipos/.test(
      contexto,
    )
  ) {
    return "Constructores";
  }
  return "Pilotos";
};

const parsearPosiciones = (html: string) => {
  const $ = load(html);
  return $("table")
    .toArray()
    .flatMap((table) => {
      const tabla = $(table);
      if (
        !/ms-table|standings/i.test(tabla.attr("class") || "") &&
        !/points|puntos|pts/.test(
          tabla.find("thead").text().toLowerCase(),
        )
      ) {
        return [];
      }
      const encabezados = tabla
        .find("thead th")
        .map((_, cell) => limpiarTexto($(cell).text()).toLowerCase())
        .get();
      if (encabezados.length > 0 && !encabezados.some((header) =>
        /puntos|points|pts/.test(header),
      )) {
        return [];
      }
      const indicePuntos = encabezados.findIndex((header) =>
        /puntos|points|pts/.test(header),
      );
      const indiceVictorias = encabezados.findIndex((header) =>
        /victorias|wins|victories|won/.test(header),
      );
      const subtabla = inferirSubtabla($, tabla, encabezados);

      return tabla
        .find("tbody tr")
        .toArray()
        .flatMap((row, index) => {
          const celdas = $(row).find("td");
          const posicion = Number.parseInt(
            limpiarTexto(celdas.eq(0).text()),
            10,
          );
          const nombreCelda = celdas.eq(1);
          const piloto = limpiarTexto(
            nombreCelda.find(".name-short").first().text() ||
              nombreCelda.find(".name").first().text() ||
              nombreCelda.find("a").first().text() ||
              nombreCelda.text(),
          );
          if (!piloto) return [];

          const puntos = Number.parseFloat(
            limpiarTexto(
              celdas
                .eq(indicePuntos >= 0 ? indicePuntos : celdas.length - 1)
                .text(),
            ).replace(",", "."),
          );
          const victorias =
            indiceVictorias >= 0
              ? Number.parseInt(
                  limpiarTexto(celdas.eq(indiceVictorias).text()),
                  10,
                )
              : Number.NaN;

          return [
            {
              pos: Number.isFinite(posicion) ? posicion : index + 1,
              piloto,
              equipo: limpiarTexto(
                nombreCelda.find(".team").first().text() ||
                  celdas.eq(2).find(".team").first().text(),
              ),
              puntos: Number.isFinite(puntos) ? puntos : null,
              victorias: Number.isFinite(victorias) ? victorias : null,
              subtabla,
            },
          ];
        });
    });
};

const parsearPosicionesMotoGP = (
  html: string,
  subtablaEsperada: "Pilotos" | "Constructores",
) => {
  const $ = load(html);
  return $("table")
    .toArray()
    .flatMap((table) => {
      const tabla = $(table);
      const encabezados = tabla
        .find("thead th")
        .map((_, cell) => limpiarTexto($(cell).text()).toLowerCase())
        .get();
      const contexto = [
        inferirSubtabla($, tabla, encabezados),
        tabla.prevAll("h1, h2, h3, h4").first().text(),
        tabla.parents().toArray().map((parent) => {
          const elemento = $(parent);
          return [
            elemento.attr("class"),
            elemento.attr("id"),
            elemento.attr("aria-label"),
            elemento.children("h1, h2, h3, h4").first().text(),
          ].join(" ");
        }).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      const contextoEsConstructores =
        /constructor|constructores|manufacturer|fabricante/.test(contexto);
      const encabezadoEntidad = encabezados.some((header) =>
        subtablaEsperada === "Constructores"
          ? /constructor|manufacturer|fabricante/.test(header)
          : /piloto|rider|driver/.test(header),
      );
      if (
        encabezados.length === 0 ||
        (!encabezadoEntidad &&
          contextoEsConstructores !== (subtablaEsperada === "Constructores"))
      ) {
        return [];
      }

      const indicePuntos = encabezados.findIndex((header) =>
        /puntos|points|pts/.test(header),
      );
      if (indicePuntos < 0) return [];
      const indicePosicion = encabezados.findIndex((header) =>
        /posici[oó]n|pos\.?$|rank/.test(header),
      );
      const indiceEntidad = encabezados.findIndex((header) =>
        subtablaEsperada === "Constructores"
          ? /constructor|manufacturer|fabricante/.test(header)
          : /piloto|rider|driver/.test(header),
      );
      const indiceEquipo = encabezados.findIndex((header) =>
        /equipo|team|moto|motorcycle/.test(header),
      );

      return tabla
        .find("tbody tr")
        .toArray()
        .flatMap((row, index) => {
          const celdas = $(row).find("td");
          const indiceNombre = indiceEntidad >= 0 ? indiceEntidad : 1;
          const celdaNombre = celdas.eq(indiceNombre);
          const nombre = limpiarTextoCelda(
            celdaNombre.find(".name-short").first().text() ||
              celdaNombre.find(".name").first().text() ||
              celdaNombre.find("a").first().text() ||
              celdaNombre.text(),
          );
          if (!nombre) return [];

          const posicion = Number.parseInt(
            limpiarTexto(
              celdas
                .eq(indicePosicion >= 0 ? indicePosicion : 0)
                .text(),
            ),
            10,
          );
          const puntos = Number.parseFloat(
            limpiarTexto(celdas.eq(indicePuntos).text()).replace(",", "."),
          );
          const equipo =
            indiceEquipo >= 0 && indiceEquipo !== indiceEntidad
              ? limpiarTextoCelda(celdas.eq(indiceEquipo).text())
              : limpiarTextoCelda(
                  celdaNombre.find(".team, .team-name").first().text(),
                );

          return [
            {
              pos: Number.isFinite(posicion) ? posicion : index + 1,
              piloto: nombre,
              equipo,
              puntos: Number.isFinite(puntos) ? puntos : null,
              victorias: null,
              subtabla: subtablaEsperada,
            },
          ];
        });
    });
};

const identificarSesion = (
  label: string,
  href: string,
  nascar: boolean,
): { key: SessionKey; priority: number } | null => {
  const codigo = new URL(href, "https://lat.motorsport.com")
    .searchParams.get("st")
    ?.toUpperCase();
  const texto = limpiarTexto(label).toUpperCase();
  const indicadores = [codigo, texto].filter(
    (indicator): indicator is string => Boolean(indicator),
  );
  const indicador = (pattern: RegExp) =>
    indicadores.find((candidate) => pattern.test(candidate));
  const practicaNASCAR = indicador(
    /^(?:EL|PL1|FP1|PRACTICE|PRÁCTICA|PRACTICA)$/,
  );
  const clasificacionNASCAR = indicador(
    /^(?:CL|Q|Q1|QUAL|QUALIFYING|CLASIFICACI[OÓ]N|PARRILLA)$/,
  );
  if (
    nascar &&
    practicaNASCAR
  ) {
    return { key: "practica", priority: 1 };
  }
  if (nascar && clasificacionNASCAR) {
    return {
      key: "clasificacion",
      priority: clasificacionNASCAR === "Q1" ? 2 : 1,
    };
  }
  const sesionGeneral = indicadores.find((candidate) =>
    /(?:FP|PL|PRACTICE|PRÁCTICA)\s*[123]|WARM.?UP|WUP|WU|SPRINT|^SPR$|RACE|CARRERA|^(?:Q[123]|QUAL|QUALIFYING|CLASIFICACI[OÓ]N)$/.test(
      candidate,
    ),
  );
  const general = sesionGeneral ?? "";
  const practica = general.match(/(?:FP|PL|PRACTICE|PRÁCTICA)\s*([123])/);
  if (practica) {
    return {
      key: `practica${practica[1]}` as SessionKey,
      priority: 1,
    };
  }
  if (/WARM.?UP|WUP|WU/.test(general)) return { key: "warmup", priority: 1 };
  if (/SPRINT|^SPR$/.test(general)) return { key: "sprint", priority: 1 };
  if (/RACE|CARRERA/.test(general)) return { key: "carrera", priority: 1 };
  if (/^(?:Q[123]|QUAL|QUALIFYING|CLASIFICACI[OÓ]N)$/.test(general)) {
    const stage = general.match(/^Q([123])$/)?.[1];
    return {
      key: "clasificacion",
      priority: stage ? Number(stage) : 4,
    };
  }
  return null;
};

const parsearEnlacesSesiones = (
  html: string,
  slug: string,
): SessionLinks => {
  const $ = load(html);
  const links: SessionLinks = {};
  const prioridades = new Map<SessionKey, number>();

  $(".ms-tab-menu a[href]").each((_, anchor) => {
    const href = $(anchor).attr("href");
    if (!href) return;
    const session = identificarSesion(
      $(anchor).text(),
      href,
      slug === "nascar-cup",
    );
    if (!session || session.priority <= (prioridades.get(session.key) ?? 0)) {
      return;
    }

    links[session.key] = new URL(href, "https://lat.motorsport.com").toString();
    prioridades.set(session.key, session.priority);
  });

  return links;
};

const extraerLider = (html: string) => {
  const $ = load(html);
  const fila = $("table.ms-table tbody tr").first();
  const piloto = limpiarTexto(
    fila.find("td").eq(1).find(".name-short").first().text() ||
      fila.find("td").eq(1).find(".name").first().text(),
  );
  return piloto ? `1° ${piloto}` : undefined;
};

export async function GET(request: Request) {
  const categoriaSolicitada = new URL(request.url).searchParams
    .get("categoria")
    ?.toLowerCase()
    .trim();
  const slug = categoriaSolicitada ? CATEGORIAS[categoriaSolicitada] : null;
  if (!slug) return Response.json({ ok: false, data: null });

  try {
    const headers = { "User-Agent": USER_AGENT };
    const [resultadosResponse, posicionesResponse, constructoresResponse] =
      await Promise.all([
        fetch(`https://lat.motorsport.com/${slug}/results/`, {
          headers,
          next: { revalidate: 300 },
        }).catch(() => null),
        fetch(`https://lat.motorsport.com/${slug}/standings/`, {
          headers,
          next: { revalidate: 300 },
        }).catch(() => null),
        slug === "motogp"
          ? fetch(
              "https://lat.motorsport.com/motogp/standings/?type=constructor",
              { headers, next: { revalidate: 300 } },
            ).catch(() => null)
          : Promise.resolve(null),
      ]);

    const [resultadosHtml, posicionesHtml, constructoresHtml] =
      await Promise.all([
        resultadosResponse?.ok
          ? resultadosResponse.text()
          : Promise.resolve(""),
        posicionesResponse?.ok
          ? posicionesResponse.text()
          : Promise.resolve(""),
        constructoresResponse?.ok
          ? constructoresResponse.text()
          : Promise.resolve(""),
      ]);
    const enlacesSesiones = parsearEnlacesSesiones(resultadosHtml, slug);
    const entradasSesiones = Object.entries(enlacesSesiones) as [
      SessionKey,
      string,
    ][];
    const resultadosSesiones = await Promise.all(
      entradasSesiones.map(async ([key, url]) => {
        try {
          const response = await fetch(url, {
            headers,
            next: { revalidate: 300 },
          });
          if (!response.ok) return null;
          const ganador = extraerLider(await response.text());
          return ganador ? ([key, ganador] as const) : null;
        } catch {
          return null;
        }
      }),
    );
    const ganadores = Object.fromEntries(
      resultadosSesiones.filter(
        (resultado): resultado is readonly [SessionKey, string] =>
          resultado !== null,
      ),
    ) as Partial<Record<SessionKey, string>>;
    const sesiones = Object.entries(ganadores).map(([key, ganador]) => ({
      nombre: SESSION_NAMES[key as SessionKey],
      ganador: ganador.replace(/^1\s*[°º]\s*/, "").trim(),
    }));
    const campeonatoPilotos =
      slug === "motogp"
        ? parsearPosicionesMotoGP(posicionesHtml, "Pilotos")
        : parsearPosiciones(posicionesHtml).filter(
            (fila) => fila.subtabla !== "Constructores",
          );
    const constructoresScrapeados =
      slug === "motogp"
        ? parsearPosicionesMotoGP(constructoresHtml, "Constructores")
        : [];
    const campeonatoConstructores =
      slug === "motogp"
        ? constructoresScrapeados.length > 0
          ? constructoresScrapeados
          : parsearPosicionesMotoGP(posicionesHtml, "Constructores")
        : parsearPosiciones(posicionesHtml).filter(
            (fila) => fila.subtabla === "Constructores",
          );
    const posiciones =
      slug === "motogp"
        ? [...campeonatoPilotos, ...campeonatoConstructores]
        : parsearPosiciones(posicionesHtml);
    if (
      sesiones.length === 0 &&
      campeonatoPilotos.length === 0 &&
      campeonatoConstructores.length === 0
    ) {
      return Response.json({ ok: false, data: null });
    }

    return Response.json({
      ok: true,
      data: {
        categoria: categoriaSolicitada,
        resultados: ganadores,
        sesiones,
        posiciones,
        campeonatoPilotos,
        campeonatoConstructores,
      },
    });
  } catch {
    return Response.json({ ok: false, data: null });
  }
}
