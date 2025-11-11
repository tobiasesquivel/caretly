import { Component, OnInit } from '@angular/core';
import { NgClass } from '@angular/common';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { UsuarioService } from '../../../usuarios/usuarios/services/usuario.service';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '@core/services/supabase.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { AdministradoresService } from '@features/usuarios/administradores/services/administradores.service';

interface UsuarioAccesoRapido {
  email: string;
  clave: string;
  tipo: 'paciente' | 'especialista' | 'administrador';
  nombre: string;
  imagenUrl?: string;
}

@Component({
  selector: 'app-login-form',
  imports: [ReactiveFormsModule, NgClass, RouterLink],
  templateUrl: './login-form.component.html',
  styleUrl: './login-form.component.css',
})
export class LoginFormComponent implements OnInit {
  form!: FormGroup;
  emailNoConfirmado: boolean = false;
  errorLogin: string = '';

  // Usuarios de acceso rápido: 3 pacientes, 2 especialistas, 1 admin
  usuariosAccesoRapido: UsuarioAccesoRapido[] = [
    {
      email: "tobias15esquivel@gmail.com",
      clave: "123456",
      tipo: 'paciente',
      nombre: "Paciente 1",
      imagenUrl: "/pacientes/TobiasEsquivel/mhmafhatyer8.jpg"
    },
    {
      email: "palohdok.no@gmail.com",
      clave: "123456",
      tipo: 'paciente',
      nombre: "Paciente 2",
      imagenUrl: "/pacientes/GeronimoBenavides/mhv2fm9vjsjz.jpg"
    },
    {
      email: "kyssycontact@gmail.com",
      clave: "123456",
      tipo: 'paciente',
      nombre: "Paciente 3",
      imagenUrl: "/especialistas/CirujanoSplinter/mhv2crcgv91r.jpg"

    },
    {
      email: "tobias-esquivel@hotmail.com",
      clave: "123456",
      tipo: 'especialista',
      nombre: "Especialista 1",
      imagenUrl: "/especialistas/TobiasEspecialista/mhlhwum25kpa.jpg"
    },
    {
      email: "goxavi4952@etramay.com",
      clave: "123456",
      tipo: 'especialista',
      nombre: "Especialista 2",
      imagenUrl: "especialistas/PersonaRandom/mhv3ftqu5syh.jpg"
    },
    {
      email: "tobias21esquivel@gmail.com",
      clave: "123456",
      tipo: 'administrador',
      nombre: "Admin",
      imagenUrl: "/administradores/TobiasAdministrador/mhmamqlco6v3.jpg"
    }
  ];

  constructor(
    private supabaseService: SupabaseService,
    private espsecisliasService: EspecialistasService,
    private router: Router,
    private usuarioService: UsuarioService,
    private usuarioActualService: UsuarioActualService,
    private pacientesService: PacientesService,
    private administradoresService: AdministradoresService
  ) { }

  ngOnInit(): void {
    this.form = new FormGroup({
      email: new FormControl('', [Validators.required, Validators.email]),
      clave: new FormControl('', [
        Validators.required,
        Validators.minLength(6),
      ]),
    });

    // Convertir las rutas de imágenes a URLs públicas
    this.usuariosAccesoRapido.forEach(usuario => {
      if (usuario.imagenUrl && !usuario.imagenUrl.startsWith('http')) {
        usuario.imagenUrl = this.supabaseService.obtenerUrlPublicaImagen(usuario.imagenUrl);
      }
    });
  }

  public cargarUsuario(usuario: UsuarioAccesoRapido) {
    this.getEmail()?.setValue(usuario.email);
    this.getClave()?.setValue(usuario.clave);
  }

  public cargarPaciente() {
    const paciente = this.usuariosAccesoRapido.find(u => u.tipo === 'paciente');
    if (paciente) {
      this.cargarUsuario(paciente);
    }
  }

  public cargarEspecialista() {
    const especialista = this.usuariosAccesoRapido.find(u => u.tipo === 'especialista');
    if (especialista) {
      this.cargarUsuario(especialista);
    }
  }

  public cargarAdministrador() {
    const admin = this.usuariosAccesoRapido.find(u => u.tipo === 'administrador');
    if (admin) {
      this.cargarUsuario(admin);
    }
  }

  public async obtenerEspecialista(): Promise<EspecialistaDTO | null> {
    const email = this.getEmail()?.value;
    try {
      const especialista = await this.espsecisliasService.obtenerPorEmail(email);
      return especialista;
    } catch (error: any) {

      return null;
    }
  }

  public getEmail() {
    return this.form.get('email');
  }

  public getClave() {
    return this.form.get('clave');
  }

  public async onSubmit() {
    const email = this.getEmail()?.value;
    const clave = this.getClave()?.value;

    this.errorLogin = '';
    this.emailNoConfirmado = false;

    try {
      const usuario = await this.supabaseService.logIn(email, clave);
      await this.usuarioService.setRol(usuario.id);


      const usuarioDTO = await this.usuarioService.getById(usuario.id);


      const paciente = await this.pacientesService.obtenerPorIdusuario(usuario.id);
      const especialista = await this.espsecisliasService.obtenerPorIdUsuario(usuario.id);
      const administrador = await this.administradoresService.obtenerPorIdUsuario(usuario.id);

      if (especialista !== null) {
        if (!especialista.habilitado) {
          await this.supabaseService.logOut();
          this.errorLogin = 'Su cuenta aún no está habilitada.';
          return;
        }
      }

      this.usuarioActualService.setUsuarioActual({
        usuario: usuarioDTO,
        paciente: paciente || undefined,
        especialista: especialista || undefined,
        administrador: administrador || undefined,
      });


      this.router.navigate(['/home']);
    } catch (error: any) {
      if (error.message === 'Email not confirmed') {
        this.emailNoConfirmado = true;
        return;
      }

      this.errorLogin = 'Credenciales incorrectas. Verifique su email y contraseña.';
    }
  }
}
