import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, of } from 'rxjs';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import * as XLSX from 'xlsx';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { HistoriasClinicasService } from '@core/services/historiasClinicas.service';
import { HistoriasClinicasDatosDinamicosService } from '@core/services/historiasClinicasDatosDinamicos.service';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { HistoriaClinicaDTO } from '@features/turnos/modelos/historiaClinicaDTO';
import { HistoriasClinicasDatosDinamicosDTO } from '@features/turnos/modelos/historiasClinicasDatosDinamicosDTO';
import { RouterModule } from '@angular/router';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';

interface HistoriaClinicaCompleta extends HistoriaClinicaDTO {
  datosDinamicos: HistoriasClinicasDatosDinamicosDTO[];
  fechaTurno?: string;
  nombreEspecialista?: string;
  nombreEspecialidad?: string;
}

type UsuarioUnificado = {
  id: string;
  nombre: string;
  apellido: string;
  dni: number;
  edad: number;
  tipoUsuario: 'paciente' | 'especialista';
  habilitado?: boolean;
  esEspecialista: boolean;
  especialistaId?: number;
  pacienteId?: number;
};

@Component({
  selector: 'app-lista-usuarios',
  standalone: true,
  imports: [CommonModule, SpinnerCargaComponent],
  templateUrl: './lista-usuarios.component.html',
  styleUrl: './lista-usuarios.component.css',
})
export class ListaUsuariosComponent implements OnInit {
  public usuarios$: Observable<UsuarioUnificado[]> = of([]);
  public esAdministrador: boolean = false;
  public mostrarModalHistoriasClinicas: boolean = false;
  public pacienteSeleccionado: UsuarioUnificado | null = null;
  public historiasClinicas: HistoriaClinicaCompleta[] = [];
  public mostrarMensajeNoPaciente: boolean = false;
  public usuarioSeleccionadoNoPaciente: UsuarioUnificado | null = null;
  public cargando: boolean = true;

  constructor(
    private usuarioService: UsuarioService,
    private especialistasService: EspecialistasService,
    private usuarioActualService: UsuarioActualService,
    private pacientesService: PacientesService,
    private historiasClinicasService: HistoriasClinicasService,
    private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService,
    private turnosService: TurnosService,
    private especialistasEspecialidadesService: EspecialistasEspecialidadesService,
    private especialidadesService: EspecialidadesService
  ) {}

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarUsuarios();
    } finally {
      this.cargando = false;
    }
  }

  private async cargarUsuarios(): Promise<void> {
    // Verificar si es administrador usando ambos métodos para mayor seguridad
    const rol = this.usuarioService.getRol();
    const esAdminPorRol = rol === 'administrador';
    const esAdminPorServicio = this.usuarioActualService.esAdministrador();
    this.esAdministrador = esAdminPorRol || esAdminPorServicio;
    
    // Inicializar con array vacío mientras se cargan los datos
    this.usuarios$ = of([]);
    
    // Cargar datos en paralelo
    const [usuarios, especialistas] = await Promise.all([
      this.usuarioService.obtenerParaListaUsuarios(),
      this.especialistasService.obtenerTodos()
    ]);

    // Mapear pacientes
    const pacientesUnificados: UsuarioUnificado[] = await Promise.all(
      usuarios
        .filter((u) => u.tipoUsuario === 'paciente')
        .map(async (paciente) => {
          const pacienteDTO = await this.pacientesService.obtenerPorIdusuario(paciente.id);
          return {
            id: paciente.id,
            nombre: paciente.nombre,
            apellido: paciente.apellido,
            dni: paciente.dni,
            edad: paciente.edad,
            tipoUsuario: 'paciente' as const,
            esEspecialista: false,
            pacienteId: pacienteDTO?.id,
          };
        })
    );

    // Mapear especialistas
    const especialistasUnificados: UsuarioUnificado[] = especialistas.map(
      (esp) => {
        const usuario = usuarios.find((u) => u.id === esp.id_usuario);
        return {
          id: esp.id_usuario,
          nombre: usuario?.nombre || '',
          apellido: usuario?.apellido || '',
          dni: usuario?.dni || 0,
          edad: usuario?.edad || 0,
          tipoUsuario: 'especialista' as const,
          habilitado: esp.habilitado,
          esEspecialista: true,
          especialistaId: esp.id,
        };
      }
    );

    // Combinar ambos arrays y actualizar el Observable
    const todosLosUsuarios = [...pacientesUnificados, ...especialistasUnificados];
    this.usuarios$ = of(todosLosUsuarios);
  }

  public async toggleHabilitacion(
    usuario: UsuarioUnificado
  ): Promise<void> {
    if (!usuario.esEspecialista || !usuario.especialistaId) {
      return;
    }

    try {
      const nuevoEstado = !usuario.habilitado;
      const actualizado =
        await this.especialistasService.actualizarHabilitacion(
          usuario.especialistaId,
          nuevoEstado
        );

      if (actualizado) {
        const actuales = await this.usuarios$.toPromise();
        const nuevos = actuales!.map((u) =>
          u.id === usuario.id && u.esEspecialista
            ? { ...u, habilitado: nuevoEstado }
            : u
        );
        this.usuarios$ = of(nuevos);
      }
    } catch (error) {
      console.error('Error al cambiar habilitación:', error);
    }
  }

  public async descargarExcel(): Promise<void> {
    try {
      const usuarios = await this.usuarios$.toPromise();
      if (!usuarios || usuarios.length === 0) {
        console.warn('No hay usuarios para exportar');
        return;
      }

      // Preparar los datos para el Excel
      const datosExcel = usuarios.map((usuario) => ({
        'Nombre': usuario.nombre,
        'Apellido': usuario.apellido,
        'DNI': usuario.dni,
        'Edad': usuario.edad,
        'Tipo de Usuario': usuario.tipoUsuario === 'paciente' ? 'Paciente' : 'Especialista',
        'Habilitado': usuario.esEspecialista 
          ? (usuario.habilitado ? 'Sí' : 'No') 
          : 'N/A',
      }));

      // Crear el libro de trabajo
      const worksheet = XLSX.utils.json_to_sheet(datosExcel);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Usuarios');

      // Generar el archivo Excel
      const fecha = new Date().toISOString().split('T')[0];
      const nombreArchivo = `usuarios_${fecha}.xlsx`;
      XLSX.writeFile(workbook, nombreArchivo);
    } catch (error) {
      console.error('Error al descargar Excel:', error);
    }
  }

  async verHistoriasClinicas(usuario: UsuarioUnificado): Promise<void> {
    if (!usuario.pacienteId) {
      console.error('No se pudo obtener el ID del paciente');
      return;
    }

    this.pacienteSeleccionado = usuario;
    await this.cargarHistoriasClinicas(usuario.pacienteId);
    this.mostrarModalHistoriasClinicas = true;
  }

  private async cargarHistoriasClinicas(idPaciente: number): Promise<void> {
    try {
      // Obtener historias clínicas del paciente
      const historiasClinicas = await this.historiasClinicasService.obtenerSegunIdPaciente(idPaciente);
      
      // Cargar datos dinámicos y información del turno/especialista para cada historia clínica
      this.historiasClinicas = await Promise.all(
        historiasClinicas.map(async (historia) => {
          // Cargar datos dinámicos
          const datosDinamicos = await this.historiasClinicasDatosDinamicosService.obtenerSegunIdHistoriaClinica(
            historia.id
          );

          // Cargar información del turno
          let fechaTurno: string | undefined;
          let nombreEspecialista: string | undefined;
          let nombreEspecialidad: string | undefined;

          try {
            const turno = await this.turnosService.obtenerPorId(historia.id_turno);
            if (turno) {
              fechaTurno = turno.fecha;

              // Obtener especialista
              const especialista = await this.especialistasService.obtenerPorId(historia.id_especialista);
              if (especialista) {
                const usuarioEspecialista = await this.usuarioService.getById(especialista.id_usuario);
                nombreEspecialista = `${usuarioEspecialista.nombre} ${usuarioEspecialista.apellido}`;
              }

              // Obtener especialidad desde el turno
              const especialistaEspecialidad = await this.especialistasEspecialidadesService.obtenerPorId(
                turno.id_especialista_especialidad
              );
              if (especialistaEspecialidad) {
                const especialidad = await this.especialidadesService.obtenerPorId(
                  especialistaEspecialidad.id_especialidad
                );
                nombreEspecialidad = especialidad.nombre;
              }
            }
          } catch (error) {
            console.error('Error al cargar información del turno:', error);
          }

          return {
            ...historia,
            datosDinamicos,
            fechaTurno,
            nombreEspecialista,
            nombreEspecialidad
          };
        })
      );

      // Ordenar por fecha descendente (más recientes primero)
      this.historiasClinicas.sort((a, b) => {
        const fechaA = new Date(a.fecha).getTime();
        const fechaB = new Date(b.fecha).getTime();
        return fechaB - fechaA;
      });
    } catch (error) {
      console.error('Error al cargar historias clínicas:', error);
      this.historiasClinicas = [];
    }
  }

  cerrarModalHistoriasClinicas(): void {
    this.mostrarModalHistoriasClinicas = false;
    this.pacienteSeleccionado = null;
    this.historiasClinicas = [];
  }

  formatearFecha(fecha: string): string {
    const fechaObj = new Date(fecha);
    const opciones: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    return fechaObj.toLocaleDateString('es-ES', opciones);
  }

  formatearFechaHora(fecha: string, hora: string): string {
    const fechaObj = new Date(fecha + 'T' + hora);
    const opciones: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return fechaObj.toLocaleString('es-ES', opciones);
  }

  async descargarExcelPaciente(usuario: UsuarioUnificado): Promise<void> {
    // Verificar si es paciente
    if (!usuario.pacienteId || usuario.tipoUsuario !== 'paciente') {
      this.usuarioSeleccionadoNoPaciente = usuario;
      this.mostrarMensajeNoPaciente = true;
      return;
    }

    try {
      // Obtener todos los turnos del paciente
      const turnos = await this.turnosService.obtenerTurnosPorIdPaciente(usuario.pacienteId);
      
      // Ordenar turnos por fecha descendente (más recientes primero)
      const turnosOrdenados = turnos.sort((a, b) => {
        const fechaA = new Date(a.fecha + 'T' + a.hora_inicio);
        const fechaB = new Date(b.fecha + 'T' + b.hora_inicio);
        return fechaB.getTime() - fechaA.getTime();
      });

      // Cargar información completa de cada turno
      const turnosCompletos = await Promise.all(
        turnosOrdenados.map(async (turno) => {
          let nombreEspecialista = 'No disponible';
          let nombreEspecialidad = 'No disponible';
          
          try {
            // Obtener especialista-especialidad
            const especialistaEspecialidad = await this.especialistasEspecialidadesService.obtenerPorId(
              turno.id_especialista_especialidad
            );
            
            // Obtener especialidad
            if (especialistaEspecialidad) {
              const especialidad = await this.especialidadesService.obtenerPorId(
                especialistaEspecialidad.id_especialidad
              );
              nombreEspecialidad = especialidad.nombre;
              
              // Obtener especialista
              const especialista = await this.especialistasService.obtenerPorId(
                especialistaEspecialidad.id_especialista
              );
              if (especialista) {
                const usuarioEspecialista = await this.usuarioService.getById(especialista.id_usuario);
                nombreEspecialista = `${usuarioEspecialista.nombre} ${usuarioEspecialista.apellido}`;
              }
            }
          } catch (error) {
            console.error('Error al cargar información del turno:', error);
          }

          return {
            'Fecha': this.formatearFecha(turno.fecha),
            'Hora': turno.hora_inicio,
            'Fecha y Hora': this.formatearFechaHora(turno.fecha, turno.hora_inicio),
            'Especialidad': nombreEspecialidad,
            'Especialista': nombreEspecialista,
            'Estado': turno.estado,
            'Duración (minutos)': turno.duracion_minutos,
            'Reseña': turno.resenia || 'Sin reseña'
          };
        })
      );

      // Preparar datos del paciente
      const datosPaciente = [{
        'Nombre': usuario.nombre,
        'Apellido': usuario.apellido,
        'DNI': usuario.dni,
        'Edad': usuario.edad,
        'Tipo de Usuario': 'Paciente'
      }];

      // Crear el libro de trabajo con dos hojas
      const workbook = XLSX.utils.book_new();
      
      // Hoja 1: Datos del paciente
      const worksheetPaciente = XLSX.utils.json_to_sheet(datosPaciente);
      XLSX.utils.book_append_sheet(workbook, worksheetPaciente, 'Datos del Paciente');
      
      // Hoja 2: Turnos
      const worksheetTurnos = XLSX.utils.json_to_sheet(turnosCompletos);
      XLSX.utils.book_append_sheet(workbook, worksheetTurnos, 'Turnos');

      // Generar el archivo Excel
      const fecha = new Date().toISOString().split('T')[0];
      const nombreArchivo = `paciente_${usuario.nombre}_${usuario.apellido}_${fecha}.xlsx`;
      XLSX.writeFile(workbook, nombreArchivo);
    } catch (error) {
      console.error('Error al descargar Excel del paciente:', error);
    }
  }

  cerrarMensajeNoPaciente(): void {
    this.mostrarMensajeNoPaciente = false;
    this.usuarioSeleccionadoNoPaciente = null;
  }
}
