import type { HistorialCampeon } from "./categorias";

const crearHistorial = (
  campeones: [number, string][],
  equipos: Record<number, string> = {},
): HistorialCampeon[] =>
  campeones.map(([anio, campeon]) => ({
    anio,
    campeon,
    auto: equipos[anio] || "Campeonato mundial",
  }));

export const campeonesMotoGP = crearHistorial(
  [
    [2026, "Marc Márquez"],
    [2025, "Marc Márquez"],
    [2024, "Jorge Martín"],
    [2023, "Francesco Bagnaia"],
    [2022, "Francesco Bagnaia"],
    [2021, "Fabio Quartararo"],
    [2020, "Joan Mir"],
    [2019, "Marc Márquez"],
    [2018, "Marc Márquez"],
    [2017, "Marc Márquez"],
    [2016, "Marc Márquez"],
    [2015, "Jorge Lorenzo"],
    [2014, "Marc Márquez"],
    [2013, "Marc Márquez"],
    [2012, "Jorge Lorenzo"],
    [2011, "Casey Stoner"],
    [2010, "Jorge Lorenzo"],
    [2009, "Valentino Rossi"],
    [2008, "Valentino Rossi"],
    [2007, "Casey Stoner"],
    [2006, "Nicky Hayden"],
    [2005, "Valentino Rossi"],
    [2004, "Valentino Rossi"],
    [2003, "Valentino Rossi"],
    [2002, "Valentino Rossi"],
    [2001, "Valentino Rossi"],
    [2000, "Kenny Roberts Jr."],
    [1999, "Álex Crivillé"],
    [1998, "Mick Doohan"],
    [1997, "Mick Doohan"],
    [1996, "Mick Doohan"],
    [1995, "Mick Doohan"],
    [1994, "Mick Doohan"],
    [1993, "Kevin Schwantz"],
    [1992, "Wayne Rainey"],
    [1991, "Wayne Rainey"],
    [1990, "Wayne Rainey"],
    [1989, "Eddie Lawson"],
    [1988, "Eddie Lawson"],
    [1987, "Wayne Gardner"],
    [1986, "Eddie Lawson"],
    [1985, "Freddie Spencer"],
    [1984, "Eddie Lawson"],
    [1983, "Freddie Spencer"],
    [1982, "Franco Uncini"],
    [1981, "Marco Lucchinelli"],
    [1980, "Kenny Roberts"],
    [1979, "Kenny Roberts"],
    [1978, "Kenny Roberts"],
    [1977, "Barry Sheene"],
    [1976, "Barry Sheene"],
    [1975, "Giacomo Agostini"],
    [1974, "Phil Read"],
    [1973, "Giacomo Agostini"],
    [1972, "Giacomo Agostini"],
    [1971, "Giacomo Agostini"],
    [1970, "Giacomo Agostini"],
    [1969, "Giacomo Agostini"],
    [1968, "Giacomo Agostini"],
    [1967, "Giacomo Agostini"],
    [1966, "Giacomo Agostini"],
    [1965, "Mike Hailwood"],
    [1964, "Mike Hailwood"],
    [1963, "Mike Hailwood"],
    [1962, "Mike Hailwood"],
    [1961, "Gary Hocking"],
    [1960, "John Surtees"],
    [1959, "John Surtees"],
    [1958, "John Surtees"],
    [1957, "Libero Liberati"],
    [1956, "John Surtees"],
    [1955, "Geoff Duke"],
    [1954, "Geoff Duke"],
    [1953, "Geoff Duke"],
    [1952, "Umberto Masetti"],
    [1951, "Geoff Duke"],
    [1950, "Umberto Masetti"],
    [1949, "Leslie Graham"],
  ],
  {
    2026: "Aprilia",
    2025: "Ducati Lenovo Team · Ducati",
    2024: "Prima Pramac Racing · Ducati",
    2023: "Ducati Lenovo Team · Ducati",
    2022: "Ducati Lenovo Team · Ducati",
    2021: "Monster Energy Yamaha · Yamaha",
    2020: "Team Suzuki Ecstar · Suzuki",
    2019: "Repsol Honda Team · Honda",
    2015: "Movistar Yamaha · Yamaha",
    2011: "Repsol Honda · Honda",
    2007: "Ducati Marlboro · Ducati",
  },
);

export const campeonesMoto2 = crearHistorial(
  [
    [2026, "Manuel González"],
    [2025, "Diogo Moreira"],
    [2024, "Ai Ogura"],
    [2023, "Pedro Acosta"],
    [2022, "Augusto Fernández"],
    [2021, "Remy Gardner"],
    [2020, "Enea Bastianini"],
    [2019, "Álex Márquez"],
    [2018, "Francesco Bagnaia"],
    [2017, "Franco Morbidelli"],
  ],
  {
    2026: "Liqui Moly Dynavolt Intact GP",
    2025: "Italtrans Racing Team",
    2024: "MT Helmets – MSI",
    2023: "Red Bull KTM Ajo",
    2022: "Red Bull KTM Ajo",
    2021: "Red Bull KTM Ajo",
    2020: "Italtrans Racing Team",
    2019: "Marc VDS Racing Team",
    2018: "Sky Racing Team VR46",
    2017: "EG 0,0 Marc VDS",
  },
);

export const campeonesMoto3 = crearHistorial(
  [
    [2026, "Máximo Quiles"],
    [2025, "José Antonio Rueda"],
    [2024, "David Alonso"],
    [2023, "Jaume Masià"],
    [2022, "Izan Guevara"],
    [2021, "Pedro Acosta"],
    [2020, "Albert Arenas"],
    [2019, "Lorenzo Dalla Porta"],
    [2018, "Jorge Martín"],
    [2017, "Joan Mir"],
  ],
  {
    2026: "KTM / CFMoto Gaviota Aspar Team",
    2025: "Red Bull KTM Ajo",
    2024: "CFMoto Aspar Team",
    2023: "Leopard Racing",
    2022: "GASGAS Aspar Team",
    2021: "Red Bull KTM Ajo",
    2020: "Aspar Team",
    2019: "Leopard Racing",
    2018: "Gresini Racing Moto3",
    2017: "Leopard Racing",
  },
);

export const maximosCampeonesMotoGP = Object.entries(
  campeonesMotoGP.reduce<Record<string, number>>((totales, { campeon }) => {
    totales[campeon] = (totales[campeon] ?? 0) + 1;
    return totales;
  }, {}),
)
  .map(([piloto, titulos]) => ({ piloto, titulos }))
  .sort((a, b) => b.titulos - a.titulos || a.piloto.localeCompare(b.piloto));

const campeonesNASCAR: [number, string][] = [
  [2026, "Kyle Larson"],
  [2025, "Kyle Larson"],
  [2024, "Joey Logano"],
  [2023, "Ryan Blaney"],
  [2022, "Joey Logano"],
  [2021, "Kyle Larson"],
  [2020, "Chase Elliott"],
  [2019, "Kyle Busch"],
  [2018, "Joey Logano"],
  [2017, "Martin Truex Jr."],
  [2016, "Jimmie Johnson"],
  [2015, "Kyle Busch"],
  [2014, "Kevin Harvick"],
  [2013, "Jimmie Johnson"],
  [2012, "Brad Keselowski"],
  [2011, "Tony Stewart"],
  [2010, "Jimmie Johnson"],
  [2009, "Jimmie Johnson"],
  [2008, "Jimmie Johnson"],
  [2007, "Jimmie Johnson"],
  [2006, "Jimmie Johnson"],
  [2005, "Tony Stewart"],
  [2004, "Kurt Busch"],
  [2003, "Matt Kenseth"],
  [2002, "Tony Stewart"],
  [2001, "Jeff Gordon"],
  [2000, "Bobby Labonte"],
  [1999, "Dale Jarrett"],
  [1998, "Jeff Gordon"],
  [1997, "Jeff Gordon"],
  [1996, "Terry Labonte"],
  [1995, "Jeff Gordon"],
  [1994, "Dale Earnhardt"],
  [1993, "Dale Earnhardt"],
  [1992, "Alan Kulwicki"],
  [1991, "Dale Earnhardt"],
  [1990, "Dale Earnhardt"],
  [1989, "Rusty Wallace"],
  [1988, "Bill Elliott"],
  [1987, "Dale Earnhardt"],
  [1986, "Dale Earnhardt"],
  [1985, "Darrell Waltrip"],
  [1984, "Terry Labonte"],
  [1983, "Bobby Allison"],
  [1982, "Darrell Waltrip"],
  [1981, "Darrell Waltrip"],
  [1980, "Dale Earnhardt"],
  [1979, "Richard Petty"],
  [1978, "Cale Yarborough"],
  [1977, "Cale Yarborough"],
  [1976, "Cale Yarborough"],
  [1975, "Richard Petty"],
  [1974, "Richard Petty"],
  [1973, "Benny Parsons"],
  [1972, "Richard Petty"],
  [1971, "Richard Petty"],
  [1970, "Bobby Isaac"],
  [1969, "David Pearson"],
  [1968, "David Pearson"],
  [1967, "Richard Petty"],
  [1966, "David Pearson"],
  [1965, "Ned Jarrett"],
  [1964, "Richard Petty"],
  [1963, "Joe Weatherly"],
  [1962, "Joe Weatherly"],
  [1961, "Ned Jarrett"],
  [1960, "Rex White"],
  [1959, "Lee Petty"],
  [1958, "Lee Petty"],
  [1957, "Buck Baker"],
  [1956, "Buck Baker"],
  [1955, "Tim Flock"],
  [1954, "Lee Petty"],
  [1953, "Herb Thomas"],
  [1952, "Tim Flock"],
  [1951, "Herb Thomas"],
  [1950, "Bill Rexford"],
  [1949, "Red Byron"],
];

export const campeonesNASCARCup = crearHistorial(
  campeonesNASCAR,
  {
    2026: "Chevrolet Camaro ZL1 (Hendrick Motorsports)",
    2025: "Hendrick Motorsports · Chevrolet",
    2024: "Team Penske · Ford",
    2023: "Team Penske · Ford",
    2022: "Team Penske · Ford",
    2021: "Hendrick Motorsports · Chevrolet",
    2020: "Hendrick Motorsports · Chevrolet",
    2019: "Joe Gibbs Racing · Toyota",
    2018: "Team Penske · Ford",
    2017: "Furniture Row Racing · Toyota",
    2016: "Hendrick Motorsports · Chevrolet",
  },
);

export const maximosCampeonesNASCAR = Object.entries(
  campeonesNASCAR.reduce<Record<string, number>>((totales, [, piloto]) => {
    totales[piloto] = (totales[piloto] ?? 0) + 1;
    return totales;
  }, {}),
)
  .map(([piloto, titulos]) => ({ piloto, titulos }))
  .sort((a, b) => b.titulos - a.titulos || a.piloto.localeCompare(b.piloto));

export const campeonesWEC: HistorialCampeon[] = [
  {
    anio: 2026,
    campeon: "Brendon Hartley · Ryō Hirakawa · Sébastien Buemi",
    auto: "Toyota GR010 Hybrid (Toyota)",
  },
  {
    anio: 2025,
    campeon: "Alessandro Pier Guidi · James Calado · Antonio Giovinazzi",
    auto: "Ferrari 499P",
  },
  {
    anio: 2024,
    campeon: "Kamui Kobayashi · Nyck de Vries · Mike Conway",
    auto: "Toyota GR010 Hybrid",
  },
  {
    anio: 2023,
    campeon: "Sébastien Buemi · Brendon Hartley · Ryo Hirakawa",
    auto: "Toyota GR010 Hybrid",
  },
  {
    anio: 2022,
    campeon: "Sébastien Buemi · Brendon Hartley · Ryo Hirakawa",
    auto: "Toyota GR010 Hybrid",
  },
  {
    anio: 2021,
    campeon: "Mike Conway · Kamui Kobayashi · José María López 🇦🇷",
    auto: "Toyota GR010 Hybrid",
  },
  {
    anio: 2020,
    temporada: "2019-20",
    campeon: "Mike Conway · Kamui Kobayashi · José María López 🇦🇷",
    auto: "Toyota TS050 Hybrid",
  },
  {
    anio: 2019,
    temporada: "2018-19",
    campeon: "Sébastien Buemi · Kazuki Nakajima · Fernando Alonso",
    auto: "Toyota TS050 Hybrid",
  },
  {
    anio: 2017,
    campeon: "Timo Bernhard · Brendon Hartley · Earl Bamber",
    auto: "Porsche 919 Hybrid",
  },
  {
    anio: 2016,
    campeon: "Timo Bernhard · Brendon Hartley · Mark Webber",
    auto: "Porsche 919 Hybrid",
  },
  {
    anio: 2015,
    campeon: "Timo Bernhard · Brendon Hartley · Mark Webber",
    auto: "Porsche 919 Hybrid",
  },
  {
    anio: 2014,
    campeon: "Anthony Davidson · Sébastien Buemi",
    auto: "Toyota TS040 Hybrid",
  },
  {
    anio: 2013,
    campeon: "Anthony Davidson · Sébastien Buemi",
    auto: "Toyota TS030 Hybrid",
  },
  {
    anio: 2012,
    campeon: "Marcel Fässler · André Lotterer · Benoît Tréluyer",
    auto: "Audi R18 e-tron quattro",
  },
];

export const constructoresWEC: HistorialCampeon[] = [
  { anio: 2026, campeon: "Toyota", auto: "Toyota GR010 Hybrid" },
  { anio: 2025, campeon: "Ferrari", auto: "Ferrari 499P" },
  { anio: 2024, campeon: "Toyota", auto: "Toyota GR010 Hybrid" },
  { anio: 2023, campeon: "Toyota", auto: "Toyota GR010 Hybrid" },
  { anio: 2022, campeon: "Toyota", auto: "Toyota GR010 Hybrid" },
  { anio: 2021, campeon: "Toyota", auto: "Toyota GR010 Hybrid" },
  { anio: 2020, campeon: "Toyota", auto: "Toyota TS050 Hybrid" },
  { anio: 2019, campeon: "Toyota", auto: "Toyota TS050 Hybrid" },
  { anio: 2018, campeon: "Porsche", auto: "Porsche 919 Hybrid" },
  { anio: 2017, campeon: "Porsche", auto: "Porsche 919 Hybrid" },
  { anio: 2016, campeon: "Porsche", auto: "Porsche 919 Hybrid" },
  { anio: 2015, campeon: "Porsche", auto: "Porsche 919 Hybrid" },
  { anio: 2014, campeon: "Toyota", auto: "Toyota TS040 Hybrid" },
  { anio: 2013, campeon: "Audi", auto: "Audi R18 e-tron quattro" },
  { anio: 2012, campeon: "Audi", auto: "Audi R18 e-tron quattro" },
];

export const temporadasConstructoresWEC: HistorialCampeon[] =
  constructoresWEC.map((campeon) => ({
    ...campeon,
    temporada:
      campeon.anio === 2020
        ? "2019-20"
        : campeon.anio === 2019
          ? "2018-19"
          : undefined,
  }));

export const maximosConstructoresWEC = Object.entries(
  constructoresWEC.reduce<Record<string, number>>((totales, { campeon }) => {
    totales[campeon] = (totales[campeon] ?? 0) + 1;
    return totales;
  }, {}),
)
  .map(([constructor, titulos]) => ({ constructor, titulos }))
  .sort(
    (a, b) =>
      b.titulos - a.titulos || a.constructor.localeCompare(b.constructor),
  );

export const maximosCampeonesWEC = Object.entries(
  campeonesWEC.reduce<Record<string, number>>((totales, { campeon }) => {
    campeon.split(" · ").forEach((piloto) => {
      totales[piloto] = (totales[piloto] ?? 0) + 1;
    });
    return totales;
  }, {}),
)
  .map(([piloto, titulos]) => ({ piloto, titulos }))
  .sort((a, b) => b.titulos - a.titulos || a.piloto.localeCompare(b.piloto));

export const campeonesFormulaE = crearHistorial([
  [2026, "Pascal Wehrlein"],
  [2025, "Oliver Rowland"],
  [2024, "Pascal Wehrlein"],
  [2023, "Jake Dennis"],
  [2022, "Stoffel Vandoorne"],
  [2021, "Nyck de Vries"],
  [2020, "António Félix da Costa"],
  [2019, "Jean-Éric Vergne"],
  [2018, "Jean-Éric Vergne"],
  [2017, "Sébastien Buemi"],
  [2016, "Sébastien Buemi"],
  [2015, "Nelson Piquet Jr."],
], {
  2026: "Porsche Formula E Team · Porsche",
}).map((campeon) => ({
  ...campeon,
  temporada:
    campeon.anio === 2026
      ? "2025-26"
      : `${campeon.anio - 1}-${String(campeon.anio).slice(-2)}`,
}));

export const maximosCampeonesFormulaE = Object.entries(
  campeonesFormulaE.reduce<Record<string, number>>(
    (totales, { campeon }) => {
      totales[campeon] = (totales[campeon] ?? 0) + 1;
      return totales;
    },
    {},
  ),
)
  .map(([piloto, titulos]) => ({ piloto, titulos }))
  .sort((a, b) => b.titulos - a.titulos || a.piloto.localeCompare(b.piloto));
