export enum TipoInforme {
  LOG_INGRESOS = 'log-ingresos',
  TURNOS_POR_ESPECIALIDAD = 'turnos-por-especialidad',
  TURNOS_POR_DIA = 'turnos-por-dia',
  TURNOS_SOLICITADOS_POR_MEDICO = 'turnos-solicitados-por-medico',
  TURNOS_FINALIZADOS_POR_MEDICO = 'turnos-finalizados-por-medico'
}

export interface OpcionInforme {
  valor: TipoInforme;
  etiqueta: string;
  descripcion: string;
}

