"use client";

import type { Dispatch, SetStateAction } from "react";

type HeaderProps = {
  busqueda: string;
  setBusqueda: Dispatch<SetStateAction<string>>;
  filtroTipo: string;
  setFiltroTipo: Dispatch<SetStateAction<string>>;
  soloEnVivo: boolean;
  setSoloEnVivo: Dispatch<SetStateAction<boolean>>;
  onToggleMenu?: () => void;
  menuAbierto?: boolean;
};

export default function Header({
  busqueda,
  setBusqueda,
  filtroTipo,
  setFiltroTipo,
  soloEnVivo,
  setSoloEnVivo,
  onToggleMenu,
  menuAbierto = false,
}: HeaderProps) {
  return (
    <header className="bg-slate-900 border-b border-red-600/40 sticky top-0 z-50 shadow-lg">
      <div className="max-w-5xl mx-auto px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onToggleMenu && (
            <button
              type="button"
              onClick={onToggleMenu}
              className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white"
              aria-label={
                menuAbierto ? "Cerrar menú de categorías" : "Abrir menú de categorías"
              }
              aria-expanded={menuAbierto}
            >
              ☰
            </button>
          )}
          <span className="bg-red-600 text-white font-black px-2 py-0.5 rounded text-sm tracking-wider animate-pulse">
            🚩 BR
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-lg md:text-xl font-black tracking-tight text-white uppercase">
              Bandera <span className="text-red-500">Roja</span>
            </h1>
            <input
              type="text"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar categoría, piloto o carrera..."
              aria-label="Buscar categoría, piloto o carrera"
              className="w-full sm:w-72 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <span className="hidden sm:inline-block text-[11px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
            Hora Argentina (GMT-3)
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setSoloEnVivo(!soloEnVivo)}
            className={`px-2.5 py-1.5 rounded font-bold flex items-center gap-1.5 transition border ${
              soloEnVivo
                ? "bg-red-600 text-white border-red-500"
                : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
            EN PISTA AHORA
          </button>
        </div>
      </div>

      <div className="bg-slate-950/80 border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto text-xs">
          {["Todas", "Internacionales", "Nacionales"].map((tipo) => (
            <button
              key={tipo}
              onClick={() => setFiltroTipo(tipo)}
              className={`px-3 py-1 rounded font-bold uppercase tracking-wide transition ${
                filtroTipo === tipo
                  ? "bg-red-600 text-white"
                  : "bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {tipo}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
