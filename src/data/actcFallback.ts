export type ActcFallbackStanding = {
  pos: number;
  piloto: string;
  equipo: string;
  pg: number;
  puntos: number;
};

export type ActcFallbackSeason = {
  anio: number;
  fechas: {
    fechaNumero: string;
    fechaTexto: string;
    fechaISO: string;
    circuito: string;
    ganador: string;
  }[];
};

export type ActcFallbackSession = {
  dia: string;
  hora: string;
  nombre: string;
  estado: string;
  detalle: string;
  tv: string;
};

type ActcFallbackCategory = {
  copaDeOro: ActcFallbackStanding[];
  campeonatoGeneral: ActcFallbackStanding[];
  temporadas: ActcFallbackSeason[];
  sesiones: ActcFallbackSession[];
};

const crearTemporadas = (registros: string): ActcFallbackSeason[] =>
  registros
    .trim()
    .split("\n")
    .map((linea) => {
      const [fechaISO, circuito, ganador = ""] = linea.split("|");
      const anio = Number(fechaISO.slice(0, 4));
      const fecha = new Date(`${fechaISO}T00:00:00Z`);
      return {
        anio,
        fecha: {
          fechaNumero: "",
          fechaTexto: new Intl.DateTimeFormat("es-AR", {
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          }).format(fecha),
          fechaISO,
          circuito,
          ganador,
        },
      };
    })
    .reduce<ActcFallbackSeason[]>((temporadas, registro) => {
      let temporada = temporadas.find((item) => item.anio === registro.anio);
      if (!temporada) {
        temporada = { anio: registro.anio, fechas: [] };
        temporadas.push(temporada);
      }
      registro.fecha.fechaNumero = `Fecha ${temporada.fechas.length + 1}`;
      temporada.fechas.push(registro.fecha);
      return temporadas;
    }, [])
    .sort((a, b) => b.anio - a.anio);

const filas = (
  categoria: "TC Pick Up" | "TC Pista Pick Up",
  registros: string,
): ActcFallbackStanding[] =>
  registros
    .trim()
    .split("\n")
    .map((linea) => {
      const [piloto, puntos, pg = "0"] = linea.split("|");
      return {
        pos: 0,
        piloto,
        equipo: categoria,
        pg: Number(pg),
        puntos: Number(puntos),
      };
    })
    .map((fila, indice) => ({ ...fila, pos: indice + 1 }));

const sesionesTCPK: ActcFallbackSession[] = [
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

const sesionesTCPPK: ActcFallbackSession[] = [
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

const crearCategoriaSinDatos = (): ActcFallbackCategory => ({
  copaDeOro: [],
  campeonatoGeneral: [],
  temporadas: [],
  sesiones: [],
});

export const actcFallbacks = {
  tc: crearCategoriaSinDatos(),
  tcp: crearCategoriaSinDatos(),
  tcm: crearCategoriaSinDatos(),
  tcpm: crearCategoriaSinDatos(),
  tcpk: {
    sesiones: sesionesTCPK,
    copaDeOro: filas(
      "TC Pick Up",
      `Agustín Canapino|135.5|3
Otto Fritzler|126|1
Hernán Palazzo|120|1
Mariano Werner|109.5|2
Diego Azar|102|1
Marco Dianda|96.5|1
Gastón Mazzacane|93.5|0
Ignacio Faín|87.5|0
Tomás Abdala|85.5|0
Diego De Carlo|84|0
Tobias Martinez|68.5|1
Julian SANTERO|34|0
Gustavo (h) Tadei|30.5|0
Facundo ARDUSSO|0|0
Juan José Ebarlín|0|0`,
    ),
    campeonatoGeneral: filas(
      "TC Pick Up",
      `Agustín Canapino|378.5
Otto Fritzler|375
Mariano Werner|346.5
Hernán Palazzo|345
Gastón Mazzacane|319
Diego Azar|316
Marco Dianda|312
Ignacio Faín|306
Diego De Carlo|281
Tomás Abdala|265.5
Tobias Martinez|254.5
Gustavo (h) Tadei|179
Facundo ARDUSSO|128.5
Juan José Ebarlín|115
Julian SANTERO|90
Andres JAKOS|89
Lucas Valle|83.5
Ian Reutemann|68
Joaquín Ochoa|58.5
Gaston Iansa|57.5
Gaspar Chansard|23.5
Matías Frano|23
THOMAS RICCIARDI|0`,
    ),
    temporadas: crearTemporadas(`2026-02-22|Roberto José Mouras|
2026-03-22|Roberto José Mouras|
2026-04-26|Roberto José Mouras|Mariano Werner
2026-05-17|Roberto José Mouras|Tobías Martínez
2026-06-28|Roberto José Mouras|Marco Dianda
2026-07-26|Roberto José Mouras|Mariano Werner
2026-08-16|Juan Manuel Fangio, Rosario|Agustín Canapino
2026-09-27|Juan Manuel Fangio, Balcarce|Hernán Palazzo
2026-10-18|Roberto José Mouras|Agustín Canapino
2026-11-08|Roberto José Mouras|Agustín Canapino
2026-12-13|Roberto José Mouras|
2025-02-09|Roberto José Mouras, La Plata|Juan Pablo Gianini
2025-03-23|Roberto José Mouras, La Plata|Andrés Jakos
2025-05-18|Roberto José Mouras, La Plata|Juan Pablo Gianini
2025-06-29|Roberto José Mouras, La Plata|Agustín Canapino
2025-07-27|Roberto José Mouras, La Plata|Ignacio Faín
2025-08-17|Ciudad San Nicolás|Juan José Ebarlín
2025-08-31|Ciudad de Río Cuarto|Agustín Canapino
2025-09-28|Ciudad de Paraná|Mariano Werner
2025-10-24|Roberto José Mouras, La Plata|Agustín Canapino
2025-11-23|Roberto José Mouras, La Plata|Juan Pablo Gianini
2025-12-14|Roberto José Mouras, La Plata|Otto Fritzler
2024-02-11|Roberto José Mouras, La Plata|Gastón Mazzacane
2024-03-24|Roberto José Mouras, La Plata|Matías Rodríguez
2024-05-19|Roberto José Mouras, La Plata|Mariano Werner
2024-06-09|Roberto José Mouras, La Plata|Juan Pablo Gianini
2024-06-30|Roberto José Mouras, La Plata|Juan Pablo Gianini
2024-07-21|Roberto José Mouras, La Plata|Juan Pablo Gianini
2024-08-11|Roberto José Mouras, La Plata|Valentín Aguirre
2024-09-01|Roberto José Mouras, La Plata|Gastón Mazzacane
2024-10-13|San Juan Villicum|Mariano Werner
2024-11-03|Oscar Cabalén, Córdoba|Julián Santero
2024-12-15|Roberto José Mouras, La Plata|Gastón Mazzacane
2023-02-26|Roberto José Mouras, La Plata|Juan Pablo Gianini
2023-03-19|Roberto José Mouras, La Plata|Agustín Martínez
2023-04-23|Roberto José Mouras, La Plata|Mariano Werner
2023-05-14|Viedma|Mauricio Lambiris
2023-06-04|Roberto José Mouras, La Plata|Omar Martínez
2023-06-25|Roberto José Mouras, La Plata|Mariano Werner
2023-07-16|Roberto José Mouras, La Plata|Diego Ciantini
2023-08-06|Roberto José Mouras, La Plata|Juan Pablo Gianini
2023-09-10|Roberto José Mouras, La Plata|Juan Pablo Gianini
2023-10-08|Gral. San Martín, Comodoro Rivadavia|Mariano Werner
2023-11-05|Roberto José Mouras, La Plata|Juan Pablo Gianini
2023-11-26|Roberto José Mouras, La Plata|Facundo Chapur
2022-03-13|Roberto José Mouras, La Plata|Mariano Werner
2022-04-10|Roberto José Mouras, La Plata|Mariano Werner
2022-05-01|Roberto José Mouras, La Plata|Juan Pablo Gianini
2022-05-22|Roberto José Mouras, La Plata|Juan Pablo Gianini
2022-06-12|Roberto José Mouras, La Plata|Luciano Ventricelli
2022-07-03|Roberto José Mouras, La Plata|Valentín Aguirre
2022-08-14|Rosamonte|Valentín Aguirre
2022-10-02|Parque Ciudad de Río Cuarto|Agustín Martínez
2022-10-23|Parque Provincia de Neuquén|Omar Martínez
2022-11-13|Roberto José Mouras, La Plata|Andrés Jakos
2022-12-04|Ciudad San Nicolás|Andrés Jakos
2021-03-21|Roberto José Mouras, La Plata|Juan Pablo Gianini
2021-04-11|Roberto José Mouras, La Plata|Mariano Werner
2021-06-04|Roberto José Mouras, La Plata|Diego Ciantini
2021-06-27|Roberto José Mouras, La Plata|Gastón Mazzacane
2021-07-18|Roberto José Mouras, La Plata|Nicolás Pezzucchi
2021-08-15|Roberto José Mouras, La Plata|Omar Martínez
2021-09-26|Roberto José Mouras, La Plata|Pedro Boero
2021-10-10|Roberto José Mouras, La Plata|Andrés Jakos
2021-11-07|Viedma|Mariano Werner
2021-11-28|San Juan Villicum|Diego Ciantini
2020-09-27|Ciudad San Nicolás|Matías Rodríguez
2020-11-01|Roberto José Mouras, La Plata|Juan Pablo Gianini
2020-11-29|Roberto José Mouras, La Plata|Mariano Werner
2020-12-06|Roberto José Mouras, La Plata|Juan Pablo Gianini
2019-03-17|Roberto José Mouras, La Plata|Esteban Gini
2019-04-28|Roberto José Mouras, La Plata|Juan Pablo Gianini
2019-05-19|Roberto José Mouras, La Plata|Valentín Aguirre
2019-06-30|Roberto José Mouras, La Plata|Juan Pablo Gianini
2019-07-21|Roberto José Mouras, La Plata|Juan Manuel Silva
2019-08-18|Parque Ciudad de Río Cuarto|Juan Pablo Gianini
2019-09-15|Roberto José Mouras, La Plata|Juan Pablo Gianini
2019-10-06|Parque Provincia de Neuquén|Juan Cruz Benvenuti
2019-11-10|Roberto José Mouras, La Plata|Valentín Aguirre
2019-12-15|Roberto José Mouras, La Plata|Juan Pablo Gianini
2018-09-23|Roberto José Mouras, La Plata|Guillermo Ortelli
2018-11-04|Roberto José Mouras, La Plata|Gastón Mazzacane
2018-11-25|Roberto José Mouras, La Plata|Juan Manuel Silva`),
  },
  tcppk: {
    sesiones: sesionesTCPPK,
    copaDeOro: filas(
      "TC Pista Pick Up",
      `Tomás Pellandino|139|3
Santiago Biagi|139|3
Nahuel Cordone|114|1
Antonino Sganga|113|1
Nicanor Santilli Pazos|102.5|0
Néstor Omar Goya|95.5|0
Luis Catelli|95.5|0
José Alberto Goya|89|0
Alvaro Oroza|61|0
Faustino Cifre|50.5|1
Juan Pablo Alberti|36|1
Gonzalo Aramburu|29.5|0
Juan Antonio Sandin|25.5|0
Manuel Borgert|0|0
Juan Pablo Guiffrey|0|0`,
    ),
    campeonatoGeneral: filas(
      "TC Pista Pick Up",
      `Tomás Pellandino|406.5
Santiago Biagi|401.5
Antonino Sganga|335
Nicanor Santilli Pazos|309
Nahuel Cordone|307
Luis Catelli|305
Faustino Cifre|289.5
Néstor Omar Goya|262
José Alberto Goya|238
Juan Pablo Alberti|223
Alvaro Oroza|211
Manuel Borgert|173.5
Gonzalo Aramburu|168.5
Juan Pablo Guiffrey|135.5
Juan Antonio Sandin|132.5
Marcelo Vergagni|118
Hernán Sala|96
Joaquin Rossoti|94
Joaquín Rossotti|94
José Carlos Montanari|89.5
Emiliano Simonetti|82.5
Tomas Di Salvia|82
Leonardo FORTE|50
Mario Baldo|39
Juan Jose Suarez|34
SALSE SEBASTIAN|34
BRUNO BOCCANERA|32.5
ALESSANDRO SALERNO|31.5
Alejandro Inella|21.5`,
    ),
    temporadas: crearTemporadas(`2026-02-22|Roberto José Mouras|
2026-03-22|Roberto José Mouras|
2026-04-26|Roberto José Mouras|Faustino Cifre
2026-05-17|Roberto José Mouras|Santiago Biagi
2026-06-28|Roberto José Mouras|Juan Pablo Alberti
2026-07-26|Roberto José Mouras|Santiago Biagi
2026-08-16|Juan Manuel Fangio, Rosario|Tomás Pellandino
2026-09-27|Juan Manuel Fangio, Balcarce|Antonino Sganga
2026-10-18|Roberto José Mouras|Tomás Pellandino
2026-11-08|Roberto José Mouras|
2026-12-13|Roberto José Mouras|
2025-02-09|Roberto José Mouras, La Plata|Juan Sebastian Gallo
2025-03-23|Roberto José Mouras, La Plata|Joaquín Ochoa
2025-05-18|Roberto José Mouras, La Plata|Marco Dianda
2025-06-29|Roberto José Mouras, La Plata|Benjamin Ochoa
2025-07-27|Roberto José Mouras, La Plata|Juan Sebastian Gallo
2025-08-17|Ciudad San Nicolás|José Rasuk
2025-08-31|Ciudad de Río Cuarto|Benjamin Ochoa
2025-09-28|Ciudad de Paraná|Thomas Micheloud
2025-10-24|Roberto José Mouras, La Plata|Juan Sebastian Gallo
2025-11-23|Roberto José Mouras, La Plata|Joaquín Ochoa
2025-12-14|Roberto José Mouras, La Plata|Tomás Pellandino
2024-02-11|Roberto José Mouras, La Plata|Ignacio Faín
2024-03-24|Roberto José Mouras, La Plata|Matías Frano
2024-05-19|Roberto José Mouras, La Plata|Marcos Castro
2024-06-09|Roberto José Mouras, La Plata|Ignacio Faín
2024-06-30|Roberto José Mouras, La Plata|Ignacio Faín
2024-07-21|Roberto José Mouras, La Plata|Sebastián Salse
2024-08-11|Roberto José Mouras, La Plata|Sebastián Salse
2024-09-01|Roberto José Mouras, La Plata|Ignacio Faín
2024-10-13|San Juan Villicum|Ignacio Faín
2024-11-03|Oscar Cabalén, Córdoba|Ignacio Faín
2024-12-15|Roberto José Mouras, La Plata|Ignacio Faín
2023-02-26|Roberto José Mouras, La Plata|Nicolás Impiombato
2023-03-19|Roberto José Mouras, La Plata|Lucio Calvani
2023-04-23|Roberto José Mouras, La Plata|Tobías Martínez
2023-05-14|Viedma|Elio Craparo
2023-06-04|Roberto José Mouras, La Plata|Elio Craparo
2023-06-25|Roberto José Mouras, La Plata|Lucio Calvani
2023-07-16|Roberto José Mouras, La Plata|Lucio Calvani
2023-08-06|Roberto José Mouras, La Plata|Elio Craparo
2023-09-10|Roberto José Mouras, La Plata|Nicolás Impiombato
2023-10-08|Gral. San Martín, Comodoro Rivadavia|Elio Craparo
2023-11-05|Roberto José Mouras, La Plata|Sebastián Salse
2023-11-26|Roberto José Mouras, La Plata|Lucio Calvani`),
  },
} satisfies Record<
  "tc" | "tcp" | "tcm" | "tcpm" | "tcpk" | "tcppk",
  ActcFallbackCategory
>;
