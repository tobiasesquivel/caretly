
import { Routes } from "@angular/router";
import { estaLoggeadoGuard } from "@core/guards/estaLoggeado-guard";
import { esAdministradorGuard } from "@core/guards/esAdministrador-guard";
import { esPacienteGuard } from "@core/guards/esPaciente-guard";
import { esEspecialistaGuard } from "@core/guards/esEspecialista-guard";

export const HOME_ROUTES: Routes = [
  {
    path: "",
    loadComponent: () => import("./components/home.component").then(componente => componente.HomeComponent),
    canActivate: [estaLoggeadoGuard],
    children: [
      {
        path: "usuarios",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esAdministradorGuard],
        loadComponent: () => import("./seccion-usuarios/seccion-usuarios.component").then(componente => componente.SeccionUsuariosComponent)
      },
      {
        path: "solicitar-turno",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esPacienteGuard],
        loadComponent: () => import("./solicitar-turno/solicitar-turno.component").then(componente => componente.SolicitarTurnoComponent)
      },
      {
        path: "turnos-admin",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esAdministradorGuard],
        loadComponent: () => import("./seccion-mis-turnos/turnos-admin/turnos-admin.component").then(componente => componente.TurnosAdminComponent)
      },
      {
        path: "mis-turnos-paciente",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esPacienteGuard],
        loadComponent: () => import("./seccion-mis-turnos/mis-turnos-paciente/mis-turnos-paciente.component").then(componente => componente.MisTurnosPacienteComponent)
      },
      {
        path: "mis-turnos-especialista",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esEspecialistaGuard],
        loadComponent: () => import("./seccion-mis-turnos/mis-turnos-especialista/mis-turnos-especialista.component").then(componente => componente.MisTurnosEspecialistaComponent)

      },
      {
        path: "mi-perfil",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard],
        loadComponent: () => import("./seccion-mi-perfil/seccion-mi-perfil.component").then(componente => componente.SeccionMiPerfilComponent)
      },
      {
        path: "informes",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esAdministradorGuard],
        loadComponent: () => import("./informes/informes.component").then(componente => componente.InformesComponent)
      },
      {
        path: "mis-horarios",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esEspecialistaGuard],
        loadComponent: () => import("./mis-horarios/mis-horarios.component").then(componente => componente.MisHorariosComponent)
      },
      {
        path: "pacientes",
        pathMatch: "full",
        canActivateChild: [estaLoggeadoGuard, esEspecialistaGuard],
        loadComponent: () => import("./seccion-pacientes/seccion-pacientes.component").then(componente => componente.SeccionPacientesComponent)
      }
    ]
  },
];
