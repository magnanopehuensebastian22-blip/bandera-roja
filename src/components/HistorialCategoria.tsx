import type { Categoria } from "../data/categorias";
import type { ReactNode } from "react";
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
import {
  historialTNClase2,
  historialTNClase3,
  top5TNClase2,
  top5TNClase3,
  type CampeonTN,
} from "@/data/historialTN";
import { campeonesIndyCar, maximosCampeonesIndyCar } from "@/data/indyCar";
import {
  campeonesFormulaE,
  campeonesMoto2,
  campeonesMoto3,
  campeonesMotoGP,
  campeonesNASCARCup,
  campeonesWEC,
  maximosCampeonesFormulaE,
  maximosCampeonesMotoGP,
  maximosCampeonesNASCAR,
  maximosCampeonesWEC,
  maximosConstructoresWEC,
  temporadasConstructoresWEC,
} from "@/data/internationalChampions";
import { campeonesWRC, maximosCampeonesWRC } from "@/data/wrc";

const estilosTabla =
  "w-full border-collapse text-left text-xs [&_th]:border-b [&_th]:border-slate-800 [&_th]:bg-slate-950/60 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-[11px] [&_th]:uppercase [&_th]:text-slate-400 [&_td]:border-b [&_td]:border-slate-800/70 [&_td]:px-2.5 [&_td]:py-1.5";
const estiloAnio = "font-mono font-bold text-amber-400";
const estiloDestacado = "font-bold text-white";
const estiloSecundario = "text-slate-400";

function Seccion({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-300">
        {titulo}
      </h3>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

export default function HistorialCategoria({
  categoria,
}: {
  categoria: Categoria;
}) {
  const nombre = categoria.nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const esFormula1 =
    String(categoria.id).toLowerCase() === "f1" ||
    nombre === "formula 1" ||
    nombre === "f1";
  const esTurismoCarretera =
    ["1", "tc"].includes(String(categoria.id).toLowerCase()) ||
    nombre === "tc" ||
    nombre === "turismo carretera";
  const esIndyCar =
    String(categoria.id) === "5" || nombre.includes("indycar");
  const id = String(categoria.id);
  const esTurismoNacional =
    ["2", "tn"].includes(id.toLowerCase()) ||
    nombre === "tn" ||
    nombre.includes("turismo nacional");
  const historialOrdenado = (categoria.historial || [])
    .slice()
    .sort((a, b) => b.anio - a.anio);

  if (esFormula1) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Pilotos Campeones (1950-Actualidad)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Campeón</th>
                <th>Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesPilotos.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.piloto}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Campeonato de Escuderías (Desde 1958)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Escudería</th>
              </tr>
            </thead>
            <tbody>
              {campeonesEscuderias.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>{campeon.escuderia}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Top 5 Máximos Ganadores">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {top5Pilotos.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Títulos Históricos por Escudería">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Escudería</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {topEscuderias.map((escuderia) => (
                <tr key={escuderia.escuderia}>
                  <td className={estiloDestacado}>{escuderia.escuderia}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {escuderia.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (esTurismoCarretera) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones Históricos TC (1937 - Actualidad)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto</th>
                <th>Marca / Modelo</th>
              </tr>
            </thead>
            <tbody>
              {campeonesTC.map((campeon) => (
                <tr key={`${campeon.anio}-${campeon.piloto}`}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>{campeon.piloto}</td>
                  <td className={estiloSecundario}>
                    {campeon.marca} / {campeon.modelo}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Máximos Ganadores del TC">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {top5PilotosTC.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Títulos Históricos por Marca">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Marca</th>
                <th className="text-right">Títulos totales</th>
              </tr>
            </thead>
            <tbody>
              {titulosPorMarcaTC.map((marca) => (
                <tr key={marca.marca}>
                  <td className={estiloDestacado}>{marca.marca}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {marca.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (esTurismoNacional) {
    const renderTablaTN = (
      clase: "Clase 3" | "Clase 2",
      historial: CampeonTN[],
      top5: typeof top5TNClase3,
    ) => (
      <div className="space-y-4">
        <Seccion titulo={`Top 5 Máximos Campeones de ${clase}`}>
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {top5.map(({ campeon, titulos }) => (
                <tr key={campeon}>
                  <td className={estiloDestacado}>{campeon}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo={`Historial completo TN ${clase} (1983-2026)`}>
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
              </tr>
            </thead>
            <tbody>
              {historial
                .slice()
                .sort((a, b) => b.anio - a.anio)
                .map((campeon) => (
                  <tr
                    key={campeon.anio}
                    className={
                      campeon.anio === 2026 ? "bg-amber-950/30" : undefined
                    }
                  >
                    <td className={estiloAnio}>{campeon.anio}</td>
                    <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );

    return (
      <div className="space-y-8">
        {renderTablaTN("Clase 3", historialTNClase3, top5TNClase3)}
        {renderTablaTN("Clase 2", historialTNClase2, top5TNClase2)}
      </div>
    );
  }

  if (esIndyCar) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones IndyCar (1996-Actualidad)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Equipo / Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesIndyCar.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Máximos campeones de IndyCar">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesIndyCar.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (id === "11" || nombre.includes("wrc") || nombre.includes("rally")) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones mundiales del WRC (1977-2026)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesWRC.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Máximos campeones del WRC">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesWRC.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  const esMoto2 = id.toLowerCase() === "moto2" || nombre.includes("moto2");
  const esMoto3 = id.toLowerCase() === "moto3" || nombre.includes("moto3");

  if (esMoto2 || esMoto3) {
    const campeones = esMoto2 ? campeonesMoto2 : campeonesMoto3;
    return (
      <Seccion
        titulo={`Campeones mundiales de ${esMoto2 ? "Moto2" : "Moto3"}`}
      >
        <table className={estilosTabla}>
          <thead>
            <tr>
              <th>Año</th>
              <th>Piloto campeón</th>
              <th>Equipo / Moto</th>
            </tr>
          </thead>
          <tbody>
            {campeones.map((campeon) => (
              <tr key={campeon.anio}>
                <td className={estiloAnio}>{campeon.anio}</td>
                <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                <td className={estiloSecundario}>{campeon.auto}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Seccion>
    );
  }

  if (id === "6" || nombre.includes("motogp")) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones mundiales de MotoGP / 500 cc">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Equipo / Moto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesMotoGP.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Campeones mundiales de Moto2">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Equipo / Moto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesMoto2.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Campeones mundiales de Moto3">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Equipo / Moto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesMoto3.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Pilotos con más títulos mundiales">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesMotoGP.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (id === "7" || nombre.includes("nascar")) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones NASCAR Cup Series (1949-Actualidad)">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Año</th>
                <th>Piloto campeón</th>
                <th>Equipo / Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesNASCARCup.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>{campeon.anio}</td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Máximos campeones NASCAR Cup">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesNASCAR.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (id === "8" || nombre.includes("wec") || nombre.includes("endurance")) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones mundiales de pilotos WEC">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Temporada</th>
                <th>Pilotos campeones</th>
                <th>Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesWEC.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>
                    {campeon.temporada || campeon.anio}
                  </td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Campeones de constructores WEC">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Temporada</th>
                <th>Constructor</th>
                <th>Auto</th>
              </tr>
            </thead>
            <tbody>
              {temporadasConstructoresWEC.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>
                    {campeon.temporada || campeon.anio}
                  </td>
                  <td className={estiloDestacado}>{campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Estadísticas de títulos WEC">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Pilotos</th>
                <th className="text-right">Títulos de pilotos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesWEC.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
              {maximosConstructoresWEC.map((constructor) => (
                <tr key={constructor.constructor}>
                  <td className={estiloDestacado}>
                    {constructor.constructor} (constructor)
                  </td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {constructor.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  if (id === "9" || nombre.includes("formula e")) {
    return (
      <div className="space-y-6">
        <Seccion titulo="Campeones mundiales de Fórmula E">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Temporada</th>
                <th>Piloto campeón</th>
                <th>Equipo / Auto</th>
              </tr>
            </thead>
            <tbody>
              {campeonesFormulaE.map((campeon) => (
                <tr key={campeon.anio}>
                  <td className={estiloAnio}>
                    {campeon.temporada || campeon.anio}
                  </td>
                  <td className={estiloDestacado}>👑 {campeon.campeon}</td>
                  <td className={estiloSecundario}>{campeon.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
        <Seccion titulo="Pilotos con más títulos de Fórmula E">
          <table className={estilosTabla}>
            <thead>
              <tr>
                <th>Piloto</th>
                <th className="text-right">Títulos</th>
              </tr>
            </thead>
            <tbody>
              {maximosCampeonesFormulaE.map((piloto) => (
                <tr key={piloto.piloto}>
                  <td className={estiloDestacado}>{piloto.piloto}</td>
                  <td className="text-right font-mono font-bold text-amber-400">
                    {piloto.titulos}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Seccion>
      </div>
    );
  }

  return historialOrdenado.length ? (
    <div className="overflow-x-auto">
      <table className={estilosTabla}>
        <thead>
          <tr>
            <th>Año</th>
            <th>Campeón</th>
            <th>Auto / Equipo</th>
          </tr>
        </thead>
        <tbody>
          {historialOrdenado.map((campeon) => (
            <tr key={campeon.anio}>
              <td className={estiloAnio}>{campeon.anio}</td>
              <td className={estiloDestacado}>👑 {campeon.campeon}</td>
              <td className={estiloSecundario}>{campeon.auto}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="text-sm text-slate-400">
      Todavía no hay datos históricos cargados para esta categoría.
    </p>
  );
}
