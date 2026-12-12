"use client";

import { useEffect, useState } from "react";
import CategoriaCard from "../components/CategoriaCard";
import Header from "../components/Header";
import type {
  Categoria,
  EventoCalendarioTN,
  PilotoCampeonato,
  Sesion,
  TemporadaCategoria,
} from "../data/categorias";
import {
  campeonesFormula2,
  campeonesFormula3,
  plantelFormula2,
  plantelFormula3,
} from "../data/formulaFeeder";
import { campeonesIndyCar } from "../data/indyCar";
import { campeonesPilotos } from "../data/historialF1";
import { campeonesTC } from "../data/historialTC";
import { historialTNClase2, historialTNClase3 } from "../data/historialTN";
import { campeonesTCPK } from "../data/historialTCPK";
import { campeonesTCPPK } from "../data/historialTCPPK";
import { campeonesTC2000 } from "../data/historialTC2000";
import {
  campeonesFormulaE,
  campeonesMoto2,
  campeonesMoto3,
  campeonesMotoGP,
  campeonesNASCARCup,
  campeonesWEC,
} from "../data/internationalChampions";
import { campeonesWRC } from "../data/wrc";
import HistorialCategoria from "../components/HistorialCategoria";
import type {
  FeederRace,
  FeederSeriesData,
  FeederSeriesResponse,
  FeederSessionKey,
} from "@/lib/feeder-series";
import { supabase } from "@/lib/supabase";

type CategoriaConRelaciones = Omit<Categoria, "sesiones" | "campeonato"> & {
  sesiones: (Sesion & { orden: number })[] | null;
  campeonatos: FilaCampeonatoCategoria[] | null;
};

type FilaCampeonatoCategoria = {
  categoria_id: number | string;
  pos: number | string;
  piloto: string;
  equipo?: string | null;
  puntos?: number | string | null;
  pts?: number | string | null;
  victorias?: number | string | null;
  subtabla?: string | null;
};

type CampeonatoSupabase = FilaCampeonatoCategoria;

const esCategoriaF1 = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return (
    String(categoria.id).toLowerCase() === "f1" ||
    String(categoria.id) === "10" ||
    nombre.includes("formula 1") ||
    nombre === "f1"
  );
};

const esCategoriaFormulaFeeder = (
  categoria: Pick<Categoria, "id" | "nombre">,
) => {
  const id = String(categoria.id).toLowerCase();
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return (
    ["f2", "f3"].includes(id) ||
    nombre === "formula 2" ||
    nombre === "formula 3"
  );
};

const esCategoriaIndyCar = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return String(categoria.id) === "5" || nombre.includes("indycar");
};

const esCategoriaSeriesInternacionales = (
  categoria: Pick<Categoria, "id" | "nombre">,
) => {
  const id = Number(categoria.id);
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return (
    [6, 7, 8, 9].includes(id) ||
    nombre.includes("motogp") ||
    nombre.includes("nascar") ||
    nombre.includes("wec") ||
    nombre.includes("endurance") ||
    nombre.includes("formula e") ||
    id === 11 ||
    nombre.includes("wrc") ||
    nombre.includes("rally")
  );
};

const obtenerClaveCategoria = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const id = String(categoria.id).toLowerCase();

  if (esCategoriaF1(categoria)) return "formula-1";
  if (esCategoriaTCPPK(categoria)) return "turismo-carretera-pista-pick-up";
  if (esCategoriaTCPK(categoria)) return "turismo-carretera-pick-up";
  if (esCategoriaTC2000(categoria)) return "tc2000";
  if (
    id === "1" ||
    id === "tc" ||
    nombre === "tc" ||
    nombre.includes("turismo carretera")
  ) {
    return "turismo-carretera";
  }
  if (
    id === "tn" ||
    id === "2" ||
    nombre === "tn" ||
    nombre.includes("turismo nacional")
  ) {
    return "turismo-nacional";
  }
  if (nombre.includes("moto2")) return "internacional-moto2";
  if (nombre.includes("moto3")) return "internacional-moto3";
  if (esCategoriaFormulaFeeder(categoria) || ["3", "4"].includes(id)) {
    return id === "f2" || id === "3" || nombre.includes("2")
      ? "formula-2"
      : "formula-3";
  }
  if (esCategoriaIndyCar(categoria)) return "indycar";
  if (esCategoriaSeriesInternacionales(categoria)) {
    if (nombre.includes("motogp")) return "internacional-motogp";
    if (nombre.includes("nascar")) return "internacional-nascar";
    if (nombre.includes("wec") || nombre.includes("endurance")) {
      return "internacional-wec";
    }
    if (nombre.includes("formula e")) return "internacional-formula-e";
    if (
      Number(categoria.id) === 11 ||
      nombre.includes("wrc") ||
      nombre.includes("rally")
    ) {
      return "internacional-wrc";
    }
    return `internacional-${Number(categoria.id) || nombre}`;
  }
  return `categoria-${id}`;
};

const normalizarFechaCategoria = (valor?: string | null) => {
  if (!valor) return null;
  const fecha = valor.trim().match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/)?.[1];
  if (!fecha) return null;

  const fechaUTC = new Date(`${fecha}T00:00:00Z`);
  if (
    Number.isNaN(fechaUTC.getTime()) ||
    fechaUTC.toISOString().slice(0, 10) !== fecha ||
    (valor.includes("T") && Number.isNaN(Date.parse(valor)))
  ) {
    return null;
  }
  return fecha;
};

const obtenerFinDeFechaCategoria = (valor?: string | null, ahora?: Date) => {
  if (!valor) return null;
  const fechaISO = normalizarFechaCategoria(valor);
  if (fechaISO) {
    const [, anio, mes, dia] = fechaISO.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
    return new Date(Number(anio), Number(mes) - 1, Number(dia) + 1).getTime();
  }

  const coincidencia = valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/(\d{1,2})\s*(?:de\s*)?([a-z]+)\s*$/);
  if (!coincidencia) return null;

  const meses: Record<string, number> = {
    jan: 0,
    january: 0,
    ene: 0,
    enero: 0,
    feb: 1,
    february: 1,
    febrero: 1,
    mar: 2,
    march: 2,
    marzo: 2,
    apr: 3,
    april: 3,
    abr: 3,
    abril: 3,
    may: 4,
    mayo: 4,
    jun: 5,
    june: 5,
    junio: 5,
    jul: 6,
    july: 6,
    julio: 6,
    aug: 7,
    august: 7,
    ago: 7,
    agosto: 7,
    sep: 8,
    sept: 8,
    september: 8,
    set: 8,
    septiembre: 8,
    oct: 9,
    october: 9,
    octubre: 9,
    nov: 10,
    november: 10,
    noviembre: 10,
    dec: 11,
    december: 11,
    dic: 11,
    diciembre: 11,
  };
  const dia = Number(coincidencia[1]);
  const mes = meses[coincidencia[2]];
  if (!ahora || mes === undefined || dia < 1 || dia > 31) return null;

  const fechaEvento = new Date(ahora.getFullYear(), mes, dia);
  if (
    fechaEvento.getFullYear() !== ahora.getFullYear() ||
    fechaEvento.getMonth() !== mes ||
    fechaEvento.getDate() !== dia
  ) {
    return null;
  }
  return new Date(ahora.getFullYear(), mes, dia + 1).getTime();
};

const esCategoriaNacional = (
  categoria: Pick<Categoria, "id" | "tipo" | "nombre">,
) => {
  const tipo = String(categoria.tipo ?? "").toLowerCase();
  const id = String(categoria.id ?? "").toLowerCase();
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return (
    ["nacional", "nacionales"].includes(tipo) ||
    ["1", "2", "tc", "tn"].includes(id) ||
    Boolean(obtenerSlugCategoriaACTC(categoria)) ||
    esCategoriaTCPK(categoria) ||
    esCategoriaTCPPK(categoria) ||
    esCategoriaTC2000(categoria) ||
    nombre === "tc" ||
    nombre === "tn" ||
    nombre.includes("turismo carretera") ||
    nombre.includes("turismo nacional") ||
    nombre.includes("tc2000")
  );
};

const tieneFechaNacionalVencida = (categoria: Categoria, ahora?: Date) => {
  if (!ahora) return false;
  const finDeFecha = obtenerFinDeFechaCategoria(categoria.proxima_fecha, ahora);
  return Boolean(
    esCategoriaNacional(categoria) &&
    finDeFecha !== null &&
    ahora.getTime() - finDeFecha > 24 * 60 * 60 * 1000,
  );
};

const crearCategoriaWRC = (
  source?: Categoria,
  proximoEvento?: WRCSeasonEvent,
): Categoria => {
  const fechaEvento = normalizarFechaCategoria(proximoEvento?.dateEvent);
  if (proximoEvento && fechaEvento) {
    const hoy = fechaArgentinaActual();
    if (hoy && fechaEvento >= hoy) {
      return {
        ...source,
        id: source?.id ?? 11,
        nombre: source?.nombre || "WRC (Mundial de Rally)",
        tipo: source?.tipo || "Internacionales",
        bandera: source?.bandera || "🏁",
        evento: proximoEvento.strEvent || "Próximo Rally",
        fecha: `Temporada ${fechaEvento.slice(0, 4)}`,
        fecha_actual: formatearFechaFinDeSemana([fechaEvento]),
        proxima_fecha: fechaEvento,
        temporadaFinalizada: false,
        sesiones: [
          {
            dia: new Intl.DateTimeFormat("es-AR", {
              timeZone: "America/Argentina/Buenos_Aires",
              weekday: "short",
            })
              .format(new Date(`${fechaEvento}T12:00:00Z`))
              .replace(/\.$/, ""),
            hora: "A confirmar",
            nombre: "Rally",
            estado: "Próximo",
            detalle: "-",
            tv: "A confirmar",
          },
        ],
        campeonato: source?.campeonato || [],
        historial: campeonesWRC,
      };
    }
  }

  return {
    ...source,
    id: source?.id ?? 11,
    nombre: source?.nombre || "WRC (Mundial de Rally)",
    tipo: source?.tipo || "Internacionales",
    bandera: source?.bandera || "🏁",
    evento: "Temporada Finalizada (Italia)",
    fecha: source?.fecha || "Temporada 2026",
    fecha_actual: "Finalizado",
    proxima_fecha: "2026-10-18",
    temporadaFinalizada: true,
    sesiones: source?.sesiones || [],
    campeonato: source?.campeonato || [],
    historial: campeonesWRC,
  };
};

const prioridadCategoria = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const nombre = String(categoria.nombre ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (esCategoriaF1(categoria)) return 1;
  if (nombre.includes("turismo carretera") || nombre === "tc") return 2;
  if (nombre.includes("turismo nacional") || nombre === "tn") return 3;
  if (nombre.includes("motogp") || String(categoria.id) === "6") return 4;
  return 5;
};

const ordenarCategoriasProximas = (categorias: Categoria[]) => {
  const conFecha: { categoria: Categoria; fecha: string }[] = [];
  const sinFecha: Categoria[] = [];

  categorias.forEach((categoria) => {
    const fecha = normalizarFechaCategoria(categoria.proxima_fecha);
    if (fecha) conFecha.push({ categoria, fecha });
    else sinFecha.push(categoria);
  });
  conFecha.sort((a, b) => a.fecha.localeCompare(b.fecha));

  const grupos: (typeof conFecha)[] = [];
  for (const item of conFecha) {
    const grupoActual = grupos[grupos.length - 1];
    const fechaBase = grupoActual?.[0]?.fecha;
    const diasDesdeBase = fechaBase
      ? (Date.parse(`${item.fecha}T00:00:00Z`) -
          Date.parse(`${fechaBase}T00:00:00Z`)) /
        (24 * 60 * 60 * 1000)
      : Number.POSITIVE_INFINITY;

    if (!grupoActual || diasDesdeBase > 3) {
      grupos.push([item]);
    } else {
      grupoActual.push(item);
    }
  }

  return [
    ...grupos.flatMap((grupo) =>
      grupo
        .sort(
          (a, b) =>
            prioridadCategoria(a.categoria) - prioridadCategoria(b.categoria) ||
            a.fecha.localeCompare(b.fecha),
        )
        .map(({ categoria }) => categoria),
    ),
    ...sinFecha,
  ];
};

const tieneSesionPendiente = (categoria: Categoria) =>
  (categoria.sesiones || []).some((sesion) => {
    const estado = sesion.estado
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return [
      "proxim",
      "pendient",
      "vivo",
      "live",
      "scheduled",
      "programad",
    ].some((estadoActivo) => estado.includes(estadoActivo));
  });

type IndyCarEvent = {
  id: string;
  name: string;
  date: string;
  status?: {
    type?: {
      completed?: boolean;
      name?: string;
      state?: string;
    };
  };
  competitions?: {
    id?: string;
    date?: string;
    startDate?: string;
    status?: {
      type?: {
        completed?: boolean;
        name?: string;
        state?: string;
      };
    };
    competitors?: {
      winner?: boolean;
      order?: number | string;
      athlete?: { displayName?: string };
    }[];
  }[];
};

type IndyCarScoreboard = {
  leagues?: { season?: { year?: number } }[];
  events?: IndyCarEvent[];
};

type SessionCalendarRace = {
  name: string;
  location?: string;
  round?: number;
  date?: string;
  sessions?: Record<string, string | undefined>;
  fallbackSessions?: Sesion[];
  winner?: string;
  status?: string;
};

type SessionCalendarResponse = {
  races?: SessionCalendarRace[];
};

type WRCSeasonEvent = {
  idEvent?: string;
  strEvent?: string;
  dateEvent?: string;
};

type WRCSeasonResponse = {
  events?: WRCSeasonEvent[] | null;
};

type SessionDefinition = {
  key: string;
  nombre: string;
};

type InternationalSeriesConfig = {
  id: number;
  nombre: string;
  bandera: string;
  tv: string;
  mainSession: string;
  sessions: SessionDefinition[];
  historial: Categoria["historial"];
};

type ApiSession = {
  date?: string;
  time?: string;
};

type MotorsportData = {
  categoria: string;
  resultados: Partial<
    Record<
      | "practica1"
      | "practica"
      | "practica2"
      | "practica3"
      | "clasificacion"
      | "sprint"
      | "warmup"
      | "carrera",
      string
    >
  >;
  sesiones: { nombre: string; ganador: string }[];
  posiciones: {
    pos: number;
    piloto: string;
    equipo: string;
    puntos: number | null;
    victorias: number | null;
    subtabla?: string;
  }[];
  campeonatoPilotos: MotorsportData["posiciones"];
  campeonatoConstructores: MotorsportData["posiciones"];
};

type MotorsportResponse = {
  ok: boolean;
  data: MotorsportData | null;
};

type F1TemporadasResponse = {
  ok: boolean;
  data: {
    temporadas: TemporadaCategoria[];
  } | null;
};

type ActcSessionKey =
  | "entrenamientos"
  | "clasificacion"
  | "serie1"
  | "serie2"
  | "serie3"
  | "final";

type ActcStandingRow = {
  pos: number;
  piloto: string;
  equipo: string;
  pg: number;
  puntos: number | null;
};

type ActcData = {
  categoria: "tc" | "tcp" | "tcm" | "tcpm" | "tcpk" | "tcppk";
  copaDeOro: ActcStandingRow[];
  campeonatoGeneral: ActcStandingRow[];
  resultados: Partial<Record<ActcSessionKey, string>>;
  fechaActual: string | null;
  proximaFecha:
    | string
    | {
        fechaNumero: string;
        fechaTexto: string;
        fechaISO: string;
        circuito: string;
        ganador: string;
        sesiones: Sesion[];
      }
    | null;
  sesiones?: Sesion[];
  temporadas: TemporadaCategoria[];
  temporadaFinalizada: boolean;
  proxima_fecha?: string | null;
};

type ActcResponse = {
  ok: boolean;
  data: ActcData | null;
};

type TNStandingRow = {
  posicion: number;
  piloto: string;
  equipo: string;
  auto: string;
  puntos: number | null;
  victorias?: number | null;
  lastre?: number | null;
};

type TNData = {
  campeonatoClase3: TNStandingRow[];
  campeonatoClase2: TNStandingRow[];
  calendario: EventoCalendarioTN[];
  proximaFecha: EventoCalendarioTN | null;
  temporadas: TemporadaCategoria[];
  temporadaFinalizada: boolean;
};

type TNResponse = {
  ok: boolean;
  data: TNData | null;
  error?: string;
};

type TC2000Data = {
  campeonato: PilotoCampeonato[];
  temporadas: TemporadaCategoria[];
  proxima_fecha?: string | null;
  proximaFecha: {
    fechaNumero: string;
    fechaTexto: string;
    fechaISO: string;
    circuito: string;
    ganador: string;
  } | null;
  sesiones: Sesion[];
  temporadaFinalizada: boolean;
};

type TC2000Response = {
  ok: boolean;
  data: TC2000Data | null;
};

const sesionesPickUpRespaldo: Sesion[] = [
  {
    dia: "Sábado",
    hora: "11:15 - 11:45",
    nombre: "Entrenamiento 1",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "12:35 - 13:00",
    nombre: "Entrenamiento 2",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:12 - 16:22",
    nombre: "Clasificación · Grupo A",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:28 - 16:36",
    nombre: "Clasificación · Grupo B",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "16:42 - 16:50",
    nombre: "Clasificación · Grupo C",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "10:35",
    nombre: "Serie única",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "13:10 - 13:50",
    nombre: "Final de definición",
    estado: "Programado",
    detalle: "TC Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
];

const sesionesPistaPickUpRespaldo: Sesion[] = [
  {
    dia: "Sábado",
    hora: "10:40 - 11:10",
    nombre: "Entrenamiento 1",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "12:00 - 12:25",
    nombre: "Entrenamiento 2",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "15:00 - 15:10",
    nombre: "Clasificación · Grupo A",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "15:16 - 15:24",
    nombre: "Clasificación · Grupo B",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Sábado",
    hora: "15:30 - 15:38",
    nombre: "Clasificación · Grupo C",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "09:30",
    nombre: "Serie única",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
  {
    dia: "Domingo",
    hora: "12:20 - 13:00",
    nombre: "Final de definición",
    estado: "Programado",
    detalle: "TC Pista Pick Up · Fecha 11 · La Plata",
    tv: "Canal 9 / Motorplay",
  },
];

const sonMismasSesiones = (primera: Sesion[], segunda: Sesion[]) =>
  primera.length > 0 &&
  primera.length === segunda.length &&
  primera.every(
    (sesion, indice) =>
      sesion.dia === segunda[indice].dia &&
      sesion.hora === segunda[indice].hora &&
      sesion.nombre === segunda[indice].nombre,
  );

const sesionesTC2000Respaldo: Sesion[] = [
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

const obtenerSlugMotorsport = (categoria: Pick<Categoria, "id" | "nombre">) => {
  if (esCategoriaF1(categoria)) return "f1";
  if (esCategoriaIndyCar(categoria)) return "indycar";

  const id = Number(categoria.id);
  const nombre = normalizarNombreSesion(categoria.nombre);
  if (id === 7 || nombre.includes("nascar")) return "nascar";
  if (id === 3 || nombre.includes("formula 2")) return "f2";
  if (id === 4 || nombre.includes("formula 3")) return "f3";
  if (id === 6 || nombre.includes("motogp")) return "motogp";
  if (id === 8 || nombre.includes("wec") || nombre.includes("endurance")) {
    return "wec";
  }
  if (id === 9 || nombre.includes("formula e")) return "formula-e";
  if (id === 11 || nombre.includes("wrc") || nombre.includes("rally")) {
    return "wrc";
  }
  if (nombre.includes("turismo carretera") || nombre === "tc") return "tc";
  if (nombre.includes("tc2000")) return "tc2000";
  return null;
};

const esCategoriaTurismoCarretera = (
  categoria: Pick<Categoria, "id" | "nombre">,
) => {
  const id = String(categoria.id).toLowerCase();
  const nombre = normalizarNombreSesion(categoria.nombre);
  return (
    id === "tc" ||
    id === "1" ||
    nombre === "tc" ||
    nombre === "turismo carretera"
  );
};

const esCategoriaTCPK = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const id = String(categoria.id).toLowerCase();
  const nombre = normalizarNombreSesion(categoria.nombre);
  if (esCategoriaTCPPK(categoria)) return false;
  return (
    ["tcpk", "tc-pick-up", "tc_pick_up"].includes(id) ||
    nombre.includes("tcpk") ||
    nombre.includes("tc pick up") ||
    nombre.includes("tc pickup")
  );
};

const esCategoriaTCPPK = (categoria: Pick<Categoria, "id" | "nombre">) => {
  const id = String(categoria.id).toLowerCase();
  const nombre = normalizarNombreSesion(categoria.nombre);
  return (
    ["tcppk", "tc-pista-pick-up", "tc_pista_pick_up"].includes(id) ||
    nombre.includes("tc pista pick up") ||
    nombre.includes("tc pista pickup")
  );
};

const obtenerSlugCategoriaACTC = (
  categoria: Pick<Categoria, "id" | "nombre">,
): ActcData["categoria"] | null => {
  const id = String(categoria.id).toLowerCase();
  const nombre = normalizarNombreSesion(categoria.nombre);

  if (esCategoriaTCPPK(categoria)) return "tcppk";
  if (esCategoriaTCPK(categoria)) return "tcpk";
  if (
    ["tc", "1"].includes(id) ||
    nombre === "tc" ||
    nombre === "turismo carretera"
  ) {
    return "tc";
  }
  if (
    id === "tcp" ||
    ["tcp", "tc pista", "turismo carretera pista"].includes(nombre)
  ) {
    return "tcp";
  }
  if (
    id === "tcm" ||
    ["tcm", "tc mouras", "turismo carretera mouras"].includes(nombre)
  ) {
    return "tcm";
  }
  if (
    id === "tcpm" ||
    ["tcpm", "tc pista mouras", "turismo carretera pista mouras"].includes(
      nombre,
    )
  ) {
    return "tcpm";
  }
  return null;
};

const esCategoriaTC2000 = (categoria: Pick<Categoria, "id" | "nombre">) =>
  String(categoria.id).toLowerCase() === "tc2000" ||
  normalizarNombreSesion(categoria.nombre).includes("tc2000");

const esCategoriaTurismoNacional = (
  categoria: Pick<Categoria, "id" | "nombre">,
) =>
  String(categoria.id).toLowerCase() === "tn" ||
  String(categoria.id) === "2" ||
  ["tn", "turismo nacional"].includes(
    normalizarNombreSesion(categoria.nombre),
  ) ||
  normalizarNombreSesion(categoria.nombre).includes("turismo nacional");

type OpcionFiltroPais = {
  etiqueta: string;
  coincide: (categoria: Categoria) => boolean;
};

type GrupoFiltroPais = {
  id: string;
  nombre: string;
  icono: string;
  opciones: OpcionFiltroPais[];
};

const gruposFiltroPais: GrupoFiltroPais[] = [
  {
    id: "internacional",
    nombre: "INTERNACIONAL",
    icono: "🌐",
    opciones: [
      { etiqueta: "F1", coincide: esCategoriaF1 },
      {
        etiqueta: "F2",
        coincide: (categoria) =>
          obtenerClaveCategoria(categoria) === "formula-2",
      },
      {
        etiqueta: "F3",
        coincide: (categoria) =>
          obtenerClaveCategoria(categoria) === "formula-3",
      },
      {
        etiqueta: "WEC",
        coincide: (categoria) =>
          String(categoria.id) === "8" ||
          normalizarNombreSesion(categoria.nombre).includes("wec") ||
          normalizarNombreSesion(categoria.nombre).includes("endurance"),
      },
      {
        etiqueta: "MotoGP",
        coincide: (categoria) =>
          String(categoria.id) === "6" ||
          normalizarNombreSesion(categoria.nombre).includes("motogp"),
      },
      {
        etiqueta: "Formula E",
        coincide: (categoria) =>
          String(categoria.id) === "9" ||
          normalizarNombreSesion(categoria.nombre).includes("formula e"),
      },
      {
        etiqueta: "WRC",
        coincide: (categoria) =>
          String(categoria.id) === "11" ||
          normalizarNombreSesion(categoria.nombre).includes("wrc") ||
          normalizarNombreSesion(categoria.nombre).includes("rally"),
      },
    ],
  },
  {
    id: "argentina",
    nombre: "ARGENTINA",
    icono: "🇦🇷",
    opciones: [
      {
        etiqueta: "Turismo Carretera (TC)",
        coincide: esCategoriaTurismoCarretera,
      },
      {
        etiqueta: "TC Pista",
        coincide: (categoria) => obtenerSlugCategoriaACTC(categoria) === "tcp",
      },
      {
        etiqueta: "TC Mouras",
        coincide: (categoria) => obtenerSlugCategoriaACTC(categoria) === "tcm",
      },
      {
        etiqueta: "TC Pista Mouras",
        coincide: (categoria) => obtenerSlugCategoriaACTC(categoria) === "tcpm",
      },
      { etiqueta: "TC Pick Up", coincide: esCategoriaTCPK },
      { etiqueta: "TC Pista Pick Up", coincide: esCategoriaTCPPK },
      { etiqueta: "TN (Clase 2 y 3)", coincide: esCategoriaTurismoNacional },
      { etiqueta: "TC2000", coincide: esCategoriaTC2000 },
      {
        etiqueta: "Top Race",
        coincide: (categoria) =>
          normalizarNombreSesion(categoria.nombre).includes("top race"),
      },
    ],
  },
  {
    id: "estados-unidos",
    nombre: "ESTADOS UNIDOS",
    icono: "🇺🇸",
    opciones: [
      { etiqueta: "IndyCar", coincide: esCategoriaIndyCar },
      {
        etiqueta: "NASCAR Cup",
        coincide: (categoria) =>
          String(categoria.id) === "7" ||
          normalizarNombreSesion(categoria.nombre).includes("nascar"),
      },
    ],
  },
];

const historialesEstaticos: Record<
  string,
  NonNullable<Categoria["historial"]>
> = {
  "formula-1": campeonesPilotos.map(({ anio, piloto, auto }) => ({
    anio,
    campeon: piloto,
    auto,
  })),
  "formula-2": campeonesFormula2,
  "formula-3": campeonesFormula3,
  indycar: campeonesIndyCar,
  "internacional-motogp": campeonesMotoGP,
  "internacional-moto2": campeonesMoto2,
  "internacional-moto3": campeonesMoto3,
  "internacional-nascar": campeonesNASCARCup,
  "internacional-wec": campeonesWEC,
  "internacional-formula-e": campeonesFormulaE,
  "internacional-wrc": campeonesWRC,
  "turismo-nacional": [
    ...historialTNClase3.map(({ anio, campeon }) => ({
      anio,
      campeon,
      auto: "TN Clase 3",
    })),
    ...historialTNClase2.map(({ anio, campeon }) => ({
      anio,
      campeon,
      auto: "TN Clase 2",
    })),
  ],
  "turismo-carretera-pick-up": campeonesTCPK.map(({ anio, piloto, auto }) => ({
    anio,
    campeon: piloto,
    auto,
  })),
  "turismo-carretera-pista-pick-up": campeonesTCPPK.map(
    ({ anio, piloto, auto }) => ({
      anio,
      campeon: piloto,
      auto,
    }),
  ),
  tc2000: campeonesTC2000.map(({ anio, piloto, auto }) => ({
    anio,
    campeon: piloto,
    auto,
  })),
};

const completarHistorialCategoria = (categoria: Categoria): Categoria => {
  const historialExistente = Array.isArray(categoria.historial)
    ? categoria.historial
    : [];
  const historialTC = esCategoriaTurismoCarretera(categoria)
    ? campeonesTC.map(({ anio, piloto, marca, modelo }) => ({
        anio,
        campeon: piloto,
        auto: `${marca} / ${modelo}`,
      }))
    : undefined;
  const respaldo =
    historialTC || historialesEstaticos[obtenerClaveCategoria(categoria)];

  if (!respaldo?.length) {
    return {
      ...categoria,
      historial: historialExistente.slice().sort((a, b) => b.anio - a.anio),
    };
  }

  if (historialExistente.length === 0) {
    return {
      ...categoria,
      historial: respaldo.slice().sort((a, b) => b.anio - a.anio),
    };
  }

  const historial = historialExistente.filter(
    (campeon) => campeon.anio !== 2026,
  );
  const aniosExistentes = new Set(historial.map(({ anio }) => anio));
  const respaldoPorAnio = new Map<
    number,
    NonNullable<Categoria["historial"]>
  >();

  respaldo.forEach((campeon) => {
    if (campeon.anio === 2026) return;
    const grupo = respaldoPorAnio.get(campeon.anio) || [];
    grupo.push(campeon);
    respaldoPorAnio.set(campeon.anio, grupo);
  });

  respaldoPorAnio.forEach((campeones, anio) => {
    if (!aniosExistentes.has(anio)) historial.push(...campeones);
  });
  historial.push(...respaldo.filter((campeon) => campeon.anio === 2026));

  return {
    ...categoria,
    historial: historial.sort((a, b) => b.anio - a.anio),
  };
};

const finalizarTemporadaNacionalSinFechasFuturas = (
  categoria: Categoria,
): Categoria => {
  if (
    !esCategoriaTurismoCarretera(categoria) &&
    !esCategoriaTurismoNacional(categoria)
  ) {
    return categoria;
  }

  const hoy = fechaArgentinaActual();
  if (!hoy) return categoria;
  const proximaFecha = normalizarFechaCategoria(categoria.proxima_fecha);
  if (proximaFecha && proximaFecha >= hoy) {
    return categoria.temporadaFinalizada
      ? { ...categoria, temporadaFinalizada: false }
      : categoria;
  }

  return {
    ...categoria,
    evento: "Temporada Finalizada",
    fecha_actual: "Finalizado",
    temporadaFinalizada: true,
    sesiones: [],
  };
};

const aplicarDatosMotorsport = (
  categoria: Categoria,
  data: MotorsportData,
  source?: Categoria,
): Categoria => {
  const sesiones = (categoria.sesiones || []).map((sesion) => {
    const ganadorExistente = obtenerResultadoManualSesion(sesion);
    if (ganadorExistente) {
      return sesion.ganador
        ? sesion
        : aplicarGanadorSesion(sesion, ganadorExistente);
    }

    const ganador = obtenerResultadoScrapeado(sesion.nombre, data);
    if (!ganador || !sesionPuedeRecibirResultadoScrapeado(categoria, sesion)) {
      return sesion;
    }
    return aplicarGanadorSesion(sesion, ganador, true);
  });
  const posiciones = seleccionarCampeonato(categoria, source, data);
  return aplicarResultadosSupabase(
    {
      ...categoria,
      sesiones,
      campeonato: posiciones.pilotos,
      campeonatoEscuderiasActual:
        posiciones.equipos.length > 0
          ? mapearCampeonatoEquipos(posiciones.equipos)
          : categoria.campeonatoEscuderiasActual,
    },
    source,
  );
};

const mapearCampeonatoMotorsport = (
  filas: MotorsportData["posiciones"],
): PilotoCampeonato[] =>
  filas.map((fila) => ({
    pos: fila.pos,
    piloto: fila.piloto,
    equipo: fila.equipo || "—",
    puntos: fila.puntos,
    victorias: fila.victorias ?? undefined,
    subtabla: fila.subtabla,
  }));

const mapearCampeonatoEquipos = (
  filas: MotorsportData["posiciones"],
): NonNullable<Categoria["campeonatoEscuderiasActual"]> =>
  filas.map((fila) => ({
    pos: fila.pos,
    escuderia: fila.piloto,
    puntos: fila.puntos ?? 0,
    victorias: fila.victorias ?? 0,
  }));

const seleccionarCampeonato = (
  categoria: Categoria,
  source: Categoria | undefined,
  data: MotorsportData,
) => {
  const manual = source?.campeonato?.length
    ? source.campeonato
    : categoria.campeonato || [];
  const manualPilotos = manual.filter(
    (fila) => fila.subtabla?.toLowerCase() !== "constructores",
  );
  const manualEquipos = manual.filter(
    (fila) => fila.subtabla?.toLowerCase() === "constructores",
  );
  const scraperPilotos = data.campeonatoPilotos.length
    ? data.campeonatoPilotos
    : data.posiciones.filter((fila) => fila.subtabla !== "Constructores");
  const scraperEquipos = data.campeonatoConstructores.length
    ? data.campeonatoConstructores
    : data.posiciones.filter((fila) => fila.subtabla === "Constructores");
  const esMotoGP =
    Number(categoria.id) === 6 ||
    normalizarNombreSesion(categoria.nombre).includes("motogp");
  const equiposManualesGuardados = source?.campeonatoEscuderiasActual?.length
    ? source.campeonatoEscuderiasActual
    : categoria.campeonatoEscuderiasActual;

  return {
    pilotos:
      esMotoGP && scraperPilotos.length > 0
        ? mapearCampeonatoMotorsport(scraperPilotos)
        : manualPilotos.length > 0
          ? manualPilotos
          : mapearCampeonatoMotorsport(scraperPilotos),
    equipos:
      esMotoGP && scraperEquipos.length > 0
        ? scraperEquipos
        : manualEquipos.length > 0
          ? manualEquipos.map((fila) => ({
              pos: fila.pos,
              piloto: fila.piloto,
              equipo: fila.equipo || "—",
              puntos: fila.puntos ?? null,
              victorias: fila.victorias ?? null,
              subtabla: "Constructores",
            }))
          : equiposManualesGuardados?.length
            ? equiposManualesGuardados.map((fila) => ({
                pos: fila.pos,
                piloto: fila.escuderia,
                equipo: "—",
                puntos: fila.puntos,
                victorias: fila.victorias,
                subtabla: "Constructores",
              }))
            : scraperEquipos,
  };
};

const obtenerResultadoScrapeado = (
  nombreSesion: string,
  data: MotorsportData,
) => {
  const nombre = normalizarNombreSesion(nombreSesion);
  const ganadorDeSesion = data.sesiones
    .find((sesion) => normalizarNombreSesion(sesion.nombre) === nombre)
    ?.ganador.trim();
  if (ganadorDeSesion) return ganadorDeSesion;

  if (
    nombre === "practica" ||
    nombre === "practice" ||
    nombre.includes("entrenamiento libre")
  ) {
    return data.resultados.practica ?? data.resultados.practica1;
  }
  if (nombre.includes("practica 1") || nombre === "fp1") {
    return data.resultados.practica1;
  }
  if (nombre.includes("practica 2") || nombre === "fp2") {
    return data.resultados.practica2;
  }
  if (nombre.includes("practica 3") || nombre === "fp3") {
    return data.resultados.practica3;
  }
  if (nombre.includes("sprint")) return data.resultados.sprint;
  if (nombre.includes("clasificacion") || nombre.includes("qualy")) {
    return data.resultados.clasificacion;
  }
  if (nombre.includes("warm up")) return data.resultados.warmup;
  if (nombre.includes("carrera") || nombre === "race") {
    return data.resultados.carrera;
  }
  return undefined;
};

const sesionPuedeRecibirResultadoScrapeado = (
  categoria: Categoria,
  sesion: Sesion,
) => {
  const estado = normalizarNombreSesion(sesion.estado);
  if (estado.includes("proximo") || estado.includes("pendiente")) return false;
  const fechaEvento = normalizarFechaCategoria(categoria.proxima_fecha);
  const hoy = fechaArgentinaActual();
  return (
    !fechaEvento ||
    !hoy ||
    fechaEvento <= hoy ||
    estado === "finalizado" ||
    estado.includes("vivo")
  );
};

const aplicarDatosNASCAR = (
  categoria: Categoria,
  data: MotorsportData,
  source?: Categoria,
): Categoria => {
  const sesiones = filtrarSesionesNASCAR(categoria.sesiones).map((sesion) => {
    const clave = normalizarNombreSesion(sesion.nombre);
    if (
      !clave.includes("practica") &&
      !clave.includes("clasificacion") &&
      !clave.includes("carrera") &&
      clave !== "race"
    ) {
      return sesion;
    }

    const ganadorExistente = obtenerResultadoManualSesion(sesion);
    if (ganadorExistente) {
      return sesion.ganador
        ? sesion
        : aplicarGanadorSesion(sesion, ganadorExistente);
    }

    const ganador = obtenerResultadoScrapeado(sesion.nombre, data);
    if (!ganador || !sesionPuedeRecibirResultadoScrapeado(categoria, sesion)) {
      return sesion;
    }
    return aplicarGanadorSesion(sesion, ganador, true);
  });

  const campeonato = seleccionarCampeonato(categoria, source, data);
  return aplicarResultadosSupabase(
    {
      ...categoria,
      sesiones,
      campeonato: campeonato.pilotos,
      campeonatoEscuderiasActual:
        campeonato.equipos.length > 0
          ? mapearCampeonatoEquipos(campeonato.equipos)
          : categoria.campeonatoEscuderiasActual,
    },
    source,
  );
};

const obtenerClaveSesionACTC = (
  nombreSesion: string,
): ActcSessionKey | null => {
  const nombre = normalizarNombreSesion(nombreSesion);
  if (/final|carrera/.test(nombre)) return "final";
  const serie = nombre.match(/serie\s*(1|2|3)/);
  if (serie) return `serie${serie[1]}` as ActcSessionKey;
  if (/clasificacion|qualy/.test(nombre)) return "clasificacion";
  if (/entrenamiento|practica/.test(nombre)) return "entrenamientos";
  return null;
};

const aplicarDatosACTC = (
  categoria: Categoria,
  data: ActcData,
  source?: Categoria,
): Categoria => {
  const copaDeOroManual = source?.copaDeOro?.length
    ? source.copaDeOro
    : categoria.copaDeOro;
  const campeonatoGeneralManual = source?.campeonatoGeneral?.length
    ? source.campeonatoGeneral
    : categoria.campeonatoGeneral;
  const copaDeOro = copaDeOroManual?.length ? copaDeOroManual : data.copaDeOro;
  const campeonatoGeneral = campeonatoGeneralManual?.length
    ? campeonatoGeneralManual
    : data.campeonatoGeneral;

  const obtenerGanadorManualACTC = (sesion: Sesion) => {
    const ganadorActual = obtenerResultadoManualSesion(sesion);
    if (ganadorActual) return ganadorActual;
    const guardada = source?.sesiones?.find(
      (candidata) =>
        normalizarNombreSesion(candidata.nombre) ===
        normalizarNombreSesion(sesion.nombre),
    );
    return guardada ? obtenerResultadoManualSesion(guardada) : undefined;
  };
  const obtenerGanadorACTC = (sesion: Sesion) => {
    const ganadorManual = obtenerGanadorManualACTC(sesion);
    if (ganadorManual) return ganadorManual;

    const sesionAPI = data.sesiones?.find(
      (candidata) =>
        normalizarNombreSesion(candidata.nombre) ===
        normalizarNombreSesion(sesion.nombre),
    );
    const ganadorAPI =
      sesionAPI?.ganador || sesionAPI?.lider || sesionAPI?.poleman;
    if (ganadorAPI) return ganadorAPI;

    const clave = obtenerClaveSesionACTC(sesion.nombre);
    return clave ? data.resultados[clave] : undefined;
  };
  const enriquecerSesionACTC = (sesion: Sesion): Sesion => {
    const ganador = obtenerGanadorACTC(sesion);
    if (!ganador) return sesion;

    const esManual = Boolean(obtenerGanadorManualACTC(sesion));
    if (sesion.ganador === limpiarNombreGanador(ganador)) return sesion;
    if (!esManual && !sesionPuedeRecibirResultadoScrapeado(categoria, sesion)) {
      return sesion;
    }
    return aplicarGanadorSesion(sesion, ganador, !esManual);
  };
  const sesiones = (categoria.sesiones || []).map(enriquecerSesionACTC);

  const temporadas = source?.temporadas?.length
    ? source.temporadas
    : categoria.temporadas?.length
      ? categoria.temporadas
      : data.temporadas;
  const hoy = fechaArgentinaActual();
  const fechas = temporadas.flatMap((temporada) => temporada.fechas);
  const proximaCarrera = fechas
    .filter((fecha) => fecha.fechaISO && hoy && fecha.fechaISO >= hoy)
    .sort((a, b) => a.fechaISO!.localeCompare(b.fechaISO!))[0];
  const fechaAPI =
    normalizarFechaCategoria(data.proxima_fecha) ||
    (typeof data.proximaFecha === "object"
      ? normalizarFechaCategoria(data.proximaFecha?.fechaISO)
      : null);
  const fechaProxima =
    source?.proxima_fecha ||
    categoria.proxima_fecha ||
    proximaCarrera?.fechaISO ||
    fechaAPI ||
    null;
  const temporadaFinalizada =
    source?.temporadaFinalizada ??
    (data.temporadaFinalizada || (fechas.length > 0 && !fechaProxima));
  const sesionesPickUpSeparadas = ["tcpk", "tcppk"].includes(data.categoria)
    ? data.sesiones
    : undefined;
  const sesionesBase = sesionesPickUpSeparadas?.length
    ? sesionesPickUpSeparadas
    : source?.sesiones?.length
      ? source.sesiones
      : sesiones;
  const sesionesActualizadas = sesionesBase.map(enriquecerSesionACTC);

  return aplicarResultadosSupabase(
    {
      ...categoria,
      copaDeOro,
      campeonatoGeneral,
      temporadas,
      sesiones:
        source?.sesiones?.length || !temporadaFinalizada
          ? sesionesActualizadas
          : [],
      ...(fechaProxima && !temporadaFinalizada
        ? {
            evento:
              source?.evento ||
              proximaCarrera?.circuito ||
              (typeof data.proximaFecha === "object"
                ? data.proximaFecha?.circuito
                : null) ||
              categoria.evento,
            fecha_actual:
              source?.fecha_actual ||
              proximaCarrera?.fechaTexto ||
              (typeof data.proximaFecha === "object"
                ? data.proximaFecha?.fechaTexto
                : null) ||
              categoria.fecha_actual,
            proxima_fecha: fechaProxima,
            temporadaFinalizada: false,
          }
        : {}),
      ...(temporadaFinalizada
        ? {
            evento: source?.evento || "Temporada Finalizada",
            fecha_actual: source?.fecha_actual || "Finalizado",
            proxima_fecha: source?.proxima_fecha ?? null,
            temporadaFinalizada: source?.temporadaFinalizada ?? true,
          }
        : {}),
    },
    source,
  );
};

const aplicarDatosTC2000 = (
  categoria: Categoria,
  data: TC2000Data,
  source?: Categoria,
): Categoria => {
  const fechaAPI =
    normalizarFechaCategoria(data.proxima_fecha) ||
    normalizarFechaCategoria(data.proximaFecha?.fechaISO);
  const temporadaFinalizada = data.temporadaFinalizada && !fechaAPI;
  const proximaFecha = data.proximaFecha;
  const sesiones = data.sesiones.map((sesion) => {
    const nombreSesion = normalizarNombreSesion(sesion.nombre);
    const sesionManual = source?.sesiones?.find(
      (manual) =>
        manual.dia === sesion.dia &&
        normalizarNombreSesion(manual.nombre) === nombreSesion &&
        Boolean(manual.hora.trim()) &&
        !/(?:a confirmar|por confirmar)/i.test(manual.hora),
    );
    return sesionManual ? { ...sesion, ...sesionManual } : sesion;
  });

  return aplicarResultadosSupabase(
    {
      ...categoria,
      campeonato:
        data.campeonato.length > 0
          ? data.campeonato
          : categoria.campeonato || [],
      temporadas:
        data.temporadas.length > 0
          ? data.temporadas
          : categoria.temporadas || [],
      sesiones: temporadaFinalizada ? [] : sesiones,
      evento: temporadaFinalizada
        ? "Temporada Finalizada"
        : proximaFecha?.circuito || categoria.evento,
      fecha_actual: temporadaFinalizada
        ? "Finalizado"
        : proximaFecha?.fechaTexto || categoria.fecha_actual,
      proxima_fecha: temporadaFinalizada
        ? null
        : fechaAPI || categoria.proxima_fecha,
      temporadaFinalizada,
    },
    source,
  );
};

const aplicarDatosTN = (
  categoria: Categoria,
  data: TNData,
  source?: Categoria,
): Categoria => {
  const mapearPosiciones = (
    filas: TNStandingRow[],
    subtabla: "Clase 3" | "Clase 2",
  ): PilotoCampeonato[] =>
    filas.map((fila) => ({
      pos: fila.posicion,
      piloto: fila.piloto,
      equipo: [fila.equipo, fila.auto].filter(Boolean).join(" / "),
      puntos: fila.puntos,
      victorias: fila.victorias ?? undefined,
      lastre: fila.lastre ?? null,
      subtabla,
    }));
  const campeonatosSupabase = categoria.campeonato || [];
  const clase3Supabase = campeonatosSupabase.filter((fila) =>
    fila.subtabla?.toLowerCase().includes("clase 3"),
  );
  const clase2Supabase = campeonatosSupabase.filter((fila) =>
    fila.subtabla?.toLowerCase().includes("clase 2"),
  );
  const campeonato = [
    ...(data.campeonatoClase3.length > 0
      ? mapearPosiciones(data.campeonatoClase3, "Clase 3")
      : clase3Supabase),
    ...(data.campeonatoClase2.length > 0
      ? mapearPosiciones(data.campeonatoClase2, "Clase 2")
      : clase2Supabase),
  ];
  const proximaFecha = data.proximaFecha;
  const temporadas = data.temporadas.length
    ? data.temporadas
    : categoria.temporadas || [];
  const fechaManual =
    normalizarFechaCategoria(source?.proxima_fecha) ||
    normalizarFechaCategoria(source?.fecha_actual);
  const hoy = fechaArgentinaActual();
  const conservarDatosManuales = Boolean(
    fechaManual && hoy && fechaManual >= hoy,
  );
  const eventoScrapeado = [proximaFecha?.circuito, proximaFecha?.lugar]
    .filter(Boolean)
    .join(", ");

  if (conservarDatosManuales) {
    return {
      ...categoria,
      campeonato,
      temporadas,
      calendarioTN: data.calendario.length
        ? data.calendario
        : categoria.calendarioTN || [],
      evento: source?.evento || eventoScrapeado || categoria.evento,
      fecha_actual:
        source?.fecha_actual ||
        proximaFecha?.fechaTexto ||
        categoria.fecha_actual,
      proxima_fecha:
        source?.proxima_fecha || source?.fecha_actual || proximaFecha?.fechaISO,
      temporadaFinalizada: false,
      sesiones: source?.sesiones || categoria.sesiones || [],
    };
  }

  if (data.temporadaFinalizada) {
    return {
      ...categoria,
      campeonato,
      temporadas,
      calendarioTN: data.calendario.length
        ? data.calendario
        : categoria.calendarioTN || [],
      evento: "Temporada Finalizada",
      fecha_actual: "Finalizado",
      proxima_fecha: null,
      temporadaFinalizada: true,
      sesiones: [],
    };
  }

  if (!proximaFecha) {
    return {
      ...categoria,
      campeonato,
      temporadas,
      calendarioTN: data.calendario.length
        ? data.calendario
        : categoria.calendarioTN,
    };
  }

  return {
    ...categoria,
    campeonato,
    temporadas,
    calendarioTN: data.calendario.length
      ? data.calendario
      : categoria.calendarioTN,
    evento: eventoScrapeado || categoria.evento,
    fecha_actual: proximaFecha.fechaTexto,
    proxima_fecha: proximaFecha.fechaISO,
    temporadaFinalizada: false,
    sesiones: categoria.sesiones || [],
  };
};

const aplicarSoloCampeonatoMotorsport = (
  categoria: Categoria,
  data: MotorsportData,
  source?: Categoria,
): Categoria => {
  const campeonato = seleccionarCampeonato(categoria, source, data);
  return {
    ...categoria,
    campeonato: campeonato.pilotos,
    campeonatoEscuderiasActual:
      campeonato.equipos.length > 0
        ? mapearCampeonatoEquipos(campeonato.equipos)
        : categoria.campeonatoEscuderiasActual,
  };
};

const resultadoManualDeSesion = (sesion: Sesion) => {
  const clave = normalizarNombreSesion(sesion.nombre);
  if (
    clave === "practica" ||
    clave === "practice" ||
    clave.includes("entrenamiento libre")
  ) {
    return "practica";
  }
  if (clave.includes("practica 1") || clave === "fp1") return "practica 1";
  if (clave.includes("practica 2") || clave === "fp2") return "practica 2";
  if (clave.includes("practica 3") || clave === "fp3") return "practica 3";
  if (clave.includes("sprint")) return "sprint";
  if (
    clave.includes("clasificacion") ||
    clave.includes("qualy") ||
    clave === "cl" ||
    clave === "q" ||
    clave === "q1" ||
    clave.includes("parrilla")
  ) {
    return "clasificacion";
  }
  if (clave.includes("carrera") || clave === "race") return "carrera";
  return clave;
};

const esGanadorValido = (resultado?: string) =>
  Boolean(resultado?.trim() && resultado.trim() !== "-");

const limpiarNombreGanador = (ganador: string) =>
  ganador.replace(/^\s*1\s*[°º]\s*/, "").trim();

const aplicarGanadorSesion = (
  sesion: Sesion,
  ganador: string,
  finalizar = false,
): Sesion => ({
  ...sesion,
  ...(finalizar ? { estado: "Finalizado" } : {}),
  ganador: limpiarNombreGanador(ganador),
});

const obtenerResultadoManualSesion = (sesion: Sesion) => {
  const esContextoDeFecha = (texto?: string) =>
    Boolean(texto && /(?:^|[·•|])\s*fecha\s+\d+\b/i.test(texto));
  const ganador = [sesion.ganador, sesion.lider, sesion.poleman].find(
    (valor) => esGanadorValido(valor) && !esContextoDeFecha(valor),
  );
  if (ganador) return ganador.trim();

  const resultado = sesion.resultado?.trim();
  if (esGanadorValido(resultado) && !esContextoDeFecha(resultado)) {
    return resultado;
  }
  const detalle = sesion.detalle?.trim();
  return esGanadorValido(detalle) && !esContextoDeFecha(detalle)
    ? detalle
    : undefined;
};

const complementarResultadosF1 = (
  categoria: Categoria,
  data: MotorsportData,
  source?: Categoria,
): Categoria => {
  const sesiones = (categoria.sesiones || []).map((sesion) => {
    const ganadorExistente = obtenerResultadoManualSesion(sesion);
    if (ganadorExistente) {
      return sesion.ganador
        ? sesion
        : aplicarGanadorSesion(sesion, ganadorExistente);
    }

    const ganador = obtenerResultadoScrapeado(sesion.nombre, data);
    if (!ganador || !sesionPuedeRecibirResultadoScrapeado(categoria, sesion)) {
      return sesion;
    }
    return aplicarGanadorSesion(sesion, ganador, true);
  });

  const campeonato = seleccionarCampeonato(categoria, source, data);

  return aplicarResultadosSupabase(
    {
      ...categoria,
      sesiones,
      campeonato: campeonato.pilotos,
      campeonatoEscuderiasActual:
        campeonato.equipos.length > 0
          ? mapearCampeonatoEquipos(campeonato.equipos)
          : categoria.campeonatoEscuderiasActual,
    },
    source,
  );
};

const estadoSesionPorReloj = (
  timestamp: string | number,
  nombre: string,
  estadoApi?: string,
) => {
  const inicio =
    typeof timestamp === "number" ? timestamp : new Date(timestamp).getTime();
  if (!Number.isFinite(inicio)) return "Próximo";

  const estadoNormalizado = estadoApi?.toLowerCase();
  if (estadoNormalizado === "post") return "Finalizado";
  if (estadoNormalizado === "in") return "EN VIVO";

  const ahora = Date.now();
  if (ahora < inicio) return "Próximo";
  const duracion =
    /clasificaci[oó]n|qualifying|pr[aá]ctica|practice|warm.?up/i.test(nombre)
      ? 60 * 60 * 1000
      : 2 * 60 * 60 * 1000;
  return ahora <= inicio + duracion ? "EN VIVO" : "Finalizado";
};

const normalizarNombreSesion = (nombre: string) =>
  nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const filtrarSesionesNASCAR = (sesiones: Sesion[] = []) =>
  sesiones.filter((sesion) => {
    const nombre = normalizarNombreSesion(sesion.nombre);
    return (
      nombre === "clasificacion" ||
      nombre === "qualifying" ||
      nombre === "qualy" ||
      nombre === "q" ||
      nombre === "q1" ||
      nombre === "cl" ||
      nombre === "parrilla" ||
      nombre === "carrera" ||
      nombre === "race"
    );
  });

const aplicarResultadosSupabase = (
  categoria: Categoria,
  source?: Categoria,
): Categoria => {
  const sesionesCategoria = categoria.sesiones || [];
  if (sesionesCategoria.length === 0) return categoria;

  const sesionesConGanador = sesionesCategoria.map((sesion) => {
    const ganador = obtenerResultadoManualSesion(sesion);
    return ganador && !sesion.ganador
      ? aplicarGanadorSesion(sesion, ganador)
      : sesion;
  });
  if (!source?.sesiones?.length) {
    return sesionesConGanador.some(
      (sesion, indice) => sesion !== sesionesCategoria[indice],
    )
      ? { ...categoria, sesiones: sesionesConGanador }
      : categoria;
  }

  const resultadosManuales = new Map(
    source.sesiones.flatMap((sesion) => {
      const resultado = obtenerResultadoManualSesion(sesion);
      return resultado
        ? [[resultadoManualDeSesion(sesion), resultado.trim()] as const]
        : [];
    }),
  );

  if (resultadosManuales.size === 0) {
    return sesionesConGanador.some(
      (sesion, indice) => sesion !== sesionesCategoria[indice],
    )
      ? { ...categoria, sesiones: sesionesConGanador }
      : categoria;
  }

  return {
    ...categoria,
    sesiones: sesionesConGanador.map((sesion) => {
      const resultado = resultadosManuales.get(resultadoManualDeSesion(sesion));
      if (!resultado) return sesion;
      return {
        ...sesion,
        estado: "Finalizado",
        resultado,
        ganador: limpiarNombreGanador(resultado),
      };
    }),
  };
};

const obtenerGanadorESPN = (evento: IndyCarEvent) => {
  const competencias = evento.competitions || [];
  const finalizada =
    evento.status?.type?.completed === true ||
    evento.status?.type?.state?.toLowerCase() === "post" ||
    competencias.some(
      (competencia) =>
        competencia.status?.type?.completed === true ||
        competencia.status?.type?.state?.toLowerCase() === "post",
    ) ||
    estadoSesionPorReloj(evento.date, "Carrera") === "Finalizado";
  if (!finalizada) return undefined;

  const competidor = competencias
    .flatMap((competencia) => competencia.competitors || [])
    .find((item) => item.winner === true || Number(item.order) === 1);
  return competidor?.athlete?.displayName
    ? `1° ${competidor.athlete.displayName}`
    : undefined;
};

const formatearFechaFinDeSemana = (fechasApi: (string | undefined)[]) => {
  const fechas = [
    ...new Set(
      fechasApi.filter(
        (fecha): fecha is string =>
          fecha !== undefined &&
          /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
          !Number.isNaN(Date.parse(`${fecha}T00:00:00Z`)),
      ),
    ),
  ].sort();
  const primeraFecha = fechas[0];
  const ultimaFecha = fechas[fechas.length - 1];

  if (!primeraFecha || !ultimaFecha) return "";

  const obtenerPartes = (fecha: string) => {
    const partes = new Intl.DateTimeFormat("es-AR", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).formatToParts(new Date(`${fecha}T00:00:00Z`));
    const dia = partes.find((parte) => parte.type === "day")?.value ?? "";
    const mes = partes.find((parte) => parte.type === "month")?.value ?? "";

    return { dia, mes: mes.charAt(0).toUpperCase() + mes.slice(1) };
  };

  const primera = obtenerPartes(primeraFecha);
  const ultima = obtenerPartes(ultimaFecha);

  if (primeraFecha === ultimaFecha) {
    return `${primera.dia} ${primera.mes}`;
  }
  if (primera.mes === ultima.mes) {
    return `${primera.dia} al ${ultima.dia} ${ultima.mes}`;
  }
  return `${primera.dia} ${primera.mes} - ${ultima.dia} ${ultima.mes}`;
};

const fechaArgentinaISO = (fechaHora: string | undefined) => {
  if (!fechaHora) return null;
  const fecha = new Date(fechaHora);
  if (Number.isNaN(fecha.getTime())) return null;

  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);
  const obtener = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value;
  const year = obtener("year");
  const month = obtener("month");
  const day = obtener("day");
  return year && month && day ? `${year}-${month}-${day}` : null;
};

let fechaHoyArgentinaCache: string | null = null;
const fechaArgentinaActual = () => fechaHoyArgentinaCache;

const crearCategoriasActivasRespaldo = (fechaActiva: boolean): Categoria[] => {
  const fechaDefinicion = "2026-12-13";
  const proximaFecha = fechaActiva ? fechaDefinicion : null;
  const fechaActual = fechaActiva ? "13 de diciembre" : "Finalizado";
  const eventoPickUp = fechaActiva
    ? "Definición · La Plata"
    : "Temporada Finalizada";
  const eventoTC2000 = fechaActiva
    ? "Definición · Autódromo Oscar Cabalén"
    : "Temporada Finalizada";
  const sesionesPickUp = fechaActiva ? sesionesPickUpRespaldo : [];
  const sesionesPistaPickUp = fechaActiva ? sesionesPistaPickUpRespaldo : [];
  const sesionesTC2000 = fechaActiva ? sesionesTC2000Respaldo : [];

  return [
    {
      id: "tcpk",
      nombre: "TC Pick Up",
      tipo: "Nacionales",
      bandera: "🇦🇷",
      evento: eventoPickUp,
      fecha: "Temporada 2026",
      fecha_actual: fechaActual,
      proxima_fecha: proximaFecha,
      temporadaFinalizada: !fechaActiva,
      sesiones: sesionesPickUp,
      historial: campeonesTCPK.map(({ anio, piloto, auto }) => ({
        anio,
        campeon: piloto,
        auto,
      })),
    },
    {
      id: "tcppk",
      nombre: "TC Pista Pick Up",
      tipo: "Nacionales",
      bandera: "🇦🇷",
      evento: eventoPickUp,
      fecha: "Temporada 2026",
      fecha_actual: fechaActual,
      proxima_fecha: proximaFecha,
      temporadaFinalizada: !fechaActiva,
      sesiones: sesionesPistaPickUp,
      historial: campeonesTCPPK.map(({ anio, piloto, auto }) => ({
        anio,
        campeon: piloto,
        auto,
      })),
    },
    {
      id: "tc2000",
      nombre: "TC2000",
      tipo: "Nacionales",
      bandera: "🇦🇷",
      evento: eventoTC2000,
      fecha: "Temporada 2026",
      fecha_actual: fechaActual,
      proxima_fecha: proximaFecha,
      temporadaFinalizada: !fechaActiva,
      sesiones: sesionesTC2000,
      historial: campeonesTC2000.map(({ anio, piloto, auto }) => ({
        anio,
        campeon: piloto,
        auto,
      })),
    },
  ];
};

const fechaArgentinaAnterior = () => {
  const hoy = fechaArgentinaActual();
  if (!hoy) return null;
  const ayer = new Date(`${hoy}T00:00:00Z`);
  ayer.setUTCDate(ayer.getUTCDate() - 1);
  return ayer.toISOString().slice(0, 10);
};

const mapearCampeonatoSupabase = (
  filas: {
    pos: number | string;
    piloto: string;
    equipo?: string | null;
    puntos?: number | string | null;
    pts?: number | string | null;
    victorias?: number | string | null;
    subtabla?: string | null;
  }[],
): PilotoCampeonato[] =>
  filas
    .map((fila, index) => {
      const posicion = Number(fila.pos);
      const puntos = fila.puntos ?? fila.pts;
      const puntosNumericos =
        puntos == null || puntos === "" ? null : Number(puntos);

      return {
        pos: Number.isFinite(posicion) && posicion > 0 ? posicion : index + 1,
        piloto: fila.piloto,
        equipo: fila.equipo || "—",
        puntos:
          puntosNumericos !== null && Number.isFinite(puntosNumericos)
            ? puntosNumericos
            : null,
        victorias: fila.victorias == null ? undefined : Number(fila.victorias),
        subtabla: fila.subtabla ?? undefined,
      };
    })
    .sort((a, b) => a.pos - b.pos);

const construirCategoriaIndyCar = (
  source: Categoria | undefined,
  eventos: IndyCarEvent[],
  season: number,
  campeonato: PilotoCampeonato[],
): Categoria => {
  const hoy = fechaArgentinaActual();
  const ordenados = eventos
    .filter((evento) => Boolean(evento.date))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const eventoFinalizado = (evento: IndyCarEvent) =>
    evento.status?.type?.completed === true ||
    evento.status?.type?.name?.toLowerCase().includes("final") === true;
  const proximaCarrera = ordenados.find((evento) => {
    const fechaEvento = fechaArgentinaISO(evento.date);
    return Boolean(
      fechaEvento && hoy && fechaEvento >= hoy && !eventoFinalizado(evento),
    );
  });
  const carrera = proximaCarrera ?? ordenados[ordenados.length - 1];
  const fechaCarrera = carrera ? fechaArgentinaISO(carrera.date) : null;
  const temporadaFinalizada =
    !proximaCarrera &&
    (ordenados.length === 0 ||
      ordenados.every((evento) => {
        const fechaEvento = fechaArgentinaISO(evento.date);
        return (
          eventoFinalizado(evento) ||
          Boolean(fechaEvento && hoy && fechaEvento < hoy)
        );
      }));
  const fechaUltimaCarrera = ordenados.length
    ? fechaArgentinaISO(ordenados[ordenados.length - 1].date)
    : null;
  const fechaFinalizada =
    temporadaFinalizada && hoy
      ? fechaUltimaCarrera && fechaUltimaCarrera < hoy
        ? fechaUltimaCarrera
        : fechaArgentinaAnterior()
      : null;
  const fechaClave = temporadaFinalizada ? fechaFinalizada : fechaCarrera;
  const fechaHora = carrera ? new Date(carrera.date) : null;
  const sesion: Sesion[] =
    carrera && fechaHora && !Number.isNaN(fechaHora.getTime())
      ? [
          {
            dia: new Intl.DateTimeFormat("es-AR", {
              timeZone: "America/Argentina/Buenos_Aires",
              weekday: "short",
            })
              .format(fechaHora)
              .replace(/\.$/, ""),
            hora: new Intl.DateTimeFormat("es-AR", {
              timeZone: "America/Argentina/Buenos_Aires",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
            }).format(fechaHora),
            nombre: "Carrera",
            estado: estadoSesionPorReloj(
              fechaHora.getTime(),
              "Carrera",
              carrera.competitions?.[0]?.status?.type?.state ??
                carrera.status?.type?.state,
            ),
            detalle: "-",
            resultado: obtenerGanadorESPN(carrera),
            tv: "Disney+ / ESPN",
          },
        ]
      : [];
  const eventosCampeonato = ordenados.length;
  const fechaActual = carrera
    ? formatearFechaFinDeSemana([fechaCarrera ?? undefined])
    : "";

  return {
    id: source?.id ?? 5,
    nombre: source?.nombre || "IndyCar Series",
    tipo: source?.tipo || "Internacionales",
    bandera: source?.bandera || "🇺🇸",
    evento: temporadaFinalizada
      ? carrera?.name || "Temporada finalizada"
      : carrera?.name || "Calendario no disponible",
    fecha: `Temporada ${season}${eventosCampeonato ? ` · ${eventosCampeonato} carreras` : ""}`,
    fecha_actual: fechaActual || null,
    proxima_fecha: fechaClave,
    temporadaFinalizada,
    sesiones: sesion,
    campeonato,
    historial: campeonesIndyCar.map(({ anio, campeon, auto }) => ({
      anio,
      campeon,
      auto,
    })),
  };
};

const crearFallbackMotoGP = (): SessionCalendarRace[] => [
  {
    name: "GP de Malasia",
    location: "Sepang",
    round: 20,
    sessions: {
      fp1: "2026-10-30T02:45:00Z",
      practice: "2026-10-30T07:00:00Z",
      fp2: "2026-10-31T02:10:00Z",
      qualifying1: "2026-10-31T02:50:00Z",
      qualifying2: "2026-10-31T03:15:00Z",
      sprint: "2026-10-31T07:00:00Z",
      warmup: "2026-11-01T02:40:00Z",
      race: "2026-11-01T07:00:00Z",
    },
  },
];

const SERIES_INTERNACIONALES: InternationalSeriesConfig[] = [
  {
    id: 6,
    nombre: "MotoGP",
    bandera: "🏍️",
    tv: "Disney+ / ESPN",
    mainSession: "race",
    sessions: [
      { key: "fp1", nombre: "Práctica 1" },
      { key: "practice", nombre: "Práctica" },
      { key: "fp2", nombre: "Práctica 2" },
      { key: "qualifying1", nombre: "Clasificación 1" },
      { key: "qualifying2", nombre: "Clasificación 2" },
      { key: "sprint", nombre: "Sprint" },
      { key: "warmup", nombre: "Warm Up" },
      { key: "race", nombre: "Carrera" },
    ],
    historial: campeonesMotoGP,
  },
  {
    id: 7,
    nombre: "NASCAR Cup Series",
    bandera: "🇺🇸",
    tv: "Fox Sports / Disney+",
    mainSession: "race",
    sessions: [
      { key: "practice", nombre: "Práctica" },
      { key: "qualifying", nombre: "Clasificación" },
      { key: "race", nombre: "Carrera" },
    ],
    historial: campeonesNASCARCup,
  },
  {
    id: 8,
    nombre: "World Endurance Championship (WEC)",
    bandera: "🏁",
    tv: "Disney+ / Fox Sports / FIA WEC TV",
    mainSession: "race",
    sessions: [
      { key: "practice1", nombre: "Práctica libre 1" },
      { key: "practice2", nombre: "Práctica libre 2" },
      { key: "practice3", nombre: "Práctica libre 3" },
      { key: "qualifying", nombre: "Clasificación" },
      { key: "race", nombre: "Carrera (8 horas)" },
    ],
    historial: campeonesWEC,
  },
  {
    id: 9,
    nombre: "Fórmula E",
    bandera: "⚡",
    tv: "Disney+ / ESPN",
    mainSession: "race",
    sessions: [
      { key: "practice1", nombre: "Práctica 1" },
      { key: "practice2", nombre: "Práctica 2" },
      { key: "practice3", nombre: "Práctica 3" },
      { key: "qualifying", nombre: "Clasificación" },
      { key: "race", nombre: "Carrera" },
    ],
    historial: campeonesFormulaE,
  },
];

const crearFallbackNASCAR = (
  carreraESPN?: IndyCarEvent,
): SessionCalendarRace[] => {
  const fechaCarrera = carreraESPN?.date || "2026-11-01T19:00:00Z";
  const location =
    carreraESPN?.name.split(" at ").pop()?.trim() || "Martinsville";
  const diaCarrera = new Date(fechaCarrera);
  const horaCarrera = Number.isNaN(diaCarrera.getTime())
    ? "A confirmar"
    : new Intl.DateTimeFormat("es-AR", {
        timeZone: "America/Argentina/Buenos_Aires",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(diaCarrera);
  return [
    {
      name: carreraESPN?.name || "NASCAR Cup Series at Martinsville",
      location,
      date: fechaCarrera,
      sessions: { race: fechaCarrera },
      fallbackSessions: [
        {
          dia: "Vie",
          hora: "A confirmar",
          nombre: "Práctica",
          estado: "Próximo",
          detalle: "-",
          tv: "Fox Sports / Disney+",
        },
        {
          dia: "Vie",
          hora: "A confirmar",
          nombre: "Clasificación",
          estado: "Próximo",
          detalle: "-",
          tv: "Fox Sports / Disney+",
        },
        {
          dia: "Dom",
          hora: horaCarrera,
          nombre: "Carrera",
          estado: "Próximo",
          detalle: "-",
          tv: "Fox Sports / Disney+",
        },
      ],
    },
  ];
};

const crearFallbackFormulaE = (): SessionCalendarRace[] => [
  {
    name: "London ePrix",
    location: "Londres",
    round: 17,
    sessions: {
      practice3: "2026-08-16T07:30:00Z",
      qualifying: "2026-08-16T09:40:00Z",
      race: "2026-08-16T14:05:00Z",
    },
  },
];

const convertirSesionesCalendario = (
  carrera: SessionCalendarRace,
  config: InternationalSeriesConfig,
): Sesion[] => {
  const sesiones = config.sessions.flatMap(({ key, nombre }) => {
    const timestamp = carrera.sessions?.[key];
    if (!timestamp) return [];
    const fechaHora = new Date(timestamp);
    if (Number.isNaN(fechaHora.getTime())) return [];
    const dia = new Intl.DateTimeFormat("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      weekday: "short",
    })
      .format(fechaHora)
      .replace(/\.$/, "");
    const hora = new Intl.DateTimeFormat("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(fechaHora);

    return [
      {
        dia: dia.charAt(0).toUpperCase() + dia.slice(1),
        hora,
        nombre,
        estado: estadoSesionPorReloj(
          fechaHora.getTime(),
          nombre,
          config.id === 7 ? carrera.status : undefined,
        ),
        detalle: "-",
        ganador: nombre.toLowerCase().includes("carrera")
          ? carrera.winner && limpiarNombreGanador(carrera.winner)
          : undefined,
        resultado: nombre.toLowerCase().includes("carrera")
          ? carrera.winner
          : undefined,
        tv: config.tv,
      },
    ];
  });

  if (
    config.id === 7 &&
    sesiones.length < 3 &&
    carrera.fallbackSessions?.length
  ) {
    const timestampCarrera = carrera.sessions?.race;
    const sesionesFallback = carrera.fallbackSessions.map((sesion) => {
      const ganador =
        sesion.nombre === "Carrera" && carrera.winner
          ? limpiarNombreGanador(carrera.winner)
          : sesion.ganador;
      if (!timestampCarrera) {
        return { ...sesion, ganador, tv: config.tv };
      }
      const fechaHora = new Date(timestampCarrera);
      if (Number.isNaN(fechaHora.getTime())) {
        return { ...sesion, ganador, tv: config.tv };
      }
      return {
        ...sesion,
        estado: estadoSesionPorReloj(
          fechaHora.getTime(),
          sesion.nombre,
          carrera.status,
        ),
        ganador,
        resultado:
          sesion.nombre === "Carrera" ? carrera.winner : sesion.resultado,
        dia: new Intl.DateTimeFormat("es-AR", {
          timeZone: "America/Argentina/Buenos_Aires",
          weekday: "short",
        })
          .format(fechaHora)
          .replace(/\.$/, ""),
        hora: new Intl.DateTimeFormat("es-AR", {
          timeZone: "America/Argentina/Buenos_Aires",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).format(fechaHora),
        tv: config.tv,
      };
    });
    return filtrarSesionesNASCAR(sesionesFallback);
  }
  if (sesiones.length > 0) {
    return config.id === 7 ? filtrarSesionesNASCAR(sesiones) : sesiones;
  }
  const sesionesFallback = (carrera.fallbackSessions || []).map((sesion) => ({
    ...sesion,
    ...(sesion.nombre === "Carrera" && carrera.winner
      ? { ganador: limpiarNombreGanador(carrera.winner) }
      : {}),
    tv: config.tv,
  }));
  return config.id === 7
    ? filtrarSesionesNASCAR(sesionesFallback)
    : sesionesFallback;
};

const construirCategoriaCalendario = (
  source: Categoria | undefined,
  config: InternationalSeriesConfig,
  calendar: SessionCalendarRace[],
  season: number,
  campeonato: PilotoCampeonato[],
  fallback: SessionCalendarRace[],
): Categoria => {
  const hoy = fechaArgentinaActual();
  const tienenSesionesApi = calendar.some((evento) =>
    config.sessions.some((sesion) => Boolean(evento.sessions?.[sesion.key])),
  );
  const races = tienenSesionesApi ? calendar : fallback;
  const ordenadas = races
    .slice()
    .sort((a, b) =>
      (a.sessions?.[config.mainSession] || a.date || "").localeCompare(
        b.sessions?.[config.mainSession] || b.date || "",
      ),
    );
  const upcoming = ordenadas.find((carrera) => {
    const timestamp = carrera.sessions?.[config.mainSession] || carrera.date;
    const fecha = timestamp ? fechaArgentinaISO(timestamp) : null;
    return Boolean(fecha && hoy && fecha >= hoy);
  });
  const carrera = upcoming || ordenadas[ordenadas.length - 1];
  const timestampPrincipal = carrera
    ? carrera.sessions?.[config.mainSession] || carrera.date
    : undefined;
  const fechaPrincipal = fechaArgentinaISO(timestampPrincipal);
  const temporadaFinalizada = Boolean(
    !upcoming &&
    (config.id === 9 ||
      (ordenadas.length > 0 &&
        ordenadas.every((evento) => {
          const timestamp =
            evento.sessions?.[config.mainSession] || evento.date;
          const fecha = timestamp ? fechaArgentinaISO(timestamp) : null;
          return Boolean(fecha && hoy && fecha < hoy);
        }))),
  );
  const fechaClave = temporadaFinalizada
    ? fechaPrincipal && hoy && fechaPrincipal < hoy
      ? fechaPrincipal
      : fechaArgentinaAnterior()
    : fechaPrincipal;
  const sesiones = carrera
    ? convertirSesionesCalendario(carrera, config)
    : config.id === 8
      ? source?.sesiones || []
      : [];
  const sesionesAjustadas =
    config.id === 6
      ? sesiones.filter(
          (sesion) =>
            !/^(?:pr[aá]ctica|practice|warm.?up)$/i.test(sesion.nombre.trim()),
        )
      : sesiones;
  const fechaActual = carrera
    ? formatearFechaFinDeSemana([
        ...config.sessions.flatMap(({ key }) => {
          const timestamp = carrera.sessions?.[key];
          const fecha = timestamp ? fechaArgentinaISO(timestamp) : null;
          return fecha ? [fecha] : [];
        }),
        ...(carrera.date
          ? [fechaArgentinaISO(carrera.date)].filter((fecha): fecha is string =>
              Boolean(fecha),
            )
          : []),
      ])
    : "";
  const eventoNombre = carrera
    ? [carrera.name, carrera.location].filter(Boolean).join(" - ")
    : `${config.nombre} · calendario no disponible`;

  return {
    id: source?.id ?? config.id,
    nombre: source?.nombre || config.nombre,
    tipo: source?.tipo || "Internacionales",
    bandera: source?.bandera || config.bandera,
    evento: temporadaFinalizada
      ? carrera?.name || "Temporada finalizada"
      : eventoNombre,
    fecha: `Temporada ${season}${carrera?.round ? ` · Ronda ${carrera.round}` : ""}`,
    fecha_actual: fechaActual || null,
    proxima_fecha: fechaClave,
    temporadaFinalizada,
    sesiones: sesionesAjustadas,
    campeonato,
    historial: config.historial,
  };
};

const estaTemporadaFinalizada = (categoria: Categoria) => {
  const hoy = fechaArgentinaActual();
  const proximaFecha = normalizarFechaCategoria(categoria.proxima_fecha);
  return (
    categoria.temporadaFinalizada === true ||
    Boolean(
      hoy &&
      proximaFecha &&
      proximaFecha < hoy &&
      !tieneSesionPendiente(categoria),
    )
  );
};

const FEEDER_SESIONES: {
  key: FeederSessionKey;
  nombre: string;
}[] = [
  { key: "practice", nombre: "Práctica" },
  { key: "qualifying", nombre: "Clasificación" },
  { key: "sprint", nombre: "Carrera Sprint" },
  { key: "feature", nombre: "Carrera Feature" },
];

const convertirSesionesFeeder = (race: FeederRace): Sesion[] =>
  FEEDER_SESIONES.flatMap(({ key, nombre }) => {
    const timestamp = race.sessions[key];
    const fechaHora = timestamp ? new Date(timestamp) : null;
    if (!fechaHora || Number.isNaN(fechaHora.getTime())) return [];

    const formateador = new Intl.DateTimeFormat("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const partes = formateador.formatToParts(fechaHora);
    const dia = partes.find((parte) => parte.type === "weekday")?.value ?? "";
    const hora = `${partes.find((parte) => parte.type === "hour")?.value ?? "--"}:${partes.find((parte) => parte.type === "minute")?.value ?? "--"}`;
    return [
      {
        dia: dia.charAt(0).toUpperCase() + dia.slice(1).replace(/\.$/, ""),
        hora,
        nombre,
        estado: estadoSesionPorReloj(fechaHora.getTime(), nombre),
        detalle: "-",
        tv: "Disney+ / Fox Sports",
      },
    ];
  });

const proximaFechaCarrera = (race: FeederRace) => {
  const fechaFeature = fechaArgentinaISO(race.sessions.feature);
  if (fechaFeature) return fechaFeature;
  return race.meetingEndDate ?? null;
};

const fechaFinDeSemana = (race: FeederRace) => {
  const fechasSesiones = FEEDER_SESIONES.flatMap(({ key }) => {
    const fecha = fechaArgentinaISO(race.sessions[key]);
    return fecha ? [fecha] : [];
  });
  if (fechasSesiones.length > 0) {
    return formatearFechaFinDeSemana(fechasSesiones);
  }
  return formatearFechaFinDeSemana([
    race.meetingStartDate,
    race.meetingEndDate,
  ]);
};

const elegirCarreraActual = (races: FeederRace[]) => {
  const ordenadas = races
    .slice()
    .sort((a, b) =>
      (proximaFechaCarrera(a) || "").localeCompare(
        proximaFechaCarrera(b) || "",
      ),
    );
  const hoy = fechaArgentinaActual();
  return (
    ordenadas.find((race) => {
      const fecha = proximaFechaCarrera(race);
      return fecha !== null && hoy !== null && fecha >= hoy;
    }) ?? ordenadas[ordenadas.length - 1]
  );
};

const crearCategoriaFeeder = (
  data: FeederSeriesData,
  season: string,
  filasSupabase: PilotoCampeonato[],
): Categoria | null => {
  const race = elegirCarreraActual(data.races);
  if (!race) return null;

  const esFormula2 = data.id === "f2";
  const plantelInicial = esFormula2 ? plantelFormula2 : plantelFormula3;
  const posiciones = filasSupabase.length > 0 ? filasSupabase : plantelInicial;
  const pilotoDestacado = esFormula2 ? "varrone" : "colnaghi";
  const pilotos = posiciones.map((fila) => {
    const destacado = fila.piloto.toLowerCase().includes(pilotoDestacado);
    const piloto =
      esFormula2 && destacado
        ? "Nicolás Varrone 🇦🇷"
        : !esFormula2 && destacado
          ? "Mattia Colnaghi 🇦🇷"
          : fila.piloto;

    return { ...fila, piloto, destacado };
  });
  const hoy = fechaArgentinaActual();
  const temporadaFinalizada = !data.races.some((carrera) => {
    const fecha = proximaFechaCarrera(carrera);
    return fecha !== null && hoy !== null && fecha >= hoy;
  });

  return {
    id: data.id,
    nombre: esFormula2 ? "Fórmula 2" : "Fórmula 3",
    tipo: "Internacionales",
    bandera: "🏎️",
    evento: `${race.name} - ${race.location}`,
    fecha: `Temporada ${season} · Ronda ${race.round}`,
    fecha_actual: fechaFinDeSemana(race),
    proxima_fecha: proximaFechaCarrera(race),
    temporadaFinalizada,
    sesiones: convertirSesionesFeeder(race),
    campeonato: pilotos,
    campeonatoEsPlantel: filasSupabase.length === 0,
    historial: esFormula2 ? campeonesFormula2 : campeonesFormula3,
  };
};

type ApiRace = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit?: {
    Location?: {
      locality?: string;
    };
  };
  FirstPractice?: ApiSession;
  SecondPractice?: ApiSession;
  ThirdPractice?: ApiSession;
  Qualifying?: ApiSession;
  Sprint?: ApiSession;
  SprintQualifying?: ApiSession;
};

type ApiRaceResponse = {
  MRData?: {
    RaceTable?: {
      Races?: ApiRace[];
    };
  };
};

export default function BanderaRojaHome() {
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("Todas");
  const [categoriasBD, setCategoriasBD] = useState<Categoria[]>(() =>
    crearCategoriasActivasRespaldo(true),
  );
  const [fechaHoyISO, setFechaHoyISO] = useState<string | null>(null);
  const [categoriaF1, setCategoriaF1] = useState<Categoria | null>(null);
  const [categoriasFeeder, setCategoriasFeeder] = useState<Categoria[]>([]);
  const [categoriaIndyCar, setCategoriaIndyCar] = useState<Categoria | null>(
    null,
  );
  const [categoriasInternacionalesExtra, setCategoriasInternacionalesExtra] =
    useState<Categoria[]>([]);
  const [categoriaWRC, setCategoriaWRC] = useState<Categoria | null>(null);
  const [categoriaSeleccionadaId, setCategoriaSeleccionadaId] = useState<
    string | null
  >(null);
  const [categoriaSinDatosSeleccionada, setCategoriaSinDatosSeleccionada] =
    useState<string | null>(null);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [grupoPaisAbierto, setGrupoPaisAbierto] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const cargarCategorias = async () => {
      const fechaHoy = fechaArgentinaISO(new Date().toISOString());
      fechaHoyArgentinaCache = fechaHoy;
      setFechaHoyISO(fechaHoy);
      const fechaDefinicionActiva = Boolean(
        fechaHoy && "2026-12-13" >= fechaHoy,
      );
      const categoriasActivasRespaldo = crearCategoriasActivasRespaldo(
        fechaDefinicionActiva,
      );
      setCategoriasBD(categoriasActivasRespaldo);
      let categorias: Categoria[] = [];
      try {
        const { data, error } = await supabase
          .from("categorias")
          .select("*, sesiones(*), campeonatos(*)");
        console.log("DATOS SUPABASE:", data);

        if (error) {
          console.error("Error al cargar las categorías:", error);
        } else {
          categorias = ((data || []) as CategoriaConRelaciones[]).map(
            ({ sesiones, campeonatos, ...categoria }) => {
              const esACTC = Boolean(obtenerSlugCategoriaACTC(categoria));
              const filasCampeonato = mapearCampeonatoSupabase(
                campeonatos || [],
              );
              const copaDeOroSupabase = filasCampeonato.filter((fila) =>
                fila.subtabla?.toLowerCase().includes("oro"),
              );
              const campeonatoGeneralSupabase = filasCampeonato.filter(
                (fila) => {
                  const subtabla = fila.subtabla?.toLowerCase() || "";
                  return (
                    subtabla.includes("regular") || subtabla.includes("general")
                  );
                },
              );
              const filasSinSubtabla = filasCampeonato.some((fila) =>
                Boolean(fila.subtabla?.trim()),
              )
                ? []
                : filasCampeonato;

              return {
                ...categoria,
                sesiones:
                  Number(categoria.id) === 7 || /nascar/i.test(categoria.nombre)
                    ? filtrarSesionesNASCAR(
                        (sesiones || [])
                          .slice()
                          .sort((a, b) => a.orden - b.orden),
                      )
                    : (sesiones || [])
                        .slice()
                        .sort((a, b) => a.orden - b.orden),
                campeonato: filasCampeonato,
                copaDeOro: esACTC
                  ? copaDeOroSupabase.length > 0
                    ? copaDeOroSupabase
                    : categoria.copaDeOro?.length
                      ? categoria.copaDeOro
                      : filasSinSubtabla
                  : categoria.copaDeOro,
                campeonatoGeneral: esACTC
                  ? campeonatoGeneralSupabase.length > 0
                    ? campeonatoGeneralSupabase
                    : categoria.campeonatoGeneral?.length
                      ? categoria.campeonatoGeneral
                      : filasSinSubtabla
                  : categoria.campeonatoGeneral,
              };
            },
          );
        }
      } catch (error) {
        console.error("Error al cargar las categorías:", error);
      }

      if (!categorias.some(esCategoriaTCPK)) {
        categorias = [
          ...categorias,
          {
            id: "tcpk",
            nombre: "TC Pick Up",
            tipo: "Nacionales",
            bandera: "🇦🇷",
            evento: "Calendario 2026",
            fecha: "Temporada 2026",
            temporadaFinalizada: false,
            sesiones: [],
            historial: campeonesTCPK.map(({ anio, piloto, auto }) => ({
              anio,
              campeon: piloto,
              auto,
            })),
          },
        ];
      } else {
        categorias = categorias.map((categoria) =>
          esCategoriaTCPK(categoria)
            ? {
                ...categoria,
                nombre: categoria.nombre || "TC Pick Up",
                tipo: "Nacionales",
                bandera: categoria.bandera || "🇦🇷",
                temporadaFinalizada: categoria.temporadaFinalizada ?? false,
              }
            : categoria,
        );
      }

      if (!categorias.some(esCategoriaTCPPK)) {
        categorias = [
          ...categorias,
          {
            id: "tcppk",
            nombre: "TC Pista Pick Up",
            tipo: "Nacionales",
            bandera: "🇦🇷",
            evento: "Calendario 2026",
            fecha: "Temporada 2026",
            temporadaFinalizada: false,
            sesiones: [],
            historial: campeonesTCPPK.map(({ anio, piloto, auto }) => ({
              anio,
              campeon: piloto,
              auto,
            })),
          },
        ];
      } else {
        categorias = categorias.map((categoria) =>
          esCategoriaTCPPK(categoria)
            ? {
                ...categoria,
                nombre: categoria.nombre || "TC Pista Pick Up",
                tipo: "Nacionales",
                bandera: categoria.bandera || "🇦🇷",
                temporadaFinalizada: categoria.temporadaFinalizada ?? false,
              }
            : categoria,
        );
      }

      if (!categorias.some(esCategoriaTC2000)) {
        categorias = [
          ...categorias,
          {
            id: "tc2000",
            nombre: "TC2000",
            tipo: "Nacionales",
            bandera: "🇦🇷",
            evento: "Calendario 2026",
            fecha: "Temporada 2026",
            temporadaFinalizada: false,
            sesiones: [],
            historial: campeonesTC2000.map(({ anio, piloto, auto }) => ({
              anio,
              campeon: piloto,
              auto,
            })),
          },
        ];
      } else {
        categorias = categorias.map((categoria) =>
          esCategoriaTC2000(categoria)
            ? {
                ...categoria,
                nombre: categoria.nombre || "TC2000",
                tipo: "Nacionales",
                bandera: categoria.bandera || "🇦🇷",
                temporadaFinalizada: categoria.temporadaFinalizada ?? false,
              }
            : categoria,
        );
      }

      const agendasPickUpDuplicadas = sonMismasSesiones(
        categorias.find(esCategoriaTCPK)?.sesiones || [],
        categorias.find(esCategoriaTCPPK)?.sesiones || [],
      );
      categorias = categorias.map((categoria) => {
        const respaldo = categoriasActivasRespaldo.find(
          (item) =>
            obtenerClaveCategoria(item) === obtenerClaveCategoria(categoria),
        );
        if (!respaldo) return categoria;
        return {
          ...respaldo,
          ...categoria,
          nombre: categoria.nombre || respaldo.nombre,
          tipo: "Nacionales",
          bandera: categoria.bandera || respaldo.bandera,
          evento: respaldo.evento,
          fecha: respaldo.fecha,
          fecha_actual: respaldo.fecha_actual,
          proxima_fecha: respaldo.proxima_fecha,
          temporadaFinalizada: respaldo.temporadaFinalizada,
          sesiones: respaldo.temporadaFinalizada
            ? []
            : esCategoriaTCPPK(categoria) && agendasPickUpDuplicadas
              ? sesionesPistaPickUpRespaldo
              : categoria.sesiones?.length
                ? categoria.sesiones
                : respaldo.sesiones,
        };
      });

      if (cancelled) return;
      setCategoriasBD(categorias);
      const categoriasACTC: ActcData["categoria"][] = [
        "tc",
        "tcp",
        "tcm",
        "tcpm",
        "tcpk",
        "tcppk",
      ];
      const cargarDatosACTC = async (slug: ActcData["categoria"]) => {
        try {
          const response = await fetch(
            `/api/actc?categoria=${encodeURIComponent(slug)}`,
            { cache: "no-store" },
          );
          if (!response.ok) {
            throw new Error(`El servicio ACTC respondió ${response.status}.`);
          }
          const payload: ActcResponse = await response.json();
          if (!payload.ok || !payload.data || cancelled) return;

          const data: ActcData = {
            ...payload.data,
            categoria: slug,
            copaDeOro: Array.isArray(payload.data.copaDeOro)
              ? payload.data.copaDeOro
              : [],
            campeonatoGeneral: Array.isArray(payload.data.campeonatoGeneral)
              ? payload.data.campeonatoGeneral
              : [],
            sesiones: Array.isArray(payload.data.sesiones)
              ? payload.data.sesiones
              : [],
            temporadas: Array.isArray(payload.data.temporadas)
              ? payload.data.temporadas
              : [],
            temporadaFinalizada: payload.data.temporadaFinalizada === true,
          };
          const source = categorias.find(
            (categoria) => obtenerSlugCategoriaACTC(categoria) === slug,
          );
          const enriquecerACTC = (categoria: Categoria): Categoria =>
            obtenerSlugCategoriaACTC(categoria) === slug
              ? aplicarDatosACTC(categoria, data, source)
              : categoria;

          setCategoriasBD((actuales) => actuales.map(enriquecerACTC));
          setCategoriaF1((actual) =>
            actual ? enriquecerACTC(actual) : actual,
          );
          setCategoriasFeeder((actuales) => actuales.map(enriquecerACTC));
          setCategoriaIndyCar((actual) =>
            actual ? enriquecerACTC(actual) : actual,
          );
          setCategoriasInternacionalesExtra((actuales) =>
            actuales.map(enriquecerACTC),
          );
          setCategoriaWRC((actual) =>
            actual ? enriquecerACTC(actual) : actual,
          );
        } catch (error) {
          console.error(`Error al cargar los datos ACTC de ${slug}:`, error);
        }
      };
      categoriasACTC.forEach((slug) => {
        void cargarDatosACTC(slug);
      });

      const categoriaWRCSupabase = categorias.find(
        (categoria) =>
          Number(categoria.id) === 11 ||
          categoria.nombre.toLowerCase().includes("wrc") ||
          categoria.nombre.toLowerCase().includes("rally"),
      );
      const categoriaWRCFinalizada = crearCategoriaWRC(categoriaWRCSupabase);
      setCategoriaWRC(categoriaWRCFinalizada);
      void (async () => {
        const proximaTemporada = new Date().getFullYear() + 1;
        try {
          const response = await fetch(
            `https://www.thesportsdb.com/api/v1/json/3/eventsseason.php?id=4409&s=${proximaTemporada}`,
          );
          if (!response.ok) {
            throw new Error(
              `TheSportsDB respondió con estado ${response.status}.`,
            );
          }
          const payload: WRCSeasonResponse = await response.json();
          const hoy = fechaArgentinaActual();
          const proximoEvento = (payload.events || [])
            .filter((evento) => {
              const fecha = normalizarFechaCategoria(evento.dateEvent);
              return Boolean(fecha && hoy && fecha >= hoy);
            })
            .sort((a, b) =>
              (a.dateEvent || "").localeCompare(b.dateEvent || ""),
            )[0];
          if (!cancelled && proximoEvento) {
            setCategoriaWRC(
              crearCategoriaWRC(categoriaWRCSupabase, proximoEvento),
            );
          }
        } catch {
          return;
        }
      })();
      const categoriaIndySupabase = categorias.find(esCategoriaIndyCar);
      if (categoriaIndySupabase) {
        setCategoriaIndyCar({
          ...categoriaIndySupabase,
          nombre: categoriaIndySupabase.nombre || "IndyCar Series",
          tipo: categoriaIndySupabase.tipo || "Internacionales",
          bandera: categoriaIndySupabase.bandera || "🇺🇸",
        });
      }

      let filasCampeonatosFeeder: CampeonatoSupabase[] = [];
      try {
        const { data, error } = await supabase
          .from("campeonatos")
          .select("*")
          .in("categoria_id", [3, 4, 5, 6, 7, 8, 9]);

        if (error) {
          console.error(
            "Error al cargar las posiciones de Fórmula 2, Fórmula 3 e IndyCar:",
            error,
          );
        } else {
          filasCampeonatosFeeder = (data || []) as CampeonatoSupabase[];
        }
      } catch (error) {
        console.error(
          "Error al cargar las posiciones de Fórmula 2, Fórmula 3 e IndyCar:",
          error,
        );
      }

      const filasCampeonatoIndyCar = mapearCampeonatoSupabase(
        filasCampeonatosFeeder.filter(
          (fila) => Number(fila.categoria_id) === 5,
        ),
      );
      try {
        const temporada = new Date().getFullYear();
        const response = await fetch(
          `https://site.api.espn.com/apis/site/v2/sports/racing/irl/scoreboard?dates=${temporada}&limit=1000`,
        );
        if (!response.ok) {
          throw new Error(
            `ESPN respondió con estado ${response.status} al cargar IndyCar.`,
          );
        }
        const payload: IndyCarScoreboard = await response.json();
        if (cancelled) return;
        const season =
          payload.leagues?.[0]?.season?.year ?? new Date().getFullYear();
        setCategoriaIndyCar(
          aplicarResultadosSupabase(
            construirCategoriaIndyCar(
              categoriaIndySupabase,
              payload.events ?? [],
              season,
              filasCampeonatoIndyCar,
            ),
            categoriaIndySupabase,
          ),
        );
      } catch (error) {
        console.error("Error al cargar IndyCar desde ESPN:", error);
        if (!cancelled) {
          setCategoriaIndyCar(
            categoriaIndySupabase
              ? {
                  ...categoriaIndySupabase,
                  nombre: categoriaIndySupabase.nombre || "IndyCar Series",
                  tipo: categoriaIndySupabase.tipo || "Internacionales",
                  bandera: categoriaIndySupabase.bandera || "🇺🇸",
                  campeonato: filasCampeonatoIndyCar,
                  historial: campeonesIndyCar.map(
                    ({ anio, campeon, auto }) => ({
                      anio,
                      campeon,
                      auto,
                    }),
                  ),
                }
              : construirCategoriaIndyCar(
                  undefined,
                  [],
                  new Date().getFullYear(),
                  filasCampeonatoIndyCar,
                ),
          );
        }
      }

      const temporadaInternacional = new Date().getFullYear();
      const cargarFeed = async <T,>(
        url: string,
        etiqueta: string,
      ): Promise<T | null> => {
        try {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(
              `El servicio respondió con estado ${response.status}.`,
            );
          }
          return (await response.json()) as T;
        } catch (error) {
          console.error(`Error al cargar el calendario de ${etiqueta}:`, error);
          return null;
        }
      };
      const [motoGPPayload, nascarPayload, formulaEPayload] = await Promise.all(
        [
          cargarFeed<SessionCalendarResponse>(
            `https://raw.githubusercontent.com/sportstimes/f1/main/_db/motogp/${temporadaInternacional}.json`,
            "MotoGP",
          ),
          cargarFeed<IndyCarScoreboard>(
            `https://site.api.espn.com/apis/site/v2/sports/racing/nascar-premier/scoreboard?dates=${temporadaInternacional}&limit=1000`,
            "NASCAR Cup Series",
          ),
          cargarFeed<SessionCalendarResponse>(
            `https://raw.githubusercontent.com/sportstimes/f1/main/_db/fe/${temporadaInternacional}.json`,
            "Fórmula E",
          ),
        ],
      );
      if (cancelled) return;

      const nascarRaces = (nascarPayload?.events || [])
        .filter((evento) => Boolean(evento.date))
        .map(
          (evento): SessionCalendarRace => ({
            name: evento.name,
            date: evento.date,
            sessions: { race: evento.date },
            fallbackSessions: crearFallbackNASCAR(evento)[0].fallbackSessions,
            winner: obtenerGanadorESPN(evento),
            status:
              evento.competitions?.[0]?.status?.type?.state ??
              evento.status?.type?.state,
          }),
        );
      const calendarsById: Record<number, SessionCalendarRace[]> = {
        6: motoGPPayload?.races || [],
        7: nascarRaces,
        8: [],
        9: formulaEPayload?.races || [],
      };
      const fallbackById: Record<number, SessionCalendarRace[]> = {
        6: crearFallbackMotoGP(),
        7: crearFallbackNASCAR(),
        8: [],
        9: crearFallbackFormulaE(),
      };
      setCategoriasInternacionalesExtra(
        SERIES_INTERNACIONALES.map((config) => {
          const source = categorias.find(
            (categoria) => Number(categoria.id) === config.id,
          );
          const campeonato = mapearCampeonatoSupabase(
            filasCampeonatosFeeder.filter(
              (fila) => Number(fila.categoria_id) === config.id,
            ),
          );
          return aplicarResultadosSupabase(
            construirCategoriaCalendario(
              source,
              config,
              calendarsById[config.id] || [],
              temporadaInternacional,
              campeonato,
              fallbackById[config.id] || [],
            ),
            source,
          );
        }),
      );

      try {
        const temporada = String(new Date().getFullYear());
        const response = await fetch(`/api/feeder-series?season=${temporada}`);
        if (!response.ok) {
          throw new Error(
            `El servicio de Fórmula 2/3 respondió con estado ${response.status}.`,
          );
        }

        const payload: FeederSeriesResponse = await response.json();
        if (cancelled) return;
        const categoriasFeederNuevas: Categoria[] = payload.series.flatMap(
          (serie) => {
            serie.errors.forEach((message) => console.error(message));
            const filasSupabase = filasCampeonatosFeeder
              .filter(
                (fila) =>
                  Number(fila.categoria_id) === (serie.id === "f2" ? 3 : 4),
              )
              .flatMap((fila, index): PilotoCampeonato[] => {
                const pos = Number(fila.pos);
                const puntos = fila.puntos ?? fila.pts;
                const puntosNumericos =
                  puntos == null || puntos === "" ? null : Number(puntos);
                if (!fila.piloto || !Number.isFinite(pos)) return [];
                return [
                  {
                    pos: pos || index + 1,
                    piloto: fila.piloto,
                    equipo: fila.equipo || "—",
                    puntos:
                      puntosNumericos !== null &&
                      Number.isFinite(puntosNumericos)
                        ? puntosNumericos
                        : null,
                    victorias:
                      fila.victorias == null
                        ? undefined
                        : Number(fila.victorias),
                    subtabla: fila.subtabla ?? undefined,
                  },
                ];
              })
              .sort((a, b) => a.pos - b.pos);
            const categoria = crearCategoriaFeeder(
              serie,
              payload.season,
              filasSupabase,
            );
            if (!categoria) return [];
            const categoriaSupabase = categorias.find(
              (item) => Number(item.id) === (serie.id === "f2" ? 3 : 4),
            );
            return [aplicarResultadosSupabase(categoria, categoriaSupabase)];
          },
        );
        setCategoriasFeeder(categoriasFeederNuevas);
      } catch (error) {
        console.error("Error al cargar Fórmula 2 y Fórmula 3:", error);
      }

      const temporadasF1Promise = fetch("/api/f1/temporadas", {
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `El servicio de temporadas de F1 respondió con estado ${response.status}.`,
            );
          }
          const payload: F1TemporadasResponse = await response.json();
          if (!payload.ok || !payload.data) {
            throw new Error(
              "El servicio de temporadas de F1 devolvió datos inválidos.",
            );
          }
          return Array.isArray(payload.data.temporadas)
            ? payload.data.temporadas
            : [];
        })
        .catch((error: unknown) => {
          console.error("Error al cargar las temporadas de F1:", error);
          return [] as TemporadaCategoria[];
        });

      try {
        const raceResponse = await fetch(
          "https://api.jolpi.ca/ergast/f1/current/next.json",
        );
        let race: ApiRace | undefined;

        if (raceResponse.ok) {
          const raceData: ApiRaceResponse = await raceResponse.json();
          race = raceData.MRData?.RaceTable?.Races?.[0];
        }

        if (!race) {
          const nextSeason = new Date().getFullYear() + 1;
          const nextSeasonRes = await fetch(
            `https://api.jolpi.ca/ergast/f1/${nextSeason}/1.json`,
          );
          if (nextSeasonRes.ok) {
            const nextData: ApiRaceResponse = await nextSeasonRes.json();
            race = nextData.MRData?.RaceTable?.Races?.[0];
          }
        }

        if (race) {
          const sesionesApi: {
            nombre: string;
            sesion?: ApiSession;
          }[] = [
            { nombre: "Práctica 1", sesion: race.FirstPractice },
            { nombre: "Práctica 2", sesion: race.SecondPractice },
            { nombre: "Práctica 3", sesion: race.ThirdPractice },
            { nombre: "Clasificación Sprint", sesion: race.SprintQualifying },
            { nombre: "Sprint", sesion: race.Sprint },
            { nombre: "Clasificación", sesion: race.Qualifying },
            { nombre: "Carrera", sesion: { date: race.date, time: race.time } },
          ];
          const timestampSesion = (sesion: ApiSession) => {
            const time = sesion.time || "00:00:00Z";
            const isoTime = /(?:Z|[+-]\d{2}:\d{2})$/i.test(time)
              ? time
              : `${time}Z`;
            return new Date(`${sesion.date}T${isoTime}`).getTime();
          };
          const sesiones = sesionesApi
            .filter(
              (entrada): entrada is { nombre: string; sesion: ApiSession } =>
                Boolean(entrada.sesion?.date),
            )
            .sort(
              (a, b) => timestampSesion(a.sesion) - timestampSesion(b.sesion),
            )
            .map(({ nombre, sesion }) => {
              const time = sesion.time || "00:00:00Z";
              const isoTime = /(?:Z|[+-]\d{2}:\d{2})$/i.test(time)
                ? time
                : `${time}Z`;
              const fechaHora = new Date(`${sesion.date}T${isoTime}`);
              const dia = new Intl.DateTimeFormat("es-AR", {
                timeZone: "America/Argentina/Buenos_Aires",
                weekday: "short",
              })
                .format(fechaHora)
                .replace(/\.$/, "");
              const hora = sesion.time
                ? new Intl.DateTimeFormat("es-AR", {
                    timeZone: "America/Argentina/Buenos_Aires",
                    hour: "2-digit",
                    minute: "2-digit",
                    hourCycle: "h23",
                  }).format(fechaHora)
                : "--:--";
              const estado = estadoSesionPorReloj(
                timestampSesion(sesion),
                nombre,
              );

              return {
                dia: dia.charAt(0).toUpperCase() + dia.slice(1),
                hora,
                nombre,
                estado,
                detalle: "-",
                tv: "Disney+ / Fox Sports / F1 TV",
              };
            });

          const categoriaExistente = categorias.find(esCategoriaF1);
          const categoriaActualizada = aplicarResultadosSupabase(
            {
              id: categoriaExistente?.id || "f1",
              nombre: categoriaExistente?.nombre || "Fórmula 1",
              tipo: categoriaExistente?.tipo || "Internacionales",
              bandera: categoriaExistente?.bandera || "🏁",
              evento: race.Circuit?.Location?.locality
                ? `${race.raceName} - ${race.Circuit.Location.locality}`
                : race.raceName,
              fecha: `Ronda ${race.round} de ${race.season}`,
              enVivo: false,
              sesiones,
              campeonato: categoriaExistente?.campeonato || [],
              campeonatoEscuderiasActual:
                categoriaExistente?.campeonatoEscuderiasActual || [],
              historial: categoriaExistente?.historial || [],
              temporadas: await temporadasF1Promise,
              temporadaFinalizada:
                categoriaExistente?.temporadaFinalizada ?? true,
              fecha_actual: formatearFechaFinDeSemana([
                race.date,
                ...sesionesApi.map(({ sesion }) => sesion?.date),
              ]),
              proxima_fecha: race.date,
            },
            categoriaExistente,
          );

          if (!cancelled) setCategoriaF1(categoriaActualizada);
        } else {
          const categoriaF1Supabase = categorias.find(esCategoriaF1);
          if (!cancelled && categoriaF1Supabase) {
            setCategoriaF1({
              ...categoriaF1Supabase,
              id: categoriaF1Supabase.id || 10,
              nombre: categoriaF1Supabase.nombre || "Fórmula 1",
              tipo: categoriaF1Supabase.tipo || "Internacionales",
              bandera: categoriaF1Supabase.bandera || "🏁",
              evento: "Temporada Finalizada",
              fecha_actual: "Finalizado",
              temporadaFinalizada: true,
              sesiones: [],
              campeonato: categoriaF1Supabase.campeonato || [],
              temporadas: await temporadasF1Promise,
            });
          }
        }
      } catch {
        const categoriaF1Supabase = categorias.find(esCategoriaF1);
        if (!cancelled && categoriaF1Supabase) {
          setCategoriaF1({
            ...categoriaF1Supabase,
            id: categoriaF1Supabase.id || 10,
            nombre: categoriaF1Supabase.nombre || "Fórmula 1",
            tipo: categoriaF1Supabase.tipo || "Internacionales",
            bandera: categoriaF1Supabase.bandera || "🏁",
            evento: "Temporada Finalizada",
            fecha_actual: "Finalizado",
            temporadaFinalizada: true,
            sesiones: [],
            campeonato: categoriaF1Supabase.campeonato || [],
            temporadas: await temporadasF1Promise,
          });
        }
      }

      const categoriasScrapeables: Pick<Categoria, "id" | "nombre">[] = [
        ...categorias,
        { id: 10, nombre: "Fórmula 1" },
        { id: 3, nombre: "Fórmula 2" },
        { id: 4, nombre: "Fórmula 3" },
        { id: 5, nombre: "IndyCar" },
        { id: 6, nombre: "MotoGP" },
        { id: 7, nombre: "NASCAR Cup" },
        { id: 8, nombre: "WEC" },
        { id: 9, nombre: "Fórmula E" },
        { id: 11, nombre: "WRC" },
      ];
      const slugsMotorsport = [
        ...new Set([
          "f1",
          ...categoriasScrapeables.flatMap((categoria) => {
            const slug = obtenerSlugMotorsport(categoria);
            return slug && slug !== "tc2000" ? [slug] : [];
          }),
        ]),
      ];
      const datosMotorsport = new Map<string, MotorsportData>();
      const datosTC2000Promise = fetch("/api/tc2000", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `El servicio de TC2000 respondió con estado ${response.status}.`,
            );
          }
          const payload: TC2000Response = await response.json();
          if (!payload.ok || !payload.data) return null;
          return {
            ...payload.data,
            campeonato: Array.isArray(payload.data.campeonato)
              ? payload.data.campeonato
              : [],
            temporadas: Array.isArray(payload.data.temporadas)
              ? payload.data.temporadas
              : [],
            sesiones: Array.isArray(payload.data.sesiones)
              ? payload.data.sesiones
              : [],
          };
        })
        .catch((error: unknown) => {
          console.error("Error al cargar los datos de TC2000:", error);
          return null;
        });
      const datosTNPromise = fetch("/api/tn", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `El servicio de APAT respondió con estado ${response.status}.`,
            );
          }
          const payload: TNResponse = await response.json();
          if (!payload.ok || !payload.data) return null;
          return {
            ...payload.data,
            campeonatoClase3: Array.isArray(payload.data.campeonatoClase3)
              ? payload.data.campeonatoClase3
              : [],
            campeonatoClase2: Array.isArray(payload.data.campeonatoClase2)
              ? payload.data.campeonatoClase2
              : [],
            calendario: Array.isArray(payload.data.calendario)
              ? payload.data.calendario
              : [],
            temporadas: Array.isArray(payload.data.temporadas)
              ? payload.data.temporadas
              : [],
          };
        })
        .catch((error: unknown) => {
          console.error("Error al cargar los datos de APAT:", error);
          return null;
        });
      await Promise.all(
        slugsMotorsport.map(async (slug) => {
          try {
            const response = await fetch(
              `/api/motorsport?categoria=${encodeURIComponent(slug)}`,
            );
            if (!response.ok) return;
            const payload: MotorsportResponse = await response.json();
            if (payload.ok && payload.data) {
              datosMotorsport.set(slug, payload.data);
            }
          } catch {
            return;
          }
        }),
      );
      const [datosTC2000, datosTN] = await Promise.all([
        datosTC2000Promise,
        datosTNPromise,
      ]);
      if (cancelled) return;

      const enriquecerCategoria = (categoria: Categoria): Categoria => {
        if (datosTN && esCategoriaTurismoNacional(categoria)) {
          const source = categorias.find(esCategoriaTurismoNacional);
          return aplicarDatosTN(categoria, datosTN, source);
        }
        if (datosTC2000 && esCategoriaTC2000(categoria)) {
          const source = categorias.find(esCategoriaTC2000);
          return aplicarDatosTC2000(categoria, datosTC2000, source);
        }
        if (esCategoriaF1(categoria)) {
          const data = datosMotorsport.get("f1");
          if (!data) return categoria;
          const source = categorias.find(esCategoriaF1);
          return complementarResultadosF1(categoria, data, source);
        }
        const slug = obtenerSlugMotorsport(categoria);
        const data = slug ? datosMotorsport.get(slug) : undefined;
        if (!slug || !data) return categoria;
        const source = categorias.find(
          (item) => obtenerSlugMotorsport(item) === slug,
        );
        if (esCategoriaIndyCar(categoria)) {
          return aplicarSoloCampeonatoMotorsport(categoria, data, source);
        }
        if (slug === "nascar") {
          return aplicarDatosNASCAR(categoria, data, source);
        }
        return aplicarDatosMotorsport(categoria, data, source);
      };

      setCategoriasBD((actuales) => actuales.map(enriquecerCategoria));
      setCategoriaF1((actual) =>
        actual ? enriquecerCategoria(actual) : actual,
      );
      setCategoriasFeeder((actuales) => actuales.map(enriquecerCategoria));
      setCategoriaIndyCar((actual) =>
        actual ? enriquecerCategoria(actual) : actual,
      );
      setCategoriasInternacionalesExtra((actuales) =>
        actuales.map(enriquecerCategoria),
      );
      setCategoriaWRC((actual) =>
        actual ? enriquecerCategoria(actual) : actual,
      );
    };

    void cargarCategorias();

    return () => {
      cancelled = true;
    };
  }, []);

  const terminoBusqueda = busqueda.trim().toLowerCase();
  const categoriasCombinadas = new Map<string, Categoria>();
  categoriasBD.forEach((categoria) => {
    categoriasCombinadas.set(obtenerClaveCategoria(categoria), categoria);
  });
  [
    ...(categoriaF1 ? [categoriaF1] : []),
    ...categoriasFeeder,
    ...(categoriaIndyCar ? [categoriaIndyCar] : []),
    ...categoriasInternacionalesExtra,
    ...(categoriaWRC ? [categoriaWRC] : []),
  ].forEach((categoria) => {
    categoriasCombinadas.set(obtenerClaveCategoria(categoria), categoria);
  });
  const categoriasFinales = [...categoriasCombinadas.values()]
    .map(completarHistorialCategoria)
    .map(finalizarTemporadaNacionalSinFechasFuturas)
    .sort((a, b) => {
      const fechaA = normalizarFechaCategoria(a.proxima_fecha);
      const fechaB = normalizarFechaCategoria(b.proxima_fecha);
      if (!fechaA) return fechaB ? 1 : 0;
      if (!fechaB) return -1;
      return fechaA.localeCompare(fechaB);
    });
  const todasLasTemporadasFinalizadas =
    categoriasFinales.length > 0 &&
    categoriasFinales.every(
      (categoria) => categoria.temporadaFinalizada === true,
    );
  const categoriasActivas = ordenarCategoriasProximas(
    categoriasFinales.filter((categoria) => {
      const proximaFecha = normalizarFechaCategoria(categoria.proxima_fecha);
      const hoy = fechaArgentinaActual();
      const fechaActiva = Boolean(proximaFecha && hoy && proximaFecha >= hoy);
      return (
        categoria.temporadaFinalizada === false ||
        fechaActiva ||
        tieneSesionPendiente(categoria)
      );
    }),
  );
  const categoriasFiltradas = categoriasActivas.filter((categoria) => {
    if (filtroTipo === "Nacionales" && !esCategoriaNacional(categoria)) {
      return false;
    }
    if (filtroTipo === "Internacionales" && esCategoriaNacional(categoria)) {
      return false;
    }
    if (
      terminoBusqueda &&
      ![
        categoria.nombre,
        categoria.evento,
        ...(categoria.campeonato || []).map((fila) => fila.piloto),
      ].some((texto) => texto.toLowerCase().includes(terminoBusqueda))
    ) {
      return false;
    }
    return true;
  });
  const categoriaSeleccionada =
    categoriasFinales.find(
      (categoria) => String(categoria.id) === categoriaSeleccionadaId,
    ) ?? null;
  const categoriaSeleccionadaVencida =
    categoriaSeleccionada &&
    tieneFechaNacionalVencida(
      categoriaSeleccionada,
      fechaHoyISO ? new Date(`${fechaHoyISO}T12:00:00Z`) : undefined,
    );
  const categoriaSeleccionadaConDetalleTN = Boolean(
    categoriaSeleccionada &&
    esCategoriaTurismoNacional(categoriaSeleccionada) &&
    (categoriaSeleccionada.temporadaFinalizada ||
      categoriaSeleccionada.calendarioTN?.length ||
      categoriaSeleccionada.temporadas?.length),
  );
  const categoriaSeleccionadaConTemporadasACTC = Boolean(
    categoriaSeleccionada && obtenerSlugCategoriaACTC(categoriaSeleccionada),
  );
  const categoriaSeleccionadaConTemporadasF1 = Boolean(
    categoriaSeleccionada &&
    esCategoriaF1(categoriaSeleccionada) &&
    categoriaSeleccionada.temporadas?.length,
  );
  const categoriaSeleccionadaTCPK = Boolean(
    categoriaSeleccionada && esCategoriaTCPK(categoriaSeleccionada),
  );
  const categoriaSeleccionadaTCPPK = Boolean(
    categoriaSeleccionada && esCategoriaTCPPK(categoriaSeleccionada),
  );
  const categoriaSeleccionadaTC2000 = Boolean(
    categoriaSeleccionada && esCategoriaTC2000(categoriaSeleccionada),
  );
  const gruposPaises = gruposFiltroPais.map(({ opciones, ...grupo }) => ({
    ...grupo,
    categorias: opciones.map((opcion) => {
      const categoria = categoriasFinales.find(opcion.coincide);
      return { etiqueta: opcion.etiqueta, categoria };
    }),
  }));

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100">
      {menuAbierto && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          aria-label="Cerrar filtros por país"
          onClick={() => setMenuAbierto(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 overflow-y-auto border-r border-slate-800 bg-slate-900 p-4 transition-transform ${
          menuAbierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm font-black uppercase tracking-wide">
            Filtros por país
          </span>
          <button
            type="button"
            className="rounded px-2 py-1 text-slate-400 hover:bg-slate-800 md:hidden"
            onClick={() => setMenuAbierto(false)}
            aria-label="Cerrar filtros por país"
          >
            ✕
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setCategoriaSeleccionadaId(null);
            setCategoriaSinDatosSeleccionada(null);
            setMenuAbierto(false);
          }}
          className={`mb-5 w-full rounded border px-3 py-2 text-left text-sm font-bold ${
            categoriaSeleccionadaId === null
              ? "border-red-500 bg-red-950/60 text-white"
              : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
        >
          🏠 Inicio (Próximas fechas)
        </button>

        <div className="space-y-2">
          {gruposPaises.map((grupo) => {
            const abierto = grupoPaisAbierto === grupo.id;
            return (
              <section
                key={grupo.id}
                className="overflow-hidden rounded border border-slate-800 bg-slate-950/50"
              >
                <button
                  type="button"
                  onClick={() => setGrupoPaisAbierto(abierto ? null : grupo.id)}
                  className="flex w-full items-center gap-3 px-3 py-3 text-left text-xs font-black tracking-wide text-white transition hover:bg-slate-800"
                  aria-expanded={abierto}
                  aria-controls={`categorias-${grupo.id}`}
                >
                  <span className="text-base" aria-hidden="true">
                    {grupo.icono}
                  </span>
                  <span className="flex-1">{grupo.nombre}</span>
                  <span
                    className={`text-lg leading-none text-slate-400 transition-transform ${
                      abierto ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  >
                    ⌄
                  </span>
                </button>
                {abierto && (
                  <ul
                    id={`categorias-${grupo.id}`}
                    className="divide-y divide-slate-800/80 border-t border-slate-800"
                  >
                    {grupo.categorias.map(({ categoria, etiqueta }) => {
                      if (!categoria) {
                        return (
                          <li key={etiqueta}>
                            <button
                              type="button"
                              onClick={() => {
                                setCategoriaSeleccionadaId(null);
                                setCategoriaSinDatosSeleccionada(etiqueta);
                                setMenuAbierto(false);
                              }}
                              className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs transition ${
                                categoriaSinDatosSeleccionada === etiqueta
                                  ? "bg-red-950/60 text-slate-300"
                                  : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                              }`}
                            >
                              <span className="flex-1">{etiqueta}</span>
                              <span className="text-[9px] font-bold uppercase">
                                Sin datos
                              </span>
                            </button>
                          </li>
                        );
                      }

                      const finalizada = estaTemporadaFinalizada(categoria);
                      const seleccionada =
                        String(categoria.id) === categoriaSeleccionadaId;
                      return (
                        <li key={categoria.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setCategoriaSeleccionadaId(String(categoria.id));
                              setCategoriaSinDatosSeleccionada(null);
                              setMenuAbierto(false);
                            }}
                            className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs transition ${
                              seleccionada
                                ? "bg-red-950/60 text-white"
                                : "text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            <span className="min-w-0 flex-1 font-semibold">
                              {etiqueta}
                            </span>
                            {finalizada && (
                              <span className="shrink-0 rounded bg-slate-700 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-300">
                                Finalizada
                              </span>
                            )}
                            {!finalizada && !categoria.proxima_fecha && (
                              <span className="shrink-0 rounded bg-amber-950/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                                Sin calendario
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </aside>

      <div
        className={`min-h-screen transition-[margin] md:duration-300 ${
          menuAbierto ? "md:ml-72" : "md:ml-0"
        }`}
      >
        <Header
          busqueda={busqueda}
          setBusqueda={setBusqueda}
          filtroTipo={filtroTipo}
          setFiltroTipo={setFiltroTipo}
          onToggleMenu={() => setMenuAbierto((abierto) => !abierto)}
          menuAbierto={menuAbierto}
        />

        <main className="mx-auto max-w-5xl space-y-4 px-2 py-4 sm:px-3">
          {categoriaSinDatosSeleccionada ? (
            <section
              aria-live="polite"
              className="rounded-lg border border-slate-700 bg-slate-900 px-5 py-8 text-center shadow-md"
            >
              <h2 className="text-base font-black text-white">
                {categoriaSinDatosSeleccionada}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
                Todavía no hay datos disponibles para esta categoría.
              </p>
            </section>
          ) : categoriaSeleccionada ? (
            categoriaSeleccionadaVencida ||
            categoriaSeleccionadaConDetalleTN ||
            categoriaSeleccionadaConTemporadasACTC ||
            categoriaSeleccionadaConTemporadasF1 ||
            categoriaSeleccionadaTCPK ||
            categoriaSeleccionadaTCPPK ||
            categoriaSeleccionadaTC2000 ? (
              <CategoriaCard
                key={categoriaSeleccionada.id}
                categoria={categoriaSeleccionada}
                fechaVencida={
                  Boolean(categoriaSeleccionadaVencida) ||
                  (categoriaSeleccionada.temporadaFinalizada === true &&
                    esCategoriaTurismoNacional(categoriaSeleccionada))
                }
              />
            ) : (
              <section className="overflow-hidden rounded border border-amber-500/30 bg-slate-900 shadow-md">
                <div className="border-b border-amber-500/20 bg-amber-950/30 px-4 py-3">
                  <h2 className="text-base font-black text-white sm:text-lg">
                    🏆 Historial Completo de Campeones y Estadísticas
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {categoriaSeleccionada.nombre}
                  </p>
                </div>
                <div className="p-3 sm:p-5">
                  <HistorialCategoria categoria={categoriaSeleccionada} />
                </div>
              </section>
            )
          ) : categoriasFiltradas.length > 0 ? (
            categoriasFiltradas.map((categoria) => (
              <CategoriaCard key={categoria.id} categoria={categoria} />
            ))
          ) : (
            <section
              aria-live="polite"
              className="rounded-lg border border-slate-700 bg-slate-900 px-5 py-8 text-center shadow-md"
            >
              <h2 className="text-base font-black text-white">
                {todasLasTemporadasFinalizadas
                  ? `Todas las temporadas ${fechaHoyISO?.slice(0, 4) || "2026"} han finalizado.`
                  : categoriasActivas.length === 0
                    ? "No hay fechas activas disponibles en este momento."
                    : "No hay categorías activas que coincidan con los filtros actuales."}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
                Seleccioná una categoría del menú lateral para consultar tablas,
                campeones e historiales.
              </p>
              <button
                type="button"
                onClick={() => setMenuAbierto(true)}
                className="mt-4 rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-bold text-slate-200 transition hover:bg-slate-700"
              >
                Abrir menú de categorías
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
