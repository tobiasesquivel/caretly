import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HistoriasClinicasService } from '@core/services/historiasClinicas.service';
import { HistoriasClinicasDatosDinamicosService } from '@core/services/historiasClinicasDatosDinamicos.service';

interface DatoDinamico {
  clave: string;
  valor: string;
}

@Component({
  selector: 'app-cargar-historia-clinica-modal',
  imports: [FormsModule],
  templateUrl: './cargar-historia-clinica-modal.component.html',
  styleUrl: './cargar-historia-clinica-modal.component.css'
})
export class CargarHistoriaClinicaModalComponent {
  @Input() idTurno!: number;
  @Input() idPaciente!: number;
  @Input() idEspecialista!: number;
  @Input() viisible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() historiaClinicaCargada = new EventEmitter<void>();

  // Datos fijos
  altura: number | null = null;
  peso: number | null = null;
  temperatura: number | null = null;
  presion: string = '';

  // Datos dinámicos (máximo 3)
  datosDinamicos: DatoDinamico[] = [];

  constructor(
    private historiasClinicasService: HistoriasClinicasService,
    private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService
  ) {}

  agregarDatoDinamico(): void {
    if (this.datosDinamicos.length < 3) {
      this.datosDinamicos.push({ clave: '', valor: '' });
    }
  }

  eliminarDatoDinamico(index: number): void {
    this.datosDinamicos.splice(index, 1);
  }

  puedeAgregarDatoDinamico(): boolean {
    return this.datosDinamicos.length < 3;
  }

  puedeGuardar(): boolean {
    // Validar que al menos los datos fijos estén completos
    const datosFijosCompletos = 
      this.altura !== null && 
      this.peso !== null && 
      this.temperatura !== null && 
      this.presion.trim() !== '';

    // Validar que los datos dinámicos estén completos si existen
    // Si no hay datos dinámicos, está bien. Si hay, deben estar completos
    const datosDinamicosValidos = 
      this.datosDinamicos.length === 0 || 
      this.datosDinamicos.every(
        dato => dato.clave.trim() !== '' && dato.valor.trim() !== ''
      );

    return datosFijosCompletos && datosDinamicosValidos;
  }

  async guardarHistoriaClinica(): Promise<void> {
    if (!this.puedeGuardar()) {
      return;
    }

    try {
      // Crear la fecha actual
      const fecha = new Date().toISOString().split('T')[0];

      // Crear la historia clínica
      const historiaClinica = await this.historiasClinicasService.crearHistoriaClinica({
        fecha: fecha,
        id_turno: this.idTurno,
        id_paciente: this.idPaciente,
        id_especialista: this.idEspecialista,
        altura: this.altura!,
        peso: this.peso!,
        temperatura: this.temperatura!,
        presion: this.presion,
      });

      // Crear los datos dinámicos
      for (const dato of this.datosDinamicos) {
        if (dato.clave.trim() !== '' && dato.valor.trim() !== '') {
          await this.historiasClinicasDatosDinamicosService.crearDatoDinamico({
            id_historia_clinica: historiaClinica.id,
            clave: dato.clave.trim(),
            valor: dato.valor.trim(),
          });
        }
      }

      // Limpiar el formulario
      this.limpiarFormulario();
      this.cerrarModal.emit();
      this.historiaClinicaCargada.emit();
    } catch (error) {
      console.error('Error al guardar historia clínica:', error);
    }
  }

  limpiarFormulario(): void {
    this.altura = null;
    this.peso = null;
    this.temperatura = null;
    this.presion = '';
    this.datosDinamicos = [];
  }

  onClose(): void {
    this.limpiarFormulario();
    this.cerrarModal.emit();
  }
}
