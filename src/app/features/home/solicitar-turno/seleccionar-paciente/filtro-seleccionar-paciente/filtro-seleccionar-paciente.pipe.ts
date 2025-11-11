import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filtroSeleccionarPaciente',
  standalone: true
})
export class FiltroSeleccionarPacientePipe implements PipeTransform {
  transform(pacientes: any[] | null, field: string, search: string): any[] {
    if (!pacientes) return [];
    if (!search || search.trim().length === 0) return pacientes;

    const lowerSearch = search.toLowerCase().trim();
    return pacientes.filter(p =>
      p[field] &&
      (
        (p[field].nombre && p[field].nombre.toLowerCase().includes(lowerSearch)) ||
        (p[field].apellido && p[field].apellido.toLowerCase().includes(lowerSearch)) ||
        ((p[field].nombre + ' ' + p[field].apellido).toLowerCase().includes(lowerSearch)) ||
        ((p[field].apellido + ' ' + p[field].nombre).toLowerCase().includes(lowerSearch))
      )
    );
  }
}
