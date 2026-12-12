export type CampeonIndyCar = {
  anio: number;
  campeon: string;
  auto: string;
};

export const campeonesIndyCar: CampeonIndyCar[] = [
  {
    anio: 2026,
    campeon: "Álex Palou",
    auto: "Chip Ganassi Racing / Honda",
  },
  { anio: 2025, campeon: "Álex Palou", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2024, campeon: "Álex Palou", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2023, campeon: "Álex Palou", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2022, campeon: "Will Power", auto: "Team Penske · Chevrolet" },
  { anio: 2021, campeon: "Álex Palou", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2020, campeon: "Scott Dixon", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2019, campeon: "Josef Newgarden", auto: "Team Penske · Chevrolet" },
  { anio: 2018, campeon: "Scott Dixon", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2017, campeon: "Josef Newgarden", auto: "Team Penske · Chevrolet" },
  { anio: 2016, campeon: "Simon Pagenaud", auto: "Team Penske · Chevrolet" },
  { anio: 2015, campeon: "Scott Dixon", auto: "Chip Ganassi Racing · Chevrolet" },
  { anio: 2014, campeon: "Will Power", auto: "Team Penske · Chevrolet" },
  { anio: 2013, campeon: "Scott Dixon", auto: "Chip Ganassi Racing · Honda" },
  {
    anio: 2012,
    campeon: "Ryan Hunter-Reay",
    auto: "Andretti Autosport · Chevrolet",
  },
  { anio: 2011, campeon: "Dario Franchitti", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2010, campeon: "Dario Franchitti", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2009, campeon: "Dario Franchitti", auto: "Chip Ganassi Racing · Honda" },
  { anio: 2008, campeon: "Scott Dixon", auto: "Chip Ganassi Racing · Honda" },
  {
    anio: 2007,
    campeon: "Dario Franchitti",
    auto: "Andretti Green Racing · Honda",
  },
  { anio: 2006, campeon: "Sam Hornish Jr.", auto: "Team Penske · Chevrolet" },
  {
    anio: 2005,
    campeon: "Dan Wheldon",
    auto: "Andretti Green Racing · Honda",
  },
  {
    anio: 2004,
    campeon: "Tony Kanaan",
    auto: "Andretti Green Racing · Honda",
  },
  {
    anio: 2003,
    campeon: "Scott Dixon",
    auto: "Target Chip Ganassi Racing · Toyota",
  },
  { anio: 2002, campeon: "Sam Hornish Jr.", auto: "Panther Racing · Chevrolet" },
  { anio: 2001, campeon: "Sam Hornish Jr.", auto: "Panther Racing · Oldsmobile" },
  { anio: 2000, campeon: "Buddy Lazier", auto: "Hemelgarn Racing · Oldsmobile" },
  { anio: 1999, campeon: "Greg Ray", auto: "Team Menard · Oldsmobile" },
  {
    anio: 1998,
    campeon: "Kenny Bräck",
    auto: "A. J. Foyt Enterprises · Oldsmobile",
  },
  { anio: 1997, campeon: "Tony Stewart", auto: "Team Menard · Oldsmobile" },
  {
    anio: 1996,
    campeon: "Buzz Calkins",
    auto: "Bradley Motorsports · Oldsmobile",
  },
];

export const titulosIndyCar = campeonesIndyCar.reduce<Record<string, number>>(
  (totales, { campeon }) => {
    totales[campeon] = (totales[campeon] ?? 0) + 1;
    return totales;
  },
  {},
);

export const maximosCampeonesIndyCar = Object.entries(titulosIndyCar)
  .map(([piloto, titulos]) => ({ piloto, titulos }))
  .sort((a, b) => b.titulos - a.titulos || a.piloto.localeCompare(b.piloto));
