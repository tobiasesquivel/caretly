import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { from, Observable, of } from 'rxjs';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { EspecialidadDTO } from '@features/usuarios/especialidades/modelos/especialidadDTO';
@Component({
  selector: 'app-seleccionar-especialidad',
  imports: [AsyncPipe, TitleCasePipe],
  templateUrl: './seleccionar-especialidad.component.html',
  styleUrl: './seleccionar-especialidad.component.css'
})
export class SeleccionarEspecialidadComponent implements OnInit {

  @Input() especialista!: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  };

  @Output() especialidadSeleccionada = new EventEmitter<{
    id: number;
    nombre: string;
  }>();

  especialistaEspecialidades$: Observable<{
    id: number,
    nombre: string
  }[]> = of([]);

  especialidadSeleccionadaId: number | null = null;

  constructor(
    private especialistaEspecialidadesService: EspecialistasEspecialidadesService,
    private especialidadService: EspecialidadesService
  ) { }

  async ngOnInit(): Promise<void> {
    this.especialistaEspecialidades$ = of(await this.obtenerEspecialidades());
  }


  private async obtenerEspecialidades(): Promise<{
    id: number,
    nombre: string
  }[]> {
    const especialistaEspecialidades: EspecialistaEspecialidadDTO[] = await this.especialistaEspecialidadesService.obtenerEspecialidadesPorEspecialista(this.especialista.id);

    const especialidades: { id: number, nombre: string }[] = [];

    for (const especialistaEspecialidad of especialistaEspecialidades) {
      const especialidad = await this.especialidadService.obtenerPorId(especialistaEspecialidad.id_especialidad);
      especialidades.push({
        id: especialistaEspecialidad.id_especialidad,
        nombre: especialidad.nombre
      });
    }

    return especialidades;
  }

  obtenerRutaImagen(nombreEspecialidad: string): string {
    // Intenta cargar la imagen con el nombre de la especialidad
    // Si no existe, el handler onErrorImagen cargará la imagen por defecto
    return `/assets/${nombreEspecialidad.toLowerCase()}.jpg`;
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== '/assets/default.jpg') {
      // Si la imagen no existe, cargar la imagen por defecto
      img.src = '/assets/default.jpg';
    }
  }

  onEspecialidadSeleccionada(especialidad: {
    id: number,
    nombre: string
  }): void {
    this.especialidadSeleccionadaId = especialidad.id;
    this.especialidadSeleccionada.emit(especialidad);
  }

}
