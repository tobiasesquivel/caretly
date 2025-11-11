import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filtro',
  standalone: true,
})
export class FiltroPipe implements PipeTransform {
  transform<T extends Record<string, any>>(
    usuarios: T[] | null | undefined,
    campo: keyof T,
    valor: string
  ): T[] {
    if (!usuarios) return [];
    const filtro = valor.toLowerCase();
    return usuarios.filter((usuario) => {
      const valorCampo = usuario[campo]?.toString().toLowerCase() || '';
      return valorCampo.includes(filtro);
    });
  }
}