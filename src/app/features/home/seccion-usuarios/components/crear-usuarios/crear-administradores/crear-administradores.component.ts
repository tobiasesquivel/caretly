import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RegistroUsuariosService } from '@features/usuarios/services/registroUsuario.service';
import { ETiposUsuarios } from '@features/usuarios/usuarios/enums/EtiposUsuarios';
import { CommonModule } from '@angular/common';
import { tipoArchivoRequeridoValidator } from '@features/auth/register/validators/tipoArchivoRequeridoValidator';
import { InputFormComponent } from '@features/auth/shared/input-form/input-form.component';
import { Administrador } from '@features/usuarios/administradores/models/administrador';
import { NgxCaptchaModule } from 'ngx-captcha';

@Component({
  selector: 'app-crear-administradores',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, InputFormComponent, NgxCaptchaModule],
  templateUrl: './crear-administradores.component.html',
})
export class CrearAdministradoresComponent implements OnInit {
  form!: FormGroup;

  constructor(
    private formBuilder: FormBuilder,
    private registroUsuarioService: RegistroUsuariosService
  ) {}

  ngOnInit(): void {
    this.form = this.formBuilder.group({
      tipoUsuario: [ETiposUsuarios.ADMINISTRADOR, Validators.required],
      nombre: ['', [Validators.required]],
      apellido: ['', [Validators.required]],
      edad: ['', [Validators.required, Validators.min(0)]],
      dni: ['', [Validators.required, Validators.minLength(8)]],
      email: ['', [Validators.required, Validators.email]],
      clave: ['', [Validators.required, Validators.minLength(6)]],
      imagen: [
        null,
        [Validators.required, tipoArchivoRequeridoValidator(['jpg', 'png'])],
      ],
      reCaptcha: ['', Validators.required],
    });
  }

  public async registrarAdministrador() {
    if (this.form.invalid) return;

    const administrador: Omit<Administrador, "id" | "imagenUrl"> = {
      correo: this.form.value.email,
      clave: this.form.value.clave,
      dni: this.form.value.dni,
      nombre: this.form.value.nombre,
      apellido: this.form.value.apellido,
      edad: this.form.value.edad,
      tipoUsuario: this.form.value.tipoUsuario,
    };

    const imagen: File = this.form.value.imagen;

     await this.registroUsuarioService.registrarAdministrador(administrador, imagen);
  }

  public onImagenSeleccionada(evento: Event) {
    const inputHtml: HTMLInputElement = evento.target as HTMLInputElement;
    const archivo: File | undefined = inputHtml.files?.[0];
    const control = this.form.get('imagen') as FormControl;
    control.setValue(archivo);
    control.markAsTouched();
  }
}