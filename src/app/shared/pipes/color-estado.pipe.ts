import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'colorEstado',
  standalone: true,
})
export class ColorEstadoPipe implements PipeTransform {
  transform(estado: string | null | undefined): string {
    if (!estado) return 'bg-gray-500';

    const estadoLower = estado.toLowerCase();

    switch (estadoLower) {
      case 'pendiente':
        return 'bg-purple-500';
      case 'cancelado':
        return 'bg-red-500';
      case 'realizado':
        return 'bg-green-500';
      case 'aceptado':
        return 'bg-blue-500';
      case 'rechazado':
        return 'bg-orange-500';
      case 'finalizado':
        return 'bg-teal-500';
      default:
        return 'bg-gray-500';
    }
  }
}

