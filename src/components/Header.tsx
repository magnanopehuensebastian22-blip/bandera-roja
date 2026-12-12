"use client";

import type { Dispatch, SetStateAction } from "react";

type HeaderProps = {
  busqueda: string;
  setBusqueda: Dispatch<SetStateAction<string>>;
  filtroTipo: string;
  setFiltroTipo: Dispatch<SetStateAction<string>>;
  onToggleMenu?: () => void;
  menuAbierto?: boolean;
};

export default function Header({
  busqueda,
  setBusqueda,
  filtroTipo,
  setFiltroTipo,
  onToggleMenu,
  menuAbierto = false,
}: HeaderProps) {
  return (
    <header className="bg-slate-900 border-b border-red-600/40 sticky top-0 z-50 shadow-lg">
      <div className="mx-auto grid max-w-5xl grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 px-3 py-2.5">
        {onToggleMenu ? (
          <button
            type="button"
            onClick={onToggleMenu}
            className="col-start-1 row-start-1 justify-self-start rounded border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-white"
            aria-label={
              menuAbierto ? "Cerrar filtros por país" : "Abrir filtros por país"
            }
            aria-expanded={menuAbierto}
          >
            ☰
          </button>
        ) : (
          <span aria-hidden="true" className="col-start-1 row-start-1" />
        )}
        <div className="col-start-2 row-start-1 flex min-w-0 flex-col items-center gap-1">
          <h1 className="text-center text-lg font-black tracking-tight text-white md:text-xl">
            BANDERA <span className="text-red-500">ROJA</span>
          </h1>
          <input
            type="text"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Buscar categoría, piloto o carrera..."
            aria-label="Buscar categoría, piloto o carrera"
            className="w-full max-w-80 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center text-xs text-slate-100 placeholder:text-slate-500 focus:border-red-500 focus:outline-none"
          />
        </div>
        <span aria-hidden="true" className="col-start-3 row-start-1" />
      </div>

      <div className="bg-slate-950/80 border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-3 py-1.5 flex items-center justify-center gap-1.5 overflow-x-auto text-xs">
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
          <span className="ml-1 hidden shrink-0 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400 sm:inline-block">
            Hora Argentina (GMT-3)
          </span>
        </div>
      </div>
    </header>
  );
}
