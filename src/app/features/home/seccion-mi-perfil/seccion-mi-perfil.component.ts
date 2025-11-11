import { Component, OnInit } from '@angular/core';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { SupabaseService } from '@core/services/supabase.service';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { HistoriasClinicasService } from '@core/services/historiasClinicas.service';
import { HistoriasClinicasDatosDinamicosService } from '@core/services/historiasClinicasDatosDinamicos.service';
import { HistoriaClinicaDTO } from '@features/turnos/modelos/historiaClinicaDTO';
import { HistoriasClinicasDatosDinamicosDTO } from '@features/turnos/modelos/historiasClinicasDatosDinamicosDTO';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import jsPDF from 'jspdf';

interface HistoriaClinicaCompleta extends HistoriaClinicaDTO {
  datosDinamicos: HistoriasClinicasDatosDinamicosDTO[];
  fechaTurno?: string;
  nombreEspecialista?: string;
  nombreEspecialidad?: string;
}

@Component({
  selector: 'app-seccion-mi-perfil',
  imports: [CommonModule, FormsModule, TitleCasePipe],
  templateUrl: './seccion-mi-perfil.component.html',
  styleUrl: './seccion-mi-perfil.component.css'
})
export class SeccionMiPerfilComponent implements OnInit {
  usuario: UsuarioDTO | null = null;
  imagenUnoUrl: string | null = null;
  imagenDosUrl: string | null = null;
  tipoUsuario: string = '';
  historiasClinicas: HistoriaClinicaCompleta[] = [];
  historiasClinicasCompletas: HistoriaClinicaCompleta[] = [];
  especialidadesUnicas: string[] = [];
  especialidadSeleccionada: string = 'todas';

  constructor(
    private usuarioActualService: UsuarioActualService,
    private supabaseService: SupabaseService,
    private historiasClinicasService: HistoriasClinicasService,
    private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService,
    private turnosService: TurnosService,
    private especialistasService: EspecialistasService,
    private especialistasEspecialidadesService: EspecialistasEspecialidadesService,
    private especialidadesService: EspecialidadesService,
    private usuarioService: UsuarioService
  ) {}

  ngOnInit(): void {
    this.cargarDatosUsuario();
  }

  async cargarDatosUsuario(): Promise<void> {
    const usuarioActual = this.usuarioActualService.getUsuarioActual();
    
    if (!usuarioActual) {
      return;
    }

    this.usuario = usuarioActual.usuario;

    // Determinar tipo de usuario y cargar imágenes
    if (usuarioActual.paciente) {
      this.tipoUsuario = 'paciente';
      this.imagenUnoUrl = usuarioActual.paciente.imagen_uno_url 
        ? this.supabaseService.obtenerUrlPublicaImagen(usuarioActual.paciente.imagen_uno_url)
        : null;
      this.imagenDosUrl = usuarioActual.paciente.imagen_dos_url
        ? this.supabaseService.obtenerUrlPublicaImagen(usuarioActual.paciente.imagen_dos_url)
        : null;
      
      // Cargar historias clínicas del paciente
      await this.cargarHistoriasClinicas(usuarioActual.paciente.id);
    } else if (usuarioActual.especialista) {
      this.tipoUsuario = 'especialista';
      this.imagenUnoUrl = usuarioActual.especialista.imagen_url
        ? this.supabaseService.obtenerUrlPublicaImagen(usuarioActual.especialista.imagen_url)
        : null;
    } else if (usuarioActual.administrador) {
      this.tipoUsuario = 'administrador';
      this.imagenUnoUrl = usuarioActual.administrador.imagen_url
        ? this.supabaseService.obtenerUrlPublicaImagen(usuarioActual.administrador.imagen_url)
        : null;
    }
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

      // Guardar todas las historias clínicas
      this.historiasClinicasCompletas = [...this.historiasClinicas];

      // Obtener especialidades únicas
      const especialidadesSet = new Set<string>();
      this.historiasClinicas.forEach(historia => {
        if (historia.nombreEspecialidad) {
          especialidadesSet.add(historia.nombreEspecialidad);
        }
      });
      this.especialidadesUnicas = Array.from(especialidadesSet).sort();

      // Aplicar filtro inicial
      this.filtrarPorEspecialidad();
    } catch (error) {
      console.error('Error al cargar historias clínicas:', error);
      this.historiasClinicas = [];
      this.historiasClinicasCompletas = [];
    }
  }

  filtrarPorEspecialidad(): void {
    if (this.especialidadSeleccionada === 'todas') {
      this.historiasClinicas = [...this.historiasClinicasCompletas];
    } else {
      this.historiasClinicas = this.historiasClinicasCompletas.filter(
        historia => historia.nombreEspecialidad === this.especialidadSeleccionada
      );
    }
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

  async descargarPDF(): Promise<void> {
    if (!this.usuario || this.historiasClinicas.length === 0) {
      console.warn('No hay historias clínicas para descargar');
      return;
    }

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let yPosition = 20;
      const margin = 20;
      const lineHeight = 7;
      const maxWidth = pageWidth - (margin * 2);

      // Cargar y agregar logo
      try {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.src = '/assets/logo.jpg';
        
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => {
            console.warn('Timeout cargando logo');
            resolve();
          }, 3000);

          logoImg.onload = () => {
            clearTimeout(timeout);
            try {
              const logoWidth = 40;
              const logoHeight = (logoImg.height * logoWidth) / logoImg.width;
              const canvas = document.createElement('canvas');
              canvas.width = logoImg.width;
              canvas.height = logoImg.height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(logoImg, 0, 0);
                const imgData = canvas.toDataURL('image/jpeg');
                pdf.addImage(imgData, 'JPEG', margin, yPosition, logoWidth, logoHeight);
                yPosition += logoHeight + 10;
              }
            } catch (error) {
              console.error('Error agregando logo:', error);
            }
            resolve();
          };
          logoImg.onerror = () => {
            clearTimeout(timeout);
            console.warn('No se pudo cargar el logo');
            resolve();
          };
        });
      } catch (error) {
        console.warn('Error al cargar logo:', error);
      }

      // Título del informe
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      const titulo = this.especialidadSeleccionada === 'todas' 
        ? 'Historia Clínica Completa' 
        : `Historia Clínica - ${this.especialidadSeleccionada}`;
      pdf.text(titulo, margin, yPosition);
      yPosition += 10;

      // Fecha de emisión
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      const fechaEmision = new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      pdf.text(`Fecha de emisión: ${fechaEmision}`, margin, yPosition);
      yPosition += 8;

      // Información del paciente
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Datos del Paciente', margin, yPosition);
      yPosition += 6;

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Nombre: ${this.usuario.nombre} ${this.usuario.apellido}`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`DNI: ${this.usuario.dni}`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`Edad: ${this.usuario.edad} años`, margin, yPosition);
      yPosition += 10;

      // Historias clínicas
      for (let i = 0; i < this.historiasClinicas.length; i++) {
        const historia = this.historiasClinicas[i];

        // Verificar si necesitamos una nueva página
        if (yPosition > pageHeight - 40) {
          pdf.addPage();
          yPosition = 20;
        }

        // Título de la historia clínica
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        const tituloHistoria = `Historia Clínica ${i + 1} - ${this.formatearFecha(historia.fecha)}`;
        pdf.text(tituloHistoria, margin, yPosition);
        yPosition += 8;

        // Información del turno
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        if (historia.fechaTurno) {
          pdf.text(`Fecha del turno: ${this.formatearFecha(historia.fechaTurno)}`, margin, yPosition);
          yPosition += lineHeight;
        }
        if (historia.nombreEspecialista) {
          pdf.text(`Atendido por: ${historia.nombreEspecialista}`, margin, yPosition);
          yPosition += lineHeight;
        }
        if (historia.nombreEspecialidad) {
          pdf.text(`Especialidad: ${historia.nombreEspecialidad}`, margin, yPosition);
          yPosition += lineHeight;
        }
        yPosition += 3;

        // Datos fijos
        pdf.setFont('helvetica', 'bold');
        pdf.text('Datos Fijos:', margin, yPosition);
        yPosition += lineHeight;
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Altura: ${historia.altura} cm`, margin + 5, yPosition);
        yPosition += lineHeight;
        pdf.text(`Peso: ${historia.peso} kg`, margin + 5, yPosition);
        yPosition += lineHeight;
        pdf.text(`Temperatura: ${historia.temperatura} °C`, margin + 5, yPosition);
        yPosition += lineHeight;
        pdf.text(`Presión: ${historia.presion}`, margin + 5, yPosition);
        yPosition += 5;

        // Datos dinámicos
        if (historia.datosDinamicos && historia.datosDinamicos.length > 0) {
          pdf.setFont('helvetica', 'bold');
          pdf.text('Datos Dinámicos:', margin, yPosition);
          yPosition += lineHeight;
          pdf.setFont('helvetica', 'normal');
          
          historia.datosDinamicos.forEach(dato => {
            if (yPosition > pageHeight - 20) {
              pdf.addPage();
              yPosition = 20;
            }
            pdf.text(`${dato.clave}: ${dato.valor}`, margin + 5, yPosition);
            yPosition += lineHeight;
          });
        }

        yPosition += 10;

        // Línea separadora
        if (i < this.historiasClinicas.length - 1) {
          pdf.setDrawColor(200, 200, 200);
          pdf.line(margin, yPosition, pageWidth - margin, yPosition);
          yPosition += 5;
        }
      }

      // Generar nombre del archivo
      const fecha = new Date().toISOString().split('T')[0];
      const nombreEspecialidad = this.especialidadSeleccionada === 'todas' 
        ? 'completa' 
        : this.especialidadSeleccionada.toLowerCase().replace(/\s+/g, '_');
      const nombreArchivo = `historia_clinica_${this.usuario.nombre}_${this.usuario.apellido}_${nombreEspecialidad}_${fecha}.pdf`;
      
      pdf.save(nombreArchivo);
    } catch (error) {
      console.error('Error al generar PDF:', error);
    }
  }
}
