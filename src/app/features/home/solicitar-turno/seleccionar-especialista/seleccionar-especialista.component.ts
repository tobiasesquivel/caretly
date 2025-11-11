import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Observable, of } from 'rxjs';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-seleccionar-especialista',
  imports: [AsyncPipe],
  templateUrl: './seleccionar-especialista.component.html',
  styleUrl: './seleccionar-especialista.component.css'
})
export class SeleccionarEspecialistaComponent implements OnInit {
  profesionales$: Observable<{
    id: number,
    dni: number,
    nombre: string,
    apellido: string,
    edad: number,
    imagenUrl: string,
    idUsuario: string,
  }[]> = of([]);

  profesionalSeleccionadoId: number | null = null;

  private profesionalesOriginales: Map<number, {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  }> = new Map();

  @Output() profesionalSeleccionado = new EventEmitter<{
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  }>();

  constructor(
    private especialistaService: EspecialistasService
  ) { }

  public async ngOnInit(): Promise<void> {
    const profesionales = await this.especialistaService.obtenerEspecialistasSeleccionarEspecialista();

    // Guardar profesionales originales en un mapa para poder emitirlos después
    profesionales.forEach(profesional => {
      this.profesionalesOriginales.set(profesional.id, profesional);
    });

    this.profesionales$ = of(this.cambiarImagenesAImagenUrl(profesionales));
  }

  public OnProfesionalSeleccionado(profesional: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagenUrl: string;
    idUsuario: string;
  }): void {
    this.profesionalSeleccionadoId = profesional.id;
    
    // Buscar el profesional original con imagen: File
    const profesionalOriginal = this.profesionalesOriginales.get(profesional.id);
    
    if (profesionalOriginal) {
      this.profesionalSeleccionado.emit(profesionalOriginal);
    }
  }

  private cambiarImagenesAImagenUrl(profesionales: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  }[]): {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    idUsuario: string;
    imagenUrl: string;
  }[] {
    return profesionales.map((profesional) => ({
      id: profesional.id,
      dni: profesional.dni,
      nombre: profesional.nombre,
      apellido: profesional.apellido,
      edad: profesional.edad,
      idUsuario: profesional.id_usuario,
      imagenUrl: profesional.imagen ? URL.createObjectURL(profesional.imagen) : ''
    }));
  }

}
