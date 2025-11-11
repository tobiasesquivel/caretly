import { Pipe, PipeTransform } from '@angular/core';
import { MiTurnoPaciente } from '@features/turnos/modelos/miTurnoPaciente';

@Pipe({
  name: 'filtroTurnosPaciente',
  standalone: true,
})
export class FiltroTurnosPacientePipe implements PipeTransform {
  transform(turnos: MiTurnoPaciente[] | null | undefined, termino: string): MiTurnoPaciente[] {
    if (!turnos) return [];
    if (!termino || termino.trim().length === 0) return turnos;

    const terminoLower = termino.toLowerCase().trim();
    
    return turnos.filter(turno => {
      // Búsqueda en campos básicos del turno
      const especialidadMatch = turno.nombreEspecialidad?.toLowerCase().includes(terminoLower) || false;
      const especialistaMatch = turno.nombreEspecialista?.toLowerCase().includes(terminoLower) || false;
      const fechaMatch = turno.fecha?.toLowerCase().includes(terminoLower) || false;
      const horaMatch = turno.horaInicio?.toLowerCase().includes(terminoLower) || false;
      const estadoMatch = turno.estado?.toLowerCase().includes(terminoLower) || false;
      const reseniaMatch = turno.resenia?.toLowerCase().includes(terminoLower) || false;
      
      // Búsqueda en historia clínica (datos fijos)
      let historiaClinicaMatch = false;
      if (turno.historiaClinica?.historiaClinica) {
        const hc = turno.historiaClinica.historiaClinica;
        historiaClinicaMatch = 
          hc.altura?.toString().includes(terminoLower) ||
          hc.peso?.toString().includes(terminoLower) ||
          hc.temperatura?.toString().includes(terminoLower) ||
          hc.presion?.toLowerCase().includes(terminoLower) ||
          hc.fecha?.toLowerCase().includes(terminoLower) ||
          false;
      }
      
      // Búsqueda en datos dinámicos de la historia clínica
      let datosDinamicosMatch = false;
      if (turno.historiaClinica?.datosDinamicos) {
        datosDinamicosMatch = turno.historiaClinica.datosDinamicos.some(dato => 
          dato.clave?.toLowerCase().includes(terminoLower) ||
          dato.valor?.toLowerCase().includes(terminoLower)
        );
      }
      
      return especialidadMatch || especialistaMatch || fechaMatch || horaMatch || 
             estadoMatch || reseniaMatch || historiaClinicaMatch || datosDinamicosMatch;
    });
  }
}

