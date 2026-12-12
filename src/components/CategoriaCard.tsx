"use client";

import { useState } from "react";
import type { Categoria } from "../data/categorias";
import {
  campeonesEscuderias,
  campeonesPilotos,
  top5Pilotos,
  topEscuderias,
} from "@/data/historialF1";
import {
  campeonesTC,
  top5PilotosTC,
  titulosPorMarcaTC,
} from "@/data/historialTC";
import { campeonesTCPK, maximosCampeonesTCPK } from "@/data/historialTCPK";
import { campeonesTCPPK } from "@/data/historialTCPPK";
import {
  campeonesTC2000,
  maximosCampeonesTC2000,
} from "@/data/historialTC2000";
import HistorialCategoria from "./HistorialCategoria";

type CanalTV = {
  nombre: string;
  marca: string;
  color: string;
};

const marcasTV: {
  buscar: string;
  nombre: string;
  marca: string;
  color: string;
}[] = [
  {
    buscar: "tv publica",
    nombre: "TV Pública",
    marca: "TVP",
    color: "bg-sky-950 text-sky-200",
  },
  {
    buscar: "deportv",
    nombre: "DeporTV",
    marca: "DTV",
    color: "bg-cyan-950 text-cyan-200",
  },
  {
    buscar: "motorplay",
    nombre: "Motorplay",
    marca: "M",
    color: "bg-red-950 text-red-200",
  },
  {
    buscar: "disney+",
    nombre: "Disney+",
    marca: "D+",
    color: "bg-indigo-950 text-indigo-200",
  },
  {
    buscar: "fox sports",
    nombre: "Fox Sports",
    marca: "FOX",
    color: "bg-blue-950 text-blue-200",
  },
  {
    buscar: "f1 tv",
    nombre: "F1 TV",
    marca: "F1",
    color: "bg-red-950 text-red-200",
  },
  {
    buscar: "espn",
    nombre: "ESPN",
    marca: "E",
    color: "bg-rose-950 text-rose-200",
  },
  {
    buscar: "fia wec tv",
    nombre: "WEC TV",
    marca: "WEC",
    color: "bg-violet-950 text-violet-200",
  },
  {
    buscar: "wec tv",
    nombre: "WEC TV",
    marca: "WEC",
    color: "bg-violet-950 text-violet-200",
  },
  {
    buscar: "tyc sports 2",
    nombre: "TyC Sports 2",
    marca: "TyC2",
    color: "bg-orange-950 text-orange-200",
  },
  {
    buscar: "tyc sports",
    nombre: "TyC Sports",
    marca: "TyC",
    color: "bg-orange-950 text-orange-200",
  },
  {
    buscar: "canal 9",
    nombre: "Canal 9",
    marca: "9",
    color: "bg-fuchsia-950 text-fuchsia-200",
  },
];

const normalizarDetalle = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const obtenerDetalleSesion = (
  detalle: string,
  categoria: Categoria,
): string => {
  const aliasCategoria = new Set(
    [categoria.nombre, String(categoria.id)].map(normalizarDetalle),
  );
  const segmentos = detalle
    .split(/\s*(?:·|•|\||–|—| - )\s*/)
    .map((segmento) => segmento.trim())
    .filter(Boolean);
  const vistos = new Set<string>();

  return segmentos
    .filter((segmento) => {
      const normalizado = normalizarDetalle(segmento);
      if (
        !normalizado ||
        normalizado === "-" ||
        aliasCategoria.has(normalizado) ||
        vistos.has(normalizado)
      ) {
        return false;
      }
      vistos.add(normalizado);
      return true;
    })
    .join(" · ");
};

const obtenerCanalesTV = (tv: string): CanalTV[] => {
  const tvNormalizada = normalizarDetalle(tv);
  if (!tvNormalizada || tvNormalizada === "-" || tvNormalizada.includes("confirmar")) {
    return [
      {
        nombre: "A confirmar",
        marca: "TV",
        color: "bg-slate-800 text-slate-400",
      },
    ];
  }

  const partes = tv
    .split(/\s*(?:\/|,|;|\||\by\b)\s*/i)
    .map((parte) => parte.trim())
    .filter(Boolean);
  const canales = partes.map((parte) => {
    const normalizado = normalizarDetalle(parte);
    const marca = marcasTV.find((opcion) =>
      normalizado.includes(opcion.buscar),
    );
    return marca
      ? {
          nombre: marca.nombre,
          marca: marca.marca,
          color: marca.color,
        }
      : {
          nombre: parte,
          marca: parte.replace(/\s+/g, "").slice(0, 3).toUpperCase(),
          color: "bg-slate-800 text-slate-200",
        };
  });
  const unicos = canales.filter(
    (canal, indice) =>
      canales.findIndex((otro) => otro.nombre === canal.nombre) === indice,
  );

  return unicos.slice(0, 2);
};

export default function CategoriaCard({
  categoria,
  fechaVencida = false,
}: {
  categoria: Categoria;
  fechaVencida?: boolean;
}) {
  const nombreCategoria = categoria.nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const esTurismoNacional =
    ["2", "tn"].includes(String(categoria.id).toLowerCase()) ||
    nombreCategoria === "tn" ||
    nombreCategoria.includes("turismo nacional");
  const [tabActual, setTabActual] = useState(
    fechaVencida && !esTurismoNacional ? "campeonato" : "horarios",
  );
  const [subtablaActualTC, setSubtablaActualTC] = useState<"oro" | "general">(
    "oro",
  );
  const [temporadaSeleccionada, setTemporadaSeleccionada] = useState<
    number | null | undefined
  >(undefined);
  const esFormula1 =
    String(categoria.id).toLowerCase() === "f1" ||
    ["f1", "fórmula 1", "formula 1"].includes(categoria.nombre.toLowerCase());
  const esFormulaFeeder = ["f2", "f3"].includes(
    String(categoria.id).toLowerCase(),
  );
  const esTurismoCarretera =
    ["1", "tc"].includes(String(categoria.id).toLowerCase()) ||
    nombreCategoria === "tc" ||
    nombreCategoria === "turismo carretera";
  const esTCP =
    String(categoria.id).toLowerCase() === "tcp" ||
    ["tcp", "tc pista", "turismo carretera pista"].includes(nombreCategoria);
  const esTCM =
    String(categoria.id).toLowerCase() === "tcm" ||
    ["tcm", "tc mouras", "turismo carretera mouras"].includes(nombreCategoria);
  const esTCPM =
    String(categoria.id).toLowerCase() === "tcpm" ||
    ["tcpm", "tc pista mouras", "turismo carretera pista mouras"].includes(
      nombreCategoria,
    );
  const esTCPK =
    ["tcpk", "tc-pick-up", "tc_pick_up"].includes(
      String(categoria.id).toLowerCase(),
    ) ||
    nombreCategoria.includes("tcpk") ||
    nombreCategoria.includes("tc pick up") ||
    nombreCategoria.includes("tc pickup");
  const esTCPPK =
    ["tcppk", "tc-pista-pick-up", "tc_pista_pick_up"].includes(
      String(categoria.id).toLowerCase(),
    ) ||
    nombreCategoria.includes("tc pista pick up") ||
    nombreCategoria.includes("tc pista pickup");
  const esTC2000 =
    String(categoria.id).toLowerCase() === "tc2000" ||
    nombreCategoria.includes("tc2000");
  const esACTC =
    esTurismoCarretera || esTCP || esTCM || esTCPM || esTCPK || esTCPPK;
  const mostrarCampeonatoEquipos =
    esFormula1 || String(categoria.id) === "6" || nombreCategoria === "motogp";
  const esCategoriaInternacionalConHistorial =
    ["5", "6", "7", "8", "9", "11"].includes(String(categoria.id)) ||
    nombreCategoria.includes("motogp") ||
    nombreCategoria.includes("moto2") ||
    nombreCategoria.includes("moto3");
  const filasCampeonato = categoria.campeonato || [];
  const historialCategoria = categoria.historial || [];
  const temporadasCategoria = (categoria.temporadas || [])
    .slice()
    .sort((a, b) => b.anio - a.anio);
  const tieneSubtablasTN = filasCampeonato.some((fila) => {
    const subtabla = fila.subtabla?.toLowerCase();
    return subtabla?.includes("clase 3") || subtabla?.includes("clase 2");
  });
  const mostrarTablasTN = esTurismoNacional || tieneSubtablasTN;
  const tablasTC = [
    {
      clave: "oro" as const,
      titulo: esTCPPK ? "Copa de Plata / Campeonato" : "Copa de Oro",
      filas: categoria.copaDeOro || [],
    },
    {
      clave: "general" as const,
      titulo: "Campeonato General",
      filas: categoria.campeonatoGeneral || [],
    },
  ];
  const tablasTN = [
    {
      titulo: "🏆 Campeonato Clase 3",
      filas: filasCampeonato.filter((fila) =>
        fila.subtabla?.toLowerCase().includes("clase 3"),
      ),
    },
    {
      titulo: "🏁 Campeonato Clase 2",
      filas: filasCampeonato.filter((fila) =>
        fila.subtabla?.toLowerCase().includes("clase 2"),
      ),
    },
  ];

  const temporadaAbierta =
    temporadaSeleccionada === undefined
      ? (temporadasCategoria[0]?.anio ?? null)
      : temporadaSeleccionada;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded overflow-hidden shadow-md">
      <div className="bg-slate-950/90 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-800 text-lg">
            {categoria.bandera}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-black text-sm sm:text-base text-white uppercase tracking-wide">
                {categoria.nombre}
              </h2>
              <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">
                {categoria.fecha || "Temporada actual"}
              </span>
            </div>
            {tabActual !== "horarios" && (
              <p className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                {categoria.evento}
                {categoria.fecha_actual && (
                  <span className="rounded bg-red-950 px-1.5 py-0.5 font-semibold text-red-300">
                    📅 {categoria.fecha_actual}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center bg-slate-950 p-0.5 rounded border border-slate-700 text-[11px] font-bold">
          <button
            onClick={() => setTabActual("horarios")}
            className={`px-2.5 py-1 rounded transition ${
              tabActual === "horarios"
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            ⏱️ Horarios / TV
          </button>
          <button
            onClick={() => setTabActual("campeonato")}
            className={`px-2.5 py-1 rounded transition ${
              tabActual === "campeonato"
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            🏆 Tabla
          </button>
          <button
            onClick={() => setTabActual("historial")}
            className={`px-2.5 py-1 rounded transition ${
              tabActual === "historial"
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            📜 Campeones
          </button>
          <button
            onClick={() => setTabActual("temporadas")}
            className={`px-2.5 py-1 rounded transition ${
              tabActual === "temporadas"
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            🗓️ Temporadas
          </button>
        </div>
      </div>

      {tabActual === "horarios" &&
        (fechaVencida || categoria.temporadaFinalizada) && (
          <p className="px-3 py-6 text-center text-sm font-semibold text-slate-400">
            {categoria.temporadaFinalizada
              ? "Temporada finalizada."
              : "Próxima fecha a confirmar"}
          </p>
        )}

      {tabActual === "horarios" &&
        !fechaVencida &&
        !categoria.temporadaFinalizada && (
          <div className="p-2 sm:p-3">
            {(categoria.sesiones || []).length > 0 ? (
              <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                {(categoria.sesiones || []).map((sesion, index) => {
                  const estadoNormalizado = sesion.estado
                    ?.trim()
                    .toLowerCase();
                  const estaEnVivo = estadoNormalizado?.includes("vivo");
                  const estaFinalizada =
                    estadoNormalizado?.includes("finalizado") ||
                    estadoNormalizado?.includes("finalizada");
                  const estaPendiente =
                    estadoNormalizado?.includes("pendiente");
                  const detalle = obtenerDetalleSesion(
                    sesion.detalle || "",
                    categoria,
                  );
                  const resultado = obtenerDetalleSesion(
                    sesion.resultado || "",
                    categoria,
                  );
                  const mostrarResultado =
                    resultado &&
                    normalizarDetalle(resultado) !== normalizarDetalle(detalle);
                  const canalesTV = obtenerCanalesTV(sesion.tv || "");

                  return (
                    <article
                      key={`${sesion.dia}-${sesion.hora}-${sesion.nombre}-${index}`}
                      className={`grid grid-cols-[85px_minmax(0,1fr)_96px] items-center gap-2 px-1.5 py-2.5 transition hover:bg-slate-800/40 sm:grid-cols-[85px_minmax(0,1fr)_136px] sm:gap-3 sm:px-2.5 ${
                        estaEnVivo ? "bg-red-950/25" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-[10px] font-semibold text-slate-400 sm:text-xs">
                            {sesion.dia}
                          </span>
                          {estaFinalizada && (
                            <span className="shrink-0 rounded bg-emerald-950/70 px-1 py-0.5 text-[9px] font-bold leading-none text-emerald-300">
                              Final
                            </span>
                          )}
                        </div>
                        <div className="whitespace-nowrap font-mono text-[10px] font-bold text-amber-400 sm:text-xs">
                          {sesion.hora}
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-xs font-bold leading-snug text-slate-100 sm:text-sm">
                            {sesion.nombre}
                          </h3>
                          {estaEnVivo && (
                            <span className="rounded bg-red-600 px-1 py-0.5 text-[9px] font-black leading-none text-white">
                              EN VIVO
                            </span>
                          )}
                          {estaPendiente && (
                            <span className="rounded border border-amber-500/30 bg-amber-950/60 px-1 py-0.5 text-[9px] font-bold leading-none text-amber-300">
                              Pendiente
                            </span>
                          )}
                        </div>
                        {detalle && (
                          <p
                            className="mt-0.5 truncate text-[10px] font-medium text-slate-400 sm:text-xs"
                            title={detalle}
                          >
                            {detalle}
                          </p>
                        )}
                        {mostrarResultado && (
                          <p className="mt-0.5 truncate text-[10px] font-semibold text-amber-300 sm:text-xs">
                            {resultado}
                          </p>
                        )}
                      </div>

                      <div
                        className="flex min-w-0 flex-col items-end gap-1"
                        aria-label={`Transmisión: ${sesion.tv}`}
                      >
                        {canalesTV.map((canal) => (
                          <span
                            key={canal.nombre}
                            title={canal.nombre}
                            className="inline-flex max-w-full items-center gap-1 text-[9px] font-semibold text-slate-200 sm:text-[10px]"
                          >
                            <span
                              className={`flex h-4 min-w-4 shrink-0 items-center justify-center rounded px-0.5 text-[8px] font-black leading-none ${canal.color}`}
                            >
                              {canal.marca}
                            </span>
                            <span className="truncate">{canal.nombre}</span>
                          </span>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="px-2.5 py-4 text-center text-sm text-slate-400">
                Los horarios de este evento todavía no están disponibles.
              </p>
            )}
          </div>
        )}

      {tabActual === "campeonato" && (
        <div
          className={
            esFormula1 || esFormulaFeeder || esACTC || mostrarTablasTN
              ? "space-y-5 p-3"
              : ""
          }
        >
          {esACTC ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 p-0.5 text-[11px] font-bold">
                {tablasTC.map((tabla) => (
                  <button
                    key={tabla.clave}
                    type="button"
                    onClick={() => setSubtablaActualTC(tabla.clave)}
                    className={`rounded px-2.5 py-1 transition ${
                      subtablaActualTC === tabla.clave
                        ? "bg-red-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tabla.titulo}
                  </button>
                ))}
              </div>
              {tablasTC
                .filter((tabla) => tabla.clave === subtablaActualTC)
                .map((tabla) => (
                  <section key={tabla.clave} className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                      {tabla.titulo}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                            <th className="py-1.5 px-2.5 w-10 text-center">
                              #
                            </th>
                            <th className="py-1.5 px-2.5">Piloto</th>
                            <th className="py-1.5 px-2.5">Equipo / Auto</th>
                            <th className="py-1.5 px-2.5 text-center">PG</th>
                            <th className="py-1.5 px-2.5 text-right">PTS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {tabla.filas.map((fila) => (
                            <tr
                              key={`${fila.pos}-${fila.piloto}`}
                              className="hover:bg-slate-800/40"
                            >
                              <td className="py-1.5 px-2.5 text-center font-black text-amber-400">
                                {fila.pos}
                              </td>
                              <td className="py-1.5 px-2.5 font-bold text-white">
                                {fila.piloto}
                              </td>
                              <td className="py-1.5 px-2.5 text-slate-400">
                                {fila.equipo || "—"}
                              </td>
                              <td className="py-1.5 px-2.5 text-center text-slate-300">
                                {fila.pg ?? fila.victorias ?? "—"}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-black text-emerald-400 text-sm">
                                {fila.puntos ?? "—"}
                              </td>
                            </tr>
                          ))}
                          {tabla.filas.length === 0 && (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-2.5 py-4 text-center text-slate-400"
                              >
                                Esta tabla todavía no está disponible.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ))}
            </div>
          ) : mostrarTablasTN ? (
            <div className="space-y-5">
              {tablasTN.map((tabla) => {
                const mostrarLastre = tabla.filas.some(
                  (fila) => fila.lastre !== undefined && fila.lastre !== null,
                );
                return (
                  <section key={tabla.titulo} className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                      {tabla.titulo}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                            <th className="py-1.5 px-2.5 w-10 text-center">
                              #
                            </th>
                            <th className="py-1.5 px-2.5">Piloto</th>
                            <th className="py-1.5 px-2.5">Equipo / Auto</th>
                            <th className="py-1.5 px-2.5 text-center">
                              Victorias
                            </th>
                            {mostrarLastre && (
                              <th className="py-1.5 px-2.5 text-center">
                                Lastre (kg)
                              </th>
                            )}
                            <th className="py-1.5 px-2.5 text-right">PTS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {tabla.filas.map((fila) => (
                            <tr
                              key={`${fila.pos}-${fila.piloto}`}
                              className="hover:bg-slate-800/40"
                            >
                              <td className="py-1.5 px-2.5 text-center font-black text-amber-400">
                                {fila.pos}
                              </td>
                              <td className="py-1.5 px-2.5 font-bold text-white">
                                {fila.piloto}
                              </td>
                              <td className="py-1.5 px-2.5 text-slate-400">
                                {fila.equipo}
                              </td>
                              <td className="py-1.5 px-2.5 text-center text-slate-300">
                                {fila.victorias ?? "—"}
                              </td>
                              {mostrarLastre && (
                                <td className="py-1.5 px-2.5 text-center text-slate-300">
                                  {fila.lastre ?? "—"}
                                </td>
                              )}
                              <td className="py-1.5 px-2.5 text-right font-mono font-black text-emerald-400 text-sm">
                                {fila.puntos ?? "—"}
                              </td>
                            </tr>
                          ))}
                          {tabla.filas.length === 0 && (
                            <tr>
                              <td
                                colSpan={mostrarLastre ? 6 : 5}
                                className="px-2.5 py-4 text-center text-slate-400"
                              >
                                Esta tabla todavía no está disponible.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <section
              className={esFormula1 || esFormulaFeeder ? "space-y-2" : ""}
            >
              {(esFormula1 || esFormulaFeeder) && (
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                  {categoria.campeonatoEsPlantel
                    ? "Plantel 2026 · posiciones pendientes"
                    : "Campeonato de Pilotos"}
                </h3>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                      <th className="py-1.5 px-2.5 w-10 text-center">#</th>
                      <th className="py-1.5 px-2.5">Piloto</th>
                      <th className="py-1.5 px-2.5">Equipo / Auto</th>
                      <th className="py-1.5 px-2.5 text-center">PG</th>
                      <th className="py-1.5 px-2.5 text-right">Puntos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filasCampeonato.map((fila) => (
                      <tr
                        key={fila.pos}
                        className={`hover:bg-slate-800/40 ${
                          fila.destacado
                            ? "bg-amber-950/50 ring-1 ring-inset ring-amber-500/50"
                            : ""
                        }`}
                      >
                        <td className="py-1.5 px-2.5 text-center font-black text-amber-400">
                          {categoria.campeonatoEsPlantel ? "—" : fila.pos}
                        </td>
                        <td className="py-1.5 px-2.5 font-bold text-white">
                          {fila.piloto}
                          {fila.destacado && (
                            <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-300">
                              Destacado
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-400">
                          {fila.equipo}
                        </td>
                        <td className="py-1.5 px-2.5 text-center text-slate-300">
                          {categoria.campeonatoEsPlantel
                            ? "—"
                            : (fila.victorias ?? "—")}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-mono font-black text-emerald-400 text-sm">
                          {categoria.campeonatoEsPlantel
                            ? "—"
                            : (fila.puntos ?? "—")}
                        </td>
                      </tr>
                    ))}
                    {esFormulaFeeder && filasCampeonato.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-2.5 py-4 text-center text-slate-400"
                        >
                          La clasificación de pilotos no está disponible.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {mostrarCampeonatoEquipos &&
            (categoria.campeonatoEscuderiasActual?.length ?? 0) > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                  {esFormula1
                    ? "Campeonato de Escuderías"
                    : "Campeonato de Equipos"}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                        <th className="py-1.5 px-2.5 w-10 text-center">#</th>
                        <th className="py-1.5 px-2.5">Escudería</th>
                        <th className="py-1.5 px-2.5 text-center">PG</th>
                        <th className="py-1.5 px-2.5 text-right">Puntos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {(categoria.campeonatoEscuderiasActual || []).map(
                        (escuderia) => (
                          <tr
                            key={escuderia.pos}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 text-center font-black text-amber-400">
                              {escuderia.pos}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {escuderia.escuderia}
                            </td>
                            <td className="py-1.5 px-2.5 text-center text-slate-300">
                              {escuderia.victorias}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-black text-emerald-400 text-sm">
                              {escuderia.puntos}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
        </div>
      )}

      {tabActual === "historial" && (
        <details
          open
          className="group bg-slate-800/50 rounded-lg border border-slate-700 mb-4"
        >
          <summary className="flex justify-between items-center cursor-pointer font-bold text-lg text-white p-4 list-none hover:bg-slate-700/50 transition-colors rounded-lg">
            <span>{categoria.nombre} - Historial</span>
            <span className="transform transition-transform duration-200 group-open:rotate-180">
              🔽
            </span>
          </summary>
          <div className="p-4 border-t border-slate-700">
            {esFormula1 ? (
              <div className="space-y-5">
                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Pilotos Campeones (1950-Actualidad)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Campeón</th>
                          <th className="py-1.5 px-2.5">Auto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesPilotos.map((campeon) => (
                          <tr
                            key={campeon.anio}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              👑 {campeon.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.auto}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Campeonato de Escuderías (Desde 1958)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Escudería</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesEscuderias.map((campeon) => (
                          <tr
                            key={campeon.anio}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {campeon.escuderia}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Top 5 Máximos Ganadores
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5 text-right">Títulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {top5Pilotos.map((piloto) => (
                          <tr
                            key={piloto.piloto}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {piloto.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {piloto.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Títulos Históricos por Escudería
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Escudería</th>
                          <th className="py-1.5 px-2.5 text-right">Títulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {topEscuderias.map((escuderia) => (
                          <tr
                            key={escuderia.escuderia}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {escuderia.escuderia}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {escuderia.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : esTC2000 ? (
              <div className="space-y-5">
                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Campeones históricos TC2000 (1979 - Actualidad)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5">Auto / Marca</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesTC2000.map((campeon) => (
                          <tr
                            key={campeon.anio}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {campeon.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.auto}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Máximos campeones TC2000
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5 text-right">Títulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {maximosCampeonesTC2000.map((piloto) => (
                          <tr
                            key={piloto.piloto}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {piloto.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {piloto.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : esTCPK ? (
              <div className="space-y-5">
                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Campeones Históricos TC Pick Up (2018 - Actualidad)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5">Auto / Marca</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesTCPK.map((campeon) => (
                          <tr
                            key={campeon.anio}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {campeon.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.auto}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Máximos Ganadores del TC Pick Up
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5 text-right">Títulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {maximosCampeonesTCPK.map((piloto) => (
                          <tr
                            key={piloto.piloto}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {piloto.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {piloto.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : esTCPPK ? (
              <div className="space-y-5">
                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Campeones históricos TC Pista Pick Up
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5">Auto / Marca</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesTCPPK.map((campeon) => (
                          <tr
                            key={campeon.anio}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {campeon.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.auto}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : esTurismoCarretera ? (
              <div className="space-y-5">
                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Campeones Históricos TC (1937 - Actualidad)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5 w-20">Año</th>
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5">Marca / Modelo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {campeonesTC.map((campeon) => (
                          <tr
                            key={`${campeon.anio}-${campeon.piloto}`}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {campeon.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.marca} / {campeon.modelo}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Máximos Ganadores del TC
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Piloto</th>
                          <th className="py-1.5 px-2.5 text-right">Títulos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {top5PilotosTC.map((piloto) => (
                          <tr
                            key={piloto.piloto}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {piloto.piloto}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {piloto.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Títulos Históricos por Marca
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                          <th className="py-1.5 px-2.5">Marca</th>
                          <th className="py-1.5 px-2.5 text-right">
                            Títulos totales
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {titulosPorMarcaTC.map((marca) => (
                          <tr
                            key={marca.marca}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              {marca.marca}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-bold text-amber-400">
                              {marca.titulos}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : esCategoriaInternacionalConHistorial ||
              esTurismoNacional ||
              tieneSubtablasTN ? (
              <HistorialCategoria categoria={categoria} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/60 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                      <th className="py-1.5 px-2.5 w-20">Año</th>
                      <th className="py-1.5 px-2.5">Campeón</th>
                      <th className="py-1.5 px-2.5">Auto / Equipo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {historialCategoria.length > 0 ? (
                      historialCategoria
                        .slice()
                        .sort((a, b) => b.anio - a.anio)
                        .map((campeon) => (
                          <tr
                            key={`${campeon.anio}-${campeon.campeon}`}
                            className="hover:bg-slate-800/40"
                          >
                            <td className="py-1.5 px-2.5 font-mono font-bold text-amber-400">
                              {campeon.anio}
                            </td>
                            <td className="py-1.5 px-2.5 font-bold text-white">
                              👑 {campeon.campeon}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-400">
                              {campeon.auto}
                            </td>
                          </tr>
                        ))
                    ) : (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-2.5 py-3 text-center text-slate-400"
                        >
                          No hay datos históricos cargados para esta categoría.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </details>
      )}

      {tabActual === "temporadas" && (
        <div className="space-y-2 p-3">
          {temporadasCategoria.length > 0 ? (
            temporadasCategoria.map((temporada) => {
              const abierta = temporadaAbierta === temporada.anio;
              return (
                <section
                  key={temporada.anio}
                  className="overflow-hidden rounded border border-slate-700 bg-slate-800/50"
                >
                  <button
                    type="button"
                    aria-expanded={abierta}
                    onClick={() =>
                      setTemporadaSeleccionada(abierta ? null : temporada.anio)
                    }
                    className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-white transition hover:bg-slate-700/50"
                  >
                    <span
                      className={`inline-block text-xs text-amber-400 transition-transform duration-200 ${
                        abierta ? "rotate-90" : ""
                      }`}
                    >
                      ▶
                    </span>
                    <span>{temporada.anio}</span>
                  </button>
                  {abierta && (
                    <div className="overflow-x-auto border-t border-slate-700">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase text-slate-400">
                            <th className="px-2.5 py-1.5">
                              {esFormula1 ? "Ronda / Fecha" : "Fecha"}
                            </th>
                            <th className="px-2.5 py-1.5">Día</th>
                            <th className="px-2.5 py-1.5">
                              {esFormula1
                                ? "Gran Premio / Circuito"
                                : "Circuito / Lugar"}
                            </th>
                            {esACTC || esTC2000 ? (
                              <th className="px-2.5 py-1.5">Ganador</th>
                            ) : esFormula1 ? (
                              <th className="px-2.5 py-1.5">
                                Ganador (Escudería)
                              </th>
                            ) : (
                              <>
                                <th className="px-2.5 py-1.5">
                                  Ganador Clase 3
                                </th>
                                <th className="px-2.5 py-1.5">
                                  Ganador Clase 2
                                </th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {temporada.fechas.map((fecha, index) => (
                            <tr
                              key={`${fecha.fechaNumero}-${fecha.circuito}-${index}`}
                              className="hover:bg-slate-800/40"
                            >
                              <td className="whitespace-nowrap px-2.5 py-2 font-mono font-bold text-amber-400">
                                {esFormula1
                                  ? `${fecha.fechaNumero} · ${fecha.fechaTexto}`
                                  : fecha.fechaNumero
                                        .toLowerCase()
                                        .startsWith("fecha")
                                    ? fecha.fechaNumero
                                    : `Fecha ${fecha.fechaNumero}`}
                              </td>
                              <td className="whitespace-nowrap px-2.5 py-2 text-slate-300">
                                {(esFormula1 || esTC2000) && fecha.fechaISO
                                  ? new Intl.DateTimeFormat("es-AR", {
                                      weekday: "long",
                                      timeZone: "UTC",
                                    }).format(
                                      new Date(`${fecha.fechaISO}T00:00:00Z`),
                                    )
                                  : fecha.fechaTexto}
                              </td>
                              <td className="px-2.5 py-2 text-slate-300">
                                {fecha.circuito || "—"}
                              </td>
                              {esACTC || esFormula1 || esTC2000 ? (
                                <td className="px-2.5 py-2 font-semibold text-white">
                                  {fecha.ganador || "—"}
                                </td>
                              ) : (
                                <>
                                  <td className="px-2.5 py-2 font-semibold text-white">
                                    {fecha.ganadorClase3 || "—"}
                                  </td>
                                  <td className="px-2.5 py-2 font-semibold text-white">
                                    {fecha.ganadorClase2 || "—"}
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                          {temporada.fechas.length === 0 && (
                            <tr>
                              <td
                                colSpan={
                                  esACTC || esFormula1 || esTC2000 ? 4 : 5
                                }
                                className="px-2.5 py-4 text-center text-slate-400"
                              >
                                No hay fechas cargadas para esta temporada.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })
          ) : (
            <p className="px-3 py-6 text-center text-sm text-slate-400">
              No hay temporadas cargadas para esta categoría.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
