import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { TurnosPorEspecialidadDTO } from '../modelos/turnosPorEspecialidadDTO';
import { TurnosPorDiaDTO } from '../modelos/turnosPorDiaDTO';
import { TurnosSolicitadosPorMedicoDTO } from '../modelos/turnosSolicitadosPorMedicoDTO';
import { TurnosFinalizadosPorMedicoDTO } from '../modelos/turnosFinalizadosPorMedicoDTO';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { TurnosFinalizadosService } from '@core/services/turnosFinalizados.service';
import { TurnoFinalizadoDTO } from '@features/turnos/modelos/turnoFinalizadoDTO';
import { EspecialidadDTO } from '@features/usuarios/especialidades/modelos/especialidadDTO';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';

@Injectable({
  providedIn: 'root',
})
export class TurnosInformesService {
  constructor(
    private supabaseService: SupabaseService,
    private turnosService: TurnosService,
    private especialidadesService: EspecialidadesService,
    private especialistasEspecialidadesService: EspecialistasEspecialidadesService,
    private especialistasService: EspecialistasService,
    private usuarioService: UsuarioService,
    private turnosFinalizadosService: TurnosFinalizadosService
  ) {}

  /**
   * Obtiene la cantidad de turnos por especialidad
   */
  public async obtenerTurnosPorEspecialidad(): Promise<TurnosPorEspecialidadDTO[]> {
    // Obtener todos los turnos
    const turnos = await this.turnosService.obtenerTodosLosTurnos();
    
    // Obtener todas las especialidades
    const especialidades = await this.especialidadesService.obtenerTodas();
    
    // Crear un mapa de id_especialista_especialidad -> id_especialidad
    const mapaEspecialistaEspecialidad = new Map<number, number>();
    
    // Obtener todas las relaciones especialista-especialidad
    const especialistaEspecialidades: EspecialistaEspecialidadDTO[] = [];
    
    // Para cada turno, obtener su especialista_especialidad y luego la especialidad
    const idsEspecialistaEspecialidad = new Set<number>();
    turnos.forEach(turno => {
      if (turno.id_especialista_especialidad) {
        idsEspecialistaEspecialidad.add(turno.id_especialista_especialidad);
      }
    });

    // Obtener todas las relaciones especialista-especialidad necesarias
    const promesasEspecialistaEspecialidad = Array.from(idsEspecialistaEspecialidad).map(async (id) => {
      try {
        const ee = await this.especialistasEspecialidadesService.obtenerPorId(id);
        return ee;
      } catch (err) {
        return null;
      }
    });

    const resultados = await Promise.allSettled(promesasEspecialistaEspecialidad);
    resultados.forEach((resultado) => {
      if (resultado.status === 'fulfilled' && resultado.value) {
        especialistaEspecialidades.push(resultado.value);
      }
    });

    // Crear mapa: id_especialista_especialidad -> id_especialidad
    especialistaEspecialidades.forEach(ee => {
      mapaEspecialistaEspecialidad.set(ee.id, ee.id_especialidad);
    });

    // Agrupar turnos por especialidad
    const turnosPorEspecialidad = new Map<number, number>();
    
    turnos.forEach(turno => {
      if (turno.id_especialista_especialidad) {
        const idEspecialidad = mapaEspecialistaEspecialidad.get(turno.id_especialista_especialidad);
        if (idEspecialidad) {
          turnosPorEspecialidad.set(
            idEspecialidad,
            (turnosPorEspecialidad.get(idEspecialidad) || 0) + 1
          );
        }
      }
    });

    // Crear el resultado final con nombres de especialidades
    const resultado: TurnosPorEspecialidadDTO[] = [];
    
    turnosPorEspecialidad.forEach((cantidad, idEspecialidad) => {
      const especialidad = especialidades.find(e => e.id === idEspecialidad);
      if (especialidad) {
        resultado.push({
          especialidad_id: idEspecialidad,
          especialidad_nombre: especialidad.nombre,
          cantidad: cantidad
        });
      }
    });

    // Ordenar por cantidad descendente
    return resultado.sort((a, b) => b.cantidad - a.cantidad);
  }

  /**
   * Obtiene la cantidad de turnos por día
   */
  public async obtenerTurnosPorDia(): Promise<TurnosPorDiaDTO[]> {
    // Obtener todos los turnos
    const turnos = await this.turnosService.obtenerTodosLosTurnos();
    
    // Agrupar turnos por fecha
    const turnosPorFecha = new Map<string, number>();
    
    turnos.forEach(turno => {
      if (turno.fecha) {
        // Usar solo la fecha (sin hora) como clave
        const fecha = turno.fecha.split('T')[0]; // Extraer solo la parte de la fecha (YYYY-MM-DD)
        turnosPorFecha.set(
          fecha,
          (turnosPorFecha.get(fecha) || 0) + 1
        );
      }
    });

    // Crear el resultado final con fechas formateadas
    const resultado: TurnosPorDiaDTO[] = [];
    
    turnosPorFecha.forEach((cantidad, fecha) => {
      const fechaDate = new Date(fecha);
      const fechaFormateada = fechaDate.toLocaleDateString('es-AR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'long'
      });
      
      resultado.push({
        fecha: fecha,
        fecha_formateada: fechaFormateada,
        cantidad: cantidad
      });
    });

    // Ordenar por fecha ascendente
    return resultado.sort((a, b) => {
      const fechaA = new Date(a.fecha);
      const fechaB = new Date(b.fecha);
      return fechaA.getTime() - fechaB.getTime();
    });
  }

  /**
   * Obtiene la cantidad de turnos solicitados por médico en un lapso de tiempo
   */
  public async obtenerTurnosSolicitadosPorMedico(
    fechaInicio: string,
    fechaFin: string
  ): Promise<TurnosSolicitadosPorMedicoDTO[]> {
    // Obtener todos los turnos en el rango de fechas
    const todosLosTurnos = await this.turnosService.obtenerTodosLosTurnos();
    
    // Normalizar fechas de entrada (formato YYYY-MM-DD)
    const fechaInicioNormalizada = fechaInicio.split('T')[0]; // Solo la parte de la fecha
    const fechaFinNormalizada = fechaFin.split('T')[0]; // Solo la parte de la fecha
    
    // Filtrar turnos por rango de fechas (usando fecha_solicitado) - incluir TODOS los turnos sin importar su estado
    const turnosSolicitados = todosLosTurnos.filter(turno => {
      // Si no tiene fecha_solicitado, no incluirlo en el informe
      if (!turno.fecha_solicitado) {
        return false;
      }
      
      // Normalizar fecha_solicitado (formato YYYY-MM-DD)
      const fechaSolicitadoNormalizada = turno.fecha_solicitado.split('T')[0];
      
      // Comparar fechas como strings en formato YYYY-MM-DD (más confiable que Date)
      return fechaSolicitadoNormalizada >= fechaInicioNormalizada && 
             fechaSolicitadoNormalizada <= fechaFinNormalizada;
    });

    // Obtener todas las relaciones especialista-especialidad necesarias
    const idsEspecialistaEspecialidad = new Set<number>();
    turnosSolicitados.forEach(turno => {
      if (turno.id_especialista_especialidad) {
        idsEspecialistaEspecialidad.add(turno.id_especialista_especialidad);
      }
    });

    // Obtener todas las relaciones especialista-especialidad
    const especialistaEspecialidades: EspecialistaEspecialidadDTO[] = [];
    const promesasEspecialistaEspecialidad = Array.from(idsEspecialistaEspecialidad).map(async (id) => {
      try {
        const ee = await this.especialistasEspecialidadesService.obtenerPorId(id);
        return ee;
      } catch (err) {
        return null;
      }
    });

    const resultadosEE = await Promise.allSettled(promesasEspecialistaEspecialidad);
    resultadosEE.forEach((resultado) => {
      if (resultado.status === 'fulfilled' && resultado.value) {
        especialistaEspecialidades.push(resultado.value);
      }
    });

    // Crear mapa: id_especialista_especialidad -> id_especialista
    const mapaEspecialistaEspecialidad = new Map<number, number>();
    especialistaEspecialidades.forEach(ee => {
      mapaEspecialistaEspecialidad.set(ee.id, ee.id_especialista);
    });

    // Agrupar turnos por especialista
    const turnosPorEspecialista = new Map<number, number>();
    
    turnosSolicitados.forEach(turno => {
      if (turno.id_especialista_especialidad) {
        const idEspecialista = mapaEspecialistaEspecialidad.get(turno.id_especialista_especialidad);
        if (idEspecialista) {
          turnosPorEspecialista.set(
            idEspecialista,
            (turnosPorEspecialista.get(idEspecialista) || 0) + 1
          );
        }
      }
    });

    // Obtener información de los especialistas
    const idsEspecialistas = Array.from(turnosPorEspecialista.keys());
    const especialistas: EspecialistaDTO[] = [];
    const promesasEspecialistas = idsEspecialistas.map(async (id) => {
      try {
        const especialista = await this.especialistasService.obtenerPorId(id);
        return especialista;
      } catch (err) {
        return null;
      }
    });

    const resultadosEspecialistas = await Promise.allSettled(promesasEspecialistas);
    resultadosEspecialistas.forEach((resultado) => {
      if (resultado.status === 'fulfilled' && resultado.value) {
        especialistas.push(resultado.value);
      }
    });

    // Obtener información de los usuarios (médicos)
    const usuariosMap = new Map<string, UsuarioDTO>();
    const promesasUsuarios = especialistas.map(async (especialista) => {
      try {
        const usuario = await this.usuarioService.getById(especialista.id_usuario);
        usuariosMap.set(especialista.id_usuario, usuario);
      } catch (err) {
        // Usuario no encontrado, ignorar
      }
    });

    await Promise.allSettled(promesasUsuarios);

    // Crear el resultado final con nombres de médicos
    const resultado: TurnosSolicitadosPorMedicoDTO[] = [];
    
    turnosPorEspecialista.forEach((cantidad, idEspecialista) => {
      const especialista = especialistas.find(e => e.id === idEspecialista);
      if (especialista) {
        const usuario = usuariosMap.get(especialista.id_usuario);
        if (usuario) {
          resultado.push({
            especialista_id: idEspecialista,
            medico_nombre: usuario.nombre,
            medico_apellido: usuario.apellido,
            cantidad: cantidad
          });
        }
      }
    });

    // Ordenar por cantidad descendente
    return resultado.sort((a, b) => b.cantidad - a.cantidad);
  }

  /**
   * Obtiene la cantidad de turnos finalizados por médico en un lapso de tiempo
   */
  public async obtenerTurnosFinalizadosPorMedico(
    fechaInicio: string,
    fechaFin: string
  ): Promise<TurnosFinalizadosPorMedicoDTO[]> {
    // Obtener todos los turnos finalizados
    const todosLosTurnosFinalizados = await this.turnosFinalizadosService.obtenerTodosLosTurnosFinalizados();
    
    // Normalizar fechas de entrada (formato YYYY-MM-DD)
    const fechaInicioNormalizada = fechaInicio.split('T')[0]; // Solo la parte de la fecha
    const fechaFinNormalizada = fechaFin.split('T')[0]; // Solo la parte de la fecha
    
    // Filtrar turnos finalizados por rango de fechas (usando fecha_finalizado)
    const turnosFinalizados = todosLosTurnosFinalizados.filter(turnoFinalizado => {
      // Si no tiene fecha_finalizado, no incluirlo en el informe
      if (!turnoFinalizado.fecha_finalizado) {
        return false;
      }
      
      // Normalizar fecha_finalizado (formato YYYY-MM-DD)
      const fechaFinalizadoNormalizada = turnoFinalizado.fecha_finalizado.split('T')[0];
      
      // Comparar fechas como strings en formato YYYY-MM-DD (más confiable que Date)
      return fechaFinalizadoNormalizada >= fechaInicioNormalizada && 
             fechaFinalizadoNormalizada <= fechaFinNormalizada;
    });

    // Obtener los turnos relacionados para cada turno finalizado
    const turnosMap = new Map<number, TurnoDTO>();
    const promesasTurnos = turnosFinalizados.map(async (turnoFinalizado) => {
      try {
        const turno = await this.turnosService.obtenerPorId(turnoFinalizado.idTurno);
        if (turno) {
          turnosMap.set(turnoFinalizado.idTurno, turno);
        }
      } catch (err) {
        // Turno no encontrado, ignorar
      }
    });

    await Promise.allSettled(promesasTurnos);

    // Obtener todas las relaciones especialista-especialidad necesarias
    const idsEspecialistaEspecialidad = new Set<number>();
    turnosFinalizados.forEach(turnoFinalizado => {
      const turno = turnosMap.get(turnoFinalizado.idTurno);
      if (turno && turno.id_especialista_especialidad) {
        idsEspecialistaEspecialidad.add(turno.id_especialista_especialidad);
      }
    });

    // Obtener todas las relaciones especialista-especialidad
    const especialistaEspecialidades: EspecialistaEspecialidadDTO[] = [];
    const promesasEspecialistaEspecialidad = Array.from(idsEspecialistaEspecialidad).map(async (id) => {
      try {
        const ee = await this.especialistasEspecialidadesService.obtenerPorId(id);
        return ee;
      } catch (err) {
        return null;
      }
    });

    const resultadosEE = await Promise.allSettled(promesasEspecialistaEspecialidad);
    resultadosEE.forEach((resultado) => {
      if (resultado.status === 'fulfilled' && resultado.value) {
        especialistaEspecialidades.push(resultado.value);
      }
    });

    // Crear mapa: id_especialista_especialidad -> id_especialista
    const mapaEspecialistaEspecialidad = new Map<number, number>();
    especialistaEspecialidades.forEach(ee => {
      mapaEspecialistaEspecialidad.set(ee.id, ee.id_especialista);
    });

    // Agrupar turnos por especialista
    const turnosPorEspecialista = new Map<number, number>();
    
    turnosFinalizados.forEach(turnoFinalizado => {
      const turno = turnosMap.get(turnoFinalizado.idTurno);
      if (turno && turno.id_especialista_especialidad) {
        const idEspecialista = mapaEspecialistaEspecialidad.get(turno.id_especialista_especialidad);
        if (idEspecialista) {
          turnosPorEspecialista.set(
            idEspecialista,
            (turnosPorEspecialista.get(idEspecialista) || 0) + 1
          );
        }
      }
    });

    // Obtener información de los especialistas
    const idsEspecialistas = Array.from(turnosPorEspecialista.keys());
    const especialistas: EspecialistaDTO[] = [];
    const promesasEspecialistas = idsEspecialistas.map(async (id) => {
      try {
        const especialista = await this.especialistasService.obtenerPorId(id);
        return especialista;
      } catch (err) {
        return null;
      }
    });

    const resultadosEspecialistas = await Promise.allSettled(promesasEspecialistas);
    resultadosEspecialistas.forEach((resultado) => {
      if (resultado.status === 'fulfilled' && resultado.value) {
        especialistas.push(resultado.value);
      }
    });

    // Obtener información de los usuarios (médicos)
    const usuariosMap = new Map<string, UsuarioDTO>();
    const promesasUsuarios = especialistas.map(async (especialista) => {
      try {
        const usuario = await this.usuarioService.getById(especialista.id_usuario);
        usuariosMap.set(especialista.id_usuario, usuario);
      } catch (err) {
        // Usuario no encontrado, ignorar
      }
    });

    await Promise.allSettled(promesasUsuarios);

    // Crear el resultado final con nombres de médicos
    const resultado: TurnosFinalizadosPorMedicoDTO[] = [];
    
    turnosPorEspecialista.forEach((cantidad, idEspecialista) => {
      const especialista = especialistas.find(e => e.id === idEspecialista);
      if (especialista) {
        const usuario = usuariosMap.get(especialista.id_usuario);
        if (usuario) {
          resultado.push({
            especialista_id: idEspecialista,
            medico_nombre: usuario.nombre,
            medico_apellido: usuario.apellido,
            cantidad: cantidad
          });
        }
      }
    });

    // Ordenar por cantidad descendente
    return resultado.sort((a, b) => b.cantidad - a.cantidad);
  }
}

