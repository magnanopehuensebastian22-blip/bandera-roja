export type CampeonTN = {
  anio: number;
  campeon: string;
};

export const historialTNClase3: CampeonTN[] = [
  { anio: 2026, campeon: "Agustín Canapino" },
  { anio: 2025, campeon: "Julián Santero" },
  { anio: 2024, campeon: "Alfonso Domenech" },
  { anio: 2023, campeon: "Leonel Pernía" },
  { anio: 2022, campeon: "Jonatan Castellano" },
  { anio: 2021, campeon: "Julián Santero" },
  { anio: 2020, campeon: "José Manuel Urcera" },
  { anio: 2019, campeon: "José Manuel Urcera" },
  { anio: 2018, campeon: "Leonel Pernía" },
  { anio: 2017, campeon: "Mariano Werner" },
  { anio: 2016, campeon: "Emanuel Moriatis" },
  { anio: 2015, campeon: "Facundo Chapur" },
  { anio: 2014, campeon: "Matías Rossi" },
  { anio: 2013, campeon: "Facundo Chapur" },
  { anio: 2012, campeon: "Emanuel Moriatis" },
  { anio: 2011, campeon: "Fabián Yannantuoni" },
  { anio: 2010, campeon: "Carlos Okulovich" },
  { anio: 2009, campeon: "Marcelo Bugliotti" },
  { anio: 2008, campeon: "Esteban Tuero" },
  { anio: 2007, campeon: "Ezequiel Bosio" },
  { anio: 2006, campeon: "Hugo Lepphaille" },
  { anio: 2005, campeon: "Patricio Di Palma" },
  { anio: 2004, campeon: "Pablo Redolfi" },
  { anio: 2003, campeon: "Ernesto Bessone II" },
  { anio: 2002, campeon: "Nicolás Vuyovich" },
  { anio: 2001, campeon: "Lucas Armellini" },
  { anio: 2000, campeon: "Walter Tanoni" },
  { anio: 1999, campeon: "Oscar Canela" },
  { anio: 1998, campeon: "Omar Darío Bonomo" },
  { anio: 1997, campeon: "Norberto Della Santina" },
  { anio: 1996, campeon: "Omar Suriani" },
  { anio: 1995, campeon: "Rafael Verna" },
  { anio: 1994, campeon: "Gerardo Del Campo" },
  { anio: 1993, campeon: "Gerardo Del Campo" },
  { anio: 1992, campeon: "Omar Darío Bonomo" },
  { anio: 1991, campeon: "Pablo Peón" },
  { anio: 1990, campeon: "Pablo Peón" },
  { anio: 1989, campeon: "Ricardo Albertengo" },
  { anio: 1988, campeon: "Fernando Adba" },
  { anio: 1987, campeon: "Jorge Maggi" },
  { anio: 1986, campeon: "Jorge Maggi" },
  { anio: 1985, campeon: "Eduardo García Gómez" },
  { anio: 1984, campeon: "José Cano" },
  { anio: 1983, campeon: "Arnoldo Capra" },
];

export const historialTNClase2: CampeonTN[] = [
  { anio: 2026, campeon: "Tomás Vitar" },
  { anio: 2025, campeon: "Bautista Damiani" },
  { anio: 2024, campeon: "Thiago Martínez" },
  { anio: 2023, campeon: "Thiago Martínez" },
  { anio: 2022, campeon: "Matías Cravero" },
  { anio: 2021, campeon: "Emanuel Abdala" },
  { anio: 2020, campeon: "Nicolás Posco" },
  { anio: 2019, campeon: "Ever Franetovich" },
  { anio: 2018, campeon: "Nicolás Posco" },
  { anio: 2017, campeon: "Alejandro Bucci" },
  { anio: 2016, campeon: "Alfonso Domenech" },
  { anio: 2015, campeon: "Adrián Percaz" },
  { anio: 2014, campeon: "Hanna Abdallah" },
  { anio: 2013, campeon: "Matías Machuca" },
  { anio: 2012, campeon: "Facundo Chapur" },
  { anio: 2011, campeon: "Bruno Bosio" },
  { anio: 2010, campeon: "Adrián Percaz" },
  { anio: 2009, campeon: "Iván Ciccarelli" },
  { anio: 2008, campeon: "Leandro Vallasciani" },
  { anio: 2007, campeon: "Joaquín Volpi" },
  { anio: 2006, campeon: "Iván Saturni" },
  { anio: 2005, campeon: "Juan Pedro Heguy" },
  { anio: 2004, campeon: "Juan Pedro Heguy" },
  { anio: 2003, campeon: "Néstor Percaz" },
  { anio: 2002, campeon: "Néstor Percaz" },
  { anio: 2001, campeon: "Javier Romera" },
  { anio: 2000, campeon: "Nicolás Vuyovich" },
  { anio: 1999, campeon: "Adrián Hang" },
  { anio: 1998, campeon: "Claudio Bisceglia" },
  { anio: 1997, campeon: "Julio Catalán Magni" },
  { anio: 1996, campeon: "Hugo Lepphaille" },
  { anio: 1995, campeon: "Carlos Míguez" },
  { anio: 1994, campeon: "Rafael Verna" },
  { anio: 1993, campeon: "Rafael Verna" },
  { anio: 1992, campeon: "Rafael Verna" },
  { anio: 1991, campeon: "René Zanatta" },
  { anio: 1990, campeon: "René Zanatta" },
  { anio: 1989, campeon: "Rafael Verna" },
  { anio: 1988, campeon: "Ernesto Rodríguez" },
  { anio: 1987, campeon: "Omar Darío Bonomo" },
  { anio: 1986, campeon: "Omar Darío Bonomo" },
  { anio: 1985, campeon: "Ernesto Bessone I" },
  { anio: 1984, campeon: "Hugo Olmi" },
  { anio: 1983, campeon: "Carlos Zabala" },
];

const calcularTop5 = (historial: CampeonTN[]) =>
  Object.entries(
    historial.reduce<Record<string, number>>((titulos, { campeon }) => {
      titulos[campeon] = (titulos[campeon] ?? 0) + 1;
      return titulos;
    }, {}),
  )
    .map(([campeon, titulos]) => ({ campeon, titulos }))
    .sort((a, b) => b.titulos - a.titulos || a.campeon.localeCompare(b.campeon))
    .slice(0, 5);

export const top5TNClase3 = calcularTop5(historialTNClase3);
export const top5TNClase2 = calcularTop5(historialTNClase2);
