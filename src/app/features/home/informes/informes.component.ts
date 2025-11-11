import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration, ChartData, ChartType, registerables } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { LogsIngresosService } from './services/logs-ingresos.service';
import { TurnosInformesService } from './services/turnos-informes.service';
import { LogIngresoDTO } from './modelos/logIngresoDTO';
import { TurnosPorEspecialidadDTO } from './modelos/turnosPorEspecialidadDTO';
import { TurnosPorDiaDTO } from './modelos/turnosPorDiaDTO';
import { TurnosSolicitadosPorMedicoDTO } from './modelos/turnosSolicitadosPorMedicoDTO';
import { TurnosFinalizadosPorMedicoDTO } from './modelos/turnosFinalizadosPorMedicoDTO';
import { TipoInforme, OpcionInforme } from './modelos/tipoInforme';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Chart from 'chart.js/auto';

// Registrar componentes de Chart.js
Chart.register(...registerables);

@Component({
  selector: 'app-informes',
  imports: [CommonModule, FormsModule, BaseChartDirective],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.css'
})
export class InformesComponent implements OnInit {
  @ViewChild('chartContainer') chartContainer!: ElementRef;
  @ViewChild(BaseChartDirective) chart!: BaseChartDirective;

  // Tipos de informes disponibles
  opcionesInformes: OpcionInforme[] = [
    {
      valor: TipoInforme.LOG_INGRESOS,
      etiqueta: 'Log de Ingresos',
      descripcion: 'Registro de ingresos al sistema por usuario, día y horario'
    },
    {
      valor: TipoInforme.TURNOS_POR_ESPECIALIDAD,
      etiqueta: 'Turnos por Especialidad',
      descripcion: 'Cantidad de turnos agrupados por especialidad'
    },
    {
      valor: TipoInforme.TURNOS_POR_DIA,
      etiqueta: 'Turnos por Día',
      descripcion: 'Cantidad de turnos agrupados por día'
    },
    {
      valor: TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO,
      etiqueta: 'Turnos Solicitados por Médico',
      descripcion: 'Cantidad de turnos solicitados por médico en un lapso de tiempo'
    },
    {
      valor: TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO,
      etiqueta: 'Turnos Finalizados por Médico',
      descripcion: 'Cantidad de turnos finalizados por médico en un lapso de tiempo'
    }
  ];

  tipoInformeSeleccionado: TipoInforme = TipoInforme.LOG_INGRESOS;
  
  // Exponer el enum para usar en el template
  tipoInformeEnum = TipoInforme;
  
  // Datos para log de ingresos
  logs: LogIngresoDTO[] = [];
  
  // Datos para turnos por especialidad
  turnosPorEspecialidad: TurnosPorEspecialidadDTO[] = [];
  
  // Datos para turnos por día
  turnosPorDia: TurnosPorDiaDTO[] = [];
  
  // Datos para turnos solicitados por médico
  turnosSolicitadosPorMedico: TurnosSolicitadosPorMedicoDTO[] = [];
  
  // Datos para turnos finalizados por médico
  turnosFinalizadosPorMedico: TurnosFinalizadosPorMedicoDTO[] = [];
  
  // Fechas para informes que requieren rango de tiempo
  fechaInicio: string = '';
  fechaFin: string = '';
  
  loading = true;
  error: string | null = null;

  // Configuración del gráfico de barras
  public get barChartOptions(): ChartConfiguration['options'] {
    return {
      responsive: true,
      plugins: {
        legend: {
          display: true,
        },
        title: {
          display: true,
          text: this.getTituloGrafico()
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        }
      }
    };
  }

  getTituloGrafico(): string {
    switch (this.tipoInformeSeleccionado) {
      case TipoInforme.LOG_INGRESOS:
        return 'Ingresos al Sistema por Día';
      case TipoInforme.TURNOS_POR_ESPECIALIDAD:
        return 'Cantidad de Turnos por Especialidad';
      case TipoInforme.TURNOS_POR_DIA:
        return 'Cantidad de Turnos por Día';
      case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
        return 'Cantidad de Turnos Solicitados por Médico';
      case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
        return 'Cantidad de Turnos Finalizados por Médico';
      default:
        return 'Informe';
    }
  }

  getDescripcionInforme(): string {
    const opcion = this.opcionesInformes.find(o => o.valor === this.tipoInformeSeleccionado);
    return opcion?.descripcion || '';
  }

  esLogIngresos(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.LOG_INGRESOS;
  }

  esTurnosPorEspecialidad(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.TURNOS_POR_ESPECIALIDAD;
  }

  esTurnosPorDia(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.TURNOS_POR_DIA;
  }

  esTurnosSolicitadosPorMedico(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO;
  }

  esTurnosFinalizadosPorMedico(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO;
  }

  requiereRangoFechas(): boolean {
    return this.tipoInformeSeleccionado === TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO ||
           this.tipoInformeSeleccionado === TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO;
  }
  public barChartType: ChartType = 'bar';
  public barChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Ingresos',
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }
    ]
  };


  constructor(
    private logsIngresosService: LogsIngresosService,
    private turnosInformesService: TurnosInformesService
  ) {}

  async ngOnInit() {
    // Inicializar fechas por defecto (último mes)
    const hoy = new Date();
    const haceUnMes = new Date();
    haceUnMes.setMonth(haceUnMes.getMonth() - 1);
    
    this.fechaFin = hoy.toISOString().split('T')[0];
    this.fechaInicio = haceUnMes.toISOString().split('T')[0];
    
    await this.cargarInforme();
  }

  async onTipoInformeCambio() {
    await this.cargarInforme();
  }

  async cargarInforme() {
    this.loading = true;
    this.error = null;
    
    try {
      switch (this.tipoInformeSeleccionado) {
        case TipoInforme.LOG_INGRESOS:
          await this.cargarLogIngresos();
          break;
        case TipoInforme.TURNOS_POR_ESPECIALIDAD:
          await this.cargarTurnosPorEspecialidad();
          break;
        case TipoInforme.TURNOS_POR_DIA:
          await this.cargarTurnosPorDia();
          break;
        case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
          await this.cargarTurnosSolicitadosPorMedico();
          break;
        case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
          await this.cargarTurnosFinalizadosPorMedico();
          break;
        default:
          this.error = 'Tipo de informe no implementado aún';
      }
    } catch (err: any) {
      this.error = 'Error al cargar el informe: ' + (err.message || 'Error desconocido');
      console.error('Error cargando informe:', err);
    } finally {
      this.loading = false;
    }
  }

  async cargarLogIngresos() {
    this.logs = await this.logsIngresosService.obtenerLogsIngresos();
    this.prepararDatosParaGraficosLogIngresos();
  }

  async cargarTurnosPorEspecialidad() {
    this.turnosPorEspecialidad = await this.turnosInformesService.obtenerTurnosPorEspecialidad();
    this.prepararDatosParaGraficosTurnosPorEspecialidad();
  }

  async cargarTurnosPorDia() {
    this.turnosPorDia = await this.turnosInformesService.obtenerTurnosPorDia();
    this.prepararDatosParaGraficosTurnosPorDia();
  }

  async cargarTurnosSolicitadosPorMedico() {
    if (!this.fechaInicio || !this.fechaFin) {
      this.error = 'Por favor, seleccione un rango de fechas';
      this.loading = false;
      return;
    }

    if (new Date(this.fechaInicio) > new Date(this.fechaFin)) {
      this.error = 'La fecha de inicio debe ser anterior a la fecha de fin';
      this.loading = false;
      return;
    }

    this.turnosSolicitadosPorMedico = await this.turnosInformesService.obtenerTurnosSolicitadosPorMedico(
      this.fechaInicio,
      this.fechaFin
    );
    this.prepararDatosParaGraficosTurnosSolicitadosPorMedico();
  }

  async cargarTurnosFinalizadosPorMedico() {
    if (!this.fechaInicio || !this.fechaFin) {
      this.error = 'Por favor, seleccione un rango de fechas';
      this.loading = false;
      return;
    }

    if (new Date(this.fechaInicio) > new Date(this.fechaFin)) {
      this.error = 'La fecha de inicio debe ser anterior a la fecha de fin';
      this.loading = false;
      return;
    }

    this.turnosFinalizadosPorMedico = await this.turnosInformesService.obtenerTurnosFinalizadosPorMedico(
      this.fechaInicio,
      this.fechaFin
    );
    this.prepararDatosParaGraficosTurnosFinalizadosPorMedico();
  }

  prepararDatosParaGraficosLogIngresos() {
    // Agrupar por día
    const ingresosPorDia = new Map<string, number>();

    this.logs.forEach(log => {
      const fecha = new Date(log.created_at);
      const dia = fecha.toLocaleDateString('es-AR', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });

      // Contar por día
      ingresosPorDia.set(dia, (ingresosPorDia.get(dia) || 0) + 1);
    });

    // Ordenar por fecha
    const diasOrdenados = Array.from(ingresosPorDia.entries())
      .sort((a, b) => {
        const fechaA = new Date(a[0]);
        const fechaB = new Date(b[0]);
        return fechaA.getTime() - fechaB.getTime();
      });

    // Actualizar gráfico de barras (por día)
    this.barChartData = {
      labels: diasOrdenados.map(([dia]) => dia),
      datasets: [
        {
          data: diasOrdenados.map(([, count]) => count),
          label: 'Ingresos',
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }
      ]
    };

    // Actualizar el gráfico si está disponible
    if (this.chart) {
      this.chart.update();
    }
  }

  prepararDatosParaGraficosTurnosPorEspecialidad() {
    // Actualizar gráfico de barras con turnos por especialidad
    this.barChartData = {
      labels: this.turnosPorEspecialidad.map(item => item.especialidad_nombre),
      datasets: [
        {
          data: this.turnosPorEspecialidad.map(item => item.cantidad),
          label: 'Cantidad de Turnos',
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1
        }
      ]
    };

    // Actualizar el gráfico si está disponible
    if (this.chart) {
      this.chart.update();
    }
  }

  prepararDatosParaGraficosTurnosPorDia() {
    // Actualizar gráfico de barras con turnos por día
    this.barChartData = {
      labels: this.turnosPorDia.map(item => {
        // Formatear la fecha para el gráfico (sin el día de la semana para que sea más corto)
        const fechaDate = new Date(item.fecha);
        return fechaDate.toLocaleDateString('es-AR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        });
      }),
      datasets: [
        {
          data: this.turnosPorDia.map(item => item.cantidad),
          label: 'Cantidad de Turnos',
          backgroundColor: 'rgba(153, 102, 255, 0.6)',
          borderColor: 'rgba(153, 102, 255, 1)',
          borderWidth: 1
        }
      ]
    };

    // Actualizar el gráfico si está disponible
    if (this.chart) {
      this.chart.update();
    }
  }

  prepararDatosParaGraficosTurnosSolicitadosPorMedico() {
    // Actualizar gráfico de barras con turnos solicitados por médico
    this.barChartData = {
      labels: this.turnosSolicitadosPorMedico.map(item => 
        `${item.medico_nombre} ${item.medico_apellido}`
      ),
      datasets: [
        {
          data: this.turnosSolicitadosPorMedico.map(item => item.cantidad),
          label: 'Cantidad de Turnos Solicitados',
          backgroundColor: 'rgba(255, 159, 64, 0.6)',
          borderColor: 'rgba(255, 159, 64, 1)',
          borderWidth: 1
        }
      ]
    };

    // Actualizar el gráfico si está disponible
    if (this.chart) {
      this.chart.update();
    }
  }

  prepararDatosParaGraficosTurnosFinalizadosPorMedico() {
    // Actualizar gráfico de barras con turnos finalizados por médico
    this.barChartData = {
      labels: this.turnosFinalizadosPorMedico.map(item => 
        `${item.medico_nombre} ${item.medico_apellido}`
      ),
      datasets: [
        {
          data: this.turnosFinalizadosPorMedico.map(item => item.cantidad),
          label: 'Cantidad de Turnos Finalizados',
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }
      ]
    };

    // Actualizar el gráfico si está disponible
    if (this.chart) {
      this.chart.update();
    }
  }

  formatearFecha(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  formatearSoloFecha(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  formatearSoloHora(fecha: string): string {
    const date = new Date(fecha);
    return date.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  async exportarAPDF() {
    if (!this.chartContainer) {
      alert('No se puede exportar el gráfico');
      return;
    }

    try {
      const element = this.chartContainer.nativeElement;
      const canvas = await html2canvas(element, {
        useCORS: true,
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const nombreArchivo = this.getNombreArchivoPDF();
      pdf.save(nombreArchivo);
    } catch (err) {
      console.error('Error exportando a PDF:', err);
      alert('Error al exportar a PDF');
    }
  }

  getNombreArchivoPDF(): string {
    switch (this.tipoInformeSeleccionado) {
      case TipoInforme.LOG_INGRESOS:
        return 'log-ingresos.pdf';
      case TipoInforme.TURNOS_POR_ESPECIALIDAD:
        return 'turnos-por-especialidad.pdf';
      case TipoInforme.TURNOS_POR_DIA:
        return 'turnos-por-dia.pdf';
      case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
        return 'turnos-solicitados-por-medico.pdf';
      case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
        return 'turnos-finalizados-por-medico.pdf';
      default:
        return 'informe.pdf';
    }
  }

  getNombreArchivoExcel(): string {
    switch (this.tipoInformeSeleccionado) {
      case TipoInforme.LOG_INGRESOS:
        return 'log-ingresos.xlsx';
      case TipoInforme.TURNOS_POR_ESPECIALIDAD:
        return 'turnos-por-especialidad.xlsx';
      case TipoInforme.TURNOS_POR_DIA:
        return 'turnos-por-dia.xlsx';
      case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
        return 'turnos-solicitados-por-medico.xlsx';
      case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
        return 'turnos-finalizados-por-medico.xlsx';
      default:
        return 'informe.xlsx';
    }
  }

  exportarAExcel() {
    try {
      let datosExcel: any[] = [];

      switch (this.tipoInformeSeleccionado) {
        case TipoInforme.LOG_INGRESOS:
          datosExcel = this.logs.map(log => ({
            'Usuario': `${log.nombre_usuario} ${log.apellido_usuario}`,
            'Día': new Date(log.created_at).toLocaleDateString('es-AR'),
            'Horario': new Date(log.created_at).toLocaleTimeString('es-AR', { 
              hour: '2-digit', 
              minute: '2-digit',
              second: '2-digit'
            })
          }));
          break;
        case TipoInforme.TURNOS_POR_ESPECIALIDAD:
          datosExcel = this.turnosPorEspecialidad.map(item => ({
            'Especialidad': item.especialidad_nombre,
            'Cantidad': item.cantidad
          }));
          break;
        case TipoInforme.TURNOS_POR_DIA:
          datosExcel = this.turnosPorDia.map(item => ({
            'Fecha': item.fecha_formateada,
            'Cantidad': item.cantidad
          }));
          break;
        case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
          datosExcel = this.turnosSolicitadosPorMedico.map(item => ({
            'Médico': `${item.medico_nombre} ${item.medico_apellido}`,
            'Cantidad': item.cantidad
          }));
          break;
        case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
          datosExcel = this.turnosFinalizadosPorMedico.map(item => ({
            'Médico': `${item.medico_nombre} ${item.medico_apellido}`,
            'Cantidad': item.cantidad
          }));
          break;
        default:
          throw new Error('Tipo de informe no soportado para exportación');
      }

      const worksheet = XLSX.utils.json_to_sheet(datosExcel);
      const workbook = XLSX.utils.book_new();
      const nombreHoja = this.getNombreHojaExcel();
      XLSX.utils.book_append_sheet(workbook, worksheet, nombreHoja);

      // Ajustar ancho de columnas según el tipo de informe
      const columnWidths = this.getAnchosColumnasExcel();
      if (columnWidths) {
        worksheet['!cols'] = columnWidths;
      }

      const nombreArchivo = this.getNombreArchivoExcel();
      XLSX.writeFile(workbook, nombreArchivo);
    } catch (err) {
      console.error('Error exportando a Excel:', err);
      alert('Error al exportar a Excel');
    }
  }

  getNombreHojaExcel(): string {
    switch (this.tipoInformeSeleccionado) {
      case TipoInforme.LOG_INGRESOS:
        return 'Log de Ingresos';
      case TipoInforme.TURNOS_POR_ESPECIALIDAD:
        return 'Turnos por Especialidad';
      case TipoInforme.TURNOS_POR_DIA:
        return 'Turnos por Día';
      case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
        return 'Turnos Solicitados por Médico';
      case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
        return 'Turnos Finalizados por Médico';
      default:
        return 'Informe';
    }
  }

  getAnchosColumnasExcel(): { wch: number }[] | null {
    switch (this.tipoInformeSeleccionado) {
      case TipoInforme.LOG_INGRESOS:
        return [
          { wch: 25 }, // Usuario
          { wch: 12 }, // Día
          { wch: 10 }  // Horario
        ];
      case TipoInforme.TURNOS_POR_ESPECIALIDAD:
        return [
          { wch: 30 }, // Especialidad
          { wch: 12 }  // Cantidad
        ];
      case TipoInforme.TURNOS_POR_DIA:
        return [
          { wch: 30 }, // Fecha
          { wch: 12 }  // Cantidad
        ];
      case TipoInforme.TURNOS_SOLICITADOS_POR_MEDICO:
        return [
          { wch: 30 }, // Médico
          { wch: 12 }  // Cantidad
        ];
      case TipoInforme.TURNOS_FINALIZADOS_POR_MEDICO:
        return [
          { wch: 30 }, // Médico
          { wch: 12 }  // Cantidad
        ];
      default:
        return null;
    }
  }
}
