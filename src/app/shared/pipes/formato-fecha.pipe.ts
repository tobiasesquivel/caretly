import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'formatoFecha',
  standalone: true,
})
export class FormatoFechaPipe implements PipeTransform {
  transform(fecha: string | Date, formato: 'completo' | 'corto' | 'fechaHora' = 'completo', hora?: string): string {
    if (!fecha) return '';

    let fechaObj: Date;
    
    if (typeof fecha === 'string') {
      // Si se proporciona hora, combinarla con la fecha
      if (hora && formato === 'fechaHora') {
        fechaObj = new Date(fecha + 'T' + hora);
      } else {
        fechaObj = new Date(fecha);
      }
    } else {
      fechaObj = fecha;
    }

    if (isNaN(fechaObj.getTime())) {
      return '';
    }

    switch (formato) {
      case 'completo':
        // Formato: "lunes, 15 de enero de 2024"
        const opcionesCompleto: Intl.DateTimeFormatOptions = {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        };
        return fechaObj.toLocaleDateString('es-ES', opcionesCompleto);

      case 'corto':
        // Formato: "15 ene 2024"
        const opcionesCorto: Intl.DateTimeFormatOptions = {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        };
        return fechaObj.toLocaleDateString('es-ES', opcionesCorto);

      case 'fechaHora':
        // Formato: "15 ene 2024, 10:30"
        const opcionesFechaHora: Intl.DateTimeFormatOptions = {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        };
        return fechaObj.toLocaleString('es-ES', opcionesFechaHora);

      default:
        return fechaObj.toLocaleDateString('es-ES');
    }
  }
}

