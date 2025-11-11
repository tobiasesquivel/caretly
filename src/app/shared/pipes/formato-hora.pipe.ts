import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'formatoHora',
  standalone: true,
})
export class FormatoHoraPipe implements PipeTransform {
  transform(hora: string | null | undefined): string {
    if (!hora) return '';
    
    // Si la hora viene en formato HH:MM, agregar "hs"
    return `${hora} hs`;
  }
}

