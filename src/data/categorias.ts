// Datos de prueba iniciales (después vendrán de la base de datos)
export interface Sesion {
  dia: string;
  hora: string;
  nombre: string;
  estado: string;
  detalle: string;
  ganador?: string;
  lider?: string;
  poleman?: string;
  resultado?: string;
  tv: string;
}

export interface PilotoCampeonato {
  pos: number;
  piloto: string;
  equipo: string;
  numero?: string | null;
  pg?: number;
  puntos?: number | null;
  victorias?: number;
  lastre?: number | null;
  subtabla?: string;
  destacado?: boolean;
}

export interface EventoCalendarioTN {
  fechaNumero: number;
  fechaTexto: string;
  fechaISO: string | null;
  circuito: string;
  lugar: string;
  ganadorClase3: string | null;
  ganadorClase2: string | null;
}

export interface FechaTemporadaCategoria {
  fechaNumero: string;
  fechaTexto: string;
  fechaISO?: string;
  circuito: string;
  ganador?: string;
  ganadorClase3?: string;
  ganadorClase2?: string;
}

export interface TemporadaCategoria {
  anio: number;
  fechas: FechaTemporadaCategoria[];
}

export interface HistorialCampeon {
  anio: number;
  temporada?: string;
  campeon: string;
  auto: string;
}

export interface EscuderiaCampeonato {
  pos: number;
  escuderia: string;
  puntos: number;
  victorias: number;
}

export interface Categoria {
  id: string | number;
  nombre: string;
  tipo: string;
  bandera: string;
  evento: string;
  fecha: string;
  fecha_actual?: string | null;
  proxima_fecha?: string | null;
  fecha_texto?: string;
  en_vivo?: boolean;
  enVivo?: boolean;
  sesiones?: Sesion[];
  campeonato?: PilotoCampeonato[];
  calendarioTN?: EventoCalendarioTN[];
  temporadas?: TemporadaCategoria[];
  copaDeOro?: PilotoCampeonato[];
  campeonatoGeneral?: PilotoCampeonato[];
  campeonatoEsPlantel?: boolean;
  temporadaFinalizada?: boolean;
  historial?: HistorialCampeon[];
  campeonatoEscuderiasActual?: EscuderiaCampeonato[];
}
