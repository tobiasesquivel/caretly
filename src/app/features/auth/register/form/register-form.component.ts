import { Component, Input, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { InputFormComponent } from '../../shared/input-form/input-form.component';
import { RegistroUsuariosService } from '@features/usuarios/services/registroUsuario.service';
import { Paciente } from '@features/usuarios/pacientes/modelos/paciente';
import { Router, RouterLink } from '@angular/router';
import { ETiposUsuarios } from '@features/usuarios/usuarios/enums/EtiposUsuarios';
import { tipoArchivoRequeridoValidator } from '../validators/tipoArchivoRequeridoValidator';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { Especialidad } from '@features/usuarios/especialidades/modelos/especialidad';
import { AsyncPipe, KeyValuePipe, NgFor, TitleCasePipe } from '@angular/common';
import { ObraSocial } from '@features/usuarios/pacientes/obrasSociales/obraSocial';
import { ObraSocialService } from '@features/usuarios/pacientes/obrasSociales/obraSocial.service';
import { SupabaseService } from '@core/services/supabase.service';
import { from, Observable, of, Subscriber, Subscription } from 'rxjs';
import { RenderizarFormArray } from '../directives/renderizarFormArray';
import { Especialista } from '@features/usuarios/especialistas/modelos/especialista';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { NgxCaptchaModule, ReCaptcha2Component } from 'ngx-captcha';
import { ModalResultadoComponent } from '@features/home/modal-resultado/modal-resultado.component';

@Component({
  selector: 'app-register-form',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    InputFormComponent,
    RouterLink,
    AsyncPipe,
    TitleCasePipe,
    RenderizarFormArray,
    NgxCaptchaModule,
    ModalResultadoComponent,
  ],
  templateUrl: './register-form.component.html',
  styleUrl: './register-form.component.css',
})
export class RegisterFormComponent implements OnInit {
  @Input() ocultarLinkLogin: boolean = false;
  
  form!: FormGroup;
  especialidades$: Observable<Especialidad[]> = of([]);
  obrasSociales$: Observable<ObraSocial[]> = of([]);
  mostrarFormulario: boolean = false;
  mostrarModalResultado: boolean = false;
  mensajeModalResultado: string = '¡Solicitud de registro enviada exitosamente!';

  constructor(
    private formBuilder: FormBuilder,
    private registroUsuarioService: RegistroUsuariosService,
    private especialidadesService: EspecialidadesService,
    private obraSocialService: ObraSocialService,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    this.form = this.formBuilder.group({
      tipoUsuario: ['', Validators.required],
      nombre: ['', [Validators.required]],
      apellido: ['', [Validators.required]],
      edad: ['', [Validators.required, Validators.min(0)]],
      email: ['', [Validators.required, Validators.email]],
      clave: ['', [Validators.required, Validators.minLength(6)]],
      dni: ['', [Validators.required, Validators.minLength(8)]],
      reCaptcha: ['', [Validators.required]],
      camposDinamicos: this.formBuilder.group({}),
    });

    const tipoUsuario$ = this.getControl('tipoUsuario')!.valueChanges;
    tipoUsuario$.subscribe(() => {
      if (this.formTipoUsuario) {
        this.form.setControl(
          'camposDinamicos',
          this.generarCamposDinamicos(this.formTipoUsuario)
        );
      }
    });

    this.obrasSociales$ = from(this.obraSocialService.obtenerTodos());
    this.obraSocialService
      .realTime((payload) => {
        this.obrasSociales$ = from(this.obraSocialService.obtenerTodos());
      })
      .subscribe();

    this.especialidades$ = from(this.especialidadesService.obtenerTodas());
    this.especialidadesService
      .realTime((payload) => {
        this.especialidades$ = from(this.especialidadesService.obtenerTodas());
      })
      .subscribe();
  }

  private generarCamposDinamicos(tipoUsuario: string): AbstractControl {
    if (tipoUsuario == ETiposUsuarios.PACIENTE) {
      return this.generarCamposDinamicosPaciente();
    }
    return this.generarCamposDinamicosEspecialista();
  }

  private generarCamposDinamicosPaciente(): FormGroup {
    return this.formBuilder.group({
      obraSocial: ['', Validators.required],
      agregarObraSocial: [''],
      imagenes: this.formBuilder.array([
        new FormControl(null, [
          Validators.required,
          tipoArchivoRequeridoValidator(['jpg', 'png']),
        ]),
        new FormControl(null, [
          Validators.required,
          tipoArchivoRequeridoValidator(['jpg', 'png']),
        ]),
      ]),
    });
  }

  private generarCamposDinamicosEspecialista() {
    return this.formBuilder.group({
      especialidad: ['', Validators.required],
      agregarEspecialidad: [''],
      especialidadesSeleccionadas: this.formBuilder.array([]),
      imagen: [
        null,
        [Validators.required, tipoArchivoRequeridoValidator(['jpg', 'png'])],
      ],
    });
  }

  public get formValido(): boolean {
    return this.form.valid;
  }

  public async registrarUsuario() {
    try {
      switch (this.formTipoUsuario) {
        case ETiposUsuarios.PACIENTE:
          const paciente: Omit<Paciente, 'id' | 'imagenUnoUrl' | 'imagenDosUrl'> =
            {
              correo: this.formEmail,
              clave: this.formClave,
              dni: this.formDni,
              nombre: this.formNombre,
              apellido: this.formApellido,
              edad: this.formEdad,
              tipoUsuario: this.formTipoUsuario,
              obraSocial: this.formObraSocial,
            };
          const imagenes: File[] = this.imagenesPaciente;
          await this.registroUsuarioService.registrarPaciente(paciente, imagenes);
          break;
        case ETiposUsuarios.ESPECIALISTA:
          const especialista: Omit<Especialista, 'id' | 'imagen_url'> = {
            correo: this.formEmail,
            clave: this.formClave,
            dni: this.formDni,
            nombre: this.formNombre,
            apellido: this.formApellido,
            edad: this.formEdad,
            tipoUsuario: this.formTipoUsuario,
          };
          const imagen: File = this.formControlImagenEspecialista.value;
          const especialidades: string[] =
            this.obtenerEspecialidadesSeleccionadas();
          
          // Validar que haya al menos una especialidad seleccionada
          if (especialidades.length === 0) {
            throw new Error('Debe seleccionar al menos una especialidad');
          }
          
          const especialistaDTO: Omit<EspecialistaDTO, 'id'> =
            await this.registroUsuarioService.registrarEspecialista(
              especialista,
              imagen,
              especialidades
            );
          break;
      }
      
      // Mostrar modal de éxito
      this.mensajeModalResultado = '¡Solicitud de registro enviada exitosamente!';
      this.mostrarModalResultado = true;
    } catch (error: any) {
      console.error('Error al registrar usuario:', error);
      // Mostrar mensaje de error más específico
      if (error.message && error.message.includes('especialidad')) {
        this.mensajeModalResultado = error.message;
      } else {
        this.mensajeModalResultado = 'Error al enviar la solicitud. Por favor, intente nuevamente.';
      }
      this.mostrarModalResultado = true;
    }
  }

  public cerrarModalResultado(): void {
    this.mostrarModalResultado = false;
    // Redirigir al login después de cerrar el modal
    this.router.navigate(['/auth/login']);
  }

  private obtenerEspecialidadesSeleccionadas(): string[] {
    const especialidades: string[] = [];
    this.formEspecialidadesSeleccionadas.controls.forEach((control) => {
      especialidades.push(control.value);
    });
    return especialidades;
  }

  public obtenerEspecialidad() {
    const especialidad = this.getControl('camposDinamicos')!.get(
      'agregarEspecialidad'
    )!.value;

    return especialidad;
  }

  public onImagenSeleccionada(evento: Event, nroImagen: number = 0) {
    const inputHtml: HTMLInputElement = evento.target as HTMLInputElement;
    const archivo: File | undefined = inputHtml.files?.[0];

    if (nroImagen == 0) {
      const control = this.getControl('camposDinamicos')!.get('imagen')!;
      control.setValue(archivo);
      control.markAsTouched();
      return;
    }

    const imagenes: FormArray = this.getControl('camposDinamicos')!.get(
      'imagenes'
    ) as FormArray;
    imagenes.at(nroImagen - 1).setValue(archivo);
    imagenes.at(nroImagen - 1).markAsTouched();
  }

  public onCheckEspecialidadSeleccionada(label: HTMLLabelElement) {
    this.removerEspecialidadDeFormArray(label.innerText.trim());
  }

  private removerEspecialidadDeFormArray(especialidad: string): boolean {
    const formArray: FormArray = this.formEspecialidadesSeleccionadas;

    for (let i = 0; i < formArray.length; i++) {
      const valorControl = formArray.at(i).value as String;

      if (valorControl.toLocaleLowerCase() === especialidad.toLowerCase()) {
        formArray.removeAt(i);
        return true;
      }
    }
    return false;
  }

  public onClickEspecialidad(evento: Event) {
    const optionHtml: HTMLSelectElement = evento.target as HTMLSelectElement;
    const valorSeleccionado = optionHtml.value;
    
    // No hacer nada si se selecciona la opción por defecto
    if (!valorSeleccionado || valorSeleccionado === '') {
      return;
    }
    
    if (
      !this.existeEnFormArray(
        this.formEspecialidadesSeleccionadas,
        valorSeleccionado
      )
    ) {
      this.formAgregarEspecialidadSeleccionada(valorSeleccionado);
    }
  }

  public formAgregarEspecialidadSeleccionada(especialidad: string): boolean {
    const formArray: FormArray = this.formEspecialidadesSeleccionadas;
    const formControl: FormControl = new FormControl(especialidad);

    formArray.push(formControl);

    return true;
  }

  private existeEnFormArray(formArray: FormArray, valor: string): boolean {
    for (let i = 0; i < formArray.length; i++) {
      if (formArray.at(i).value === valor) {
        return true;
      }
    }
    return false;
  }

  public get formEspecialidadesSeleccionadas(): FormArray {
    return this.camposDinamicos.get('especialidadesSeleccionadas') as FormArray;
  }

  public async obtenerEspecialidades(): Promise<Especialidad[]> {
    const especialidades: Especialidad[] =
      await this.especialidadesService.obtenerTodas();
    return especialidades;
  }

  public async agregarEspecialidad(): Promise<void> {
    await this.especialidadesService.agregarEspecialidad(
      this.formAgregarEspecialidad.toLowerCase()
    );
    // Actualizar el observable manualmente para refrescar el select
    this.especialidades$ = from(this.especialidadesService.obtenerTodas());
    // Limpiar el input
    this.getControl('camposDinamicos')!
      .get('agregarEspecialidad')
      ?.setValue('');
  }

  public async agregarObraSocial(): Promise<void> {
    await this.obraSocialService.agregarObraSocial(
      this.formAgregarObraSocial.toLowerCase()
    );
    // Actualizar el observable manualmente para refrescar el select
    this.obrasSociales$ = from(this.obraSocialService.obtenerTodos());
    // Limpiar el input y seleccionar la obra social recién agregada
    const obraSocialAgregada = this.formAgregarObraSocial.toLowerCase();
    this.getControl('camposDinamicos')!
      .get('agregarObraSocial')
      ?.setValue('');
    
    // Esperar un momento para que el observable se actualice y luego seleccionar la obra social
    setTimeout(async () => {
      const obrasSociales = await this.obraSocialService.obtenerTodos();
      const obraSocialEncontrada = obrasSociales.find(os => os.nombre.toLowerCase() === obraSocialAgregada);
      if (obraSocialEncontrada) {
        this.getControl('camposDinamicos')!
          .get('obraSocial')
          ?.setValue(obraSocialEncontrada.nombre);
      }
    }, 100);
  }

  public get camposDinamicos(): AbstractControl {
    return this.getControl('camposDinamicos')!;
  }

  public getControl(nombreControl: string): AbstractControl | null {
    return this.form.get(nombreControl);
  }

  public get formTipoUsuario(): string {
    return this.getControl('tipoUsuario')!.value;
  }
  public get formNombre(): string {
    return this.getControl('nombre')!.value;
  }
  public get formApellido(): string {
    return this.getControl('apellido')!.value;
  }
  public get formEdad(): number {
    return Number(this.getControl('edad')!.value);
  }
  public get formEmail(): string {
    return this.getControl('email')!.value;
  }
  public get formClave(): string {
    return this.getControl('clave')!.value;
  }
  public get formDni(): number {
    return Number(this.getControl('dni')!.value);
  }

  public get formObraSocial(): string {
    return this.getControl('camposDinamicos')!.get('obraSocial')!.value;
  }
  public get formEspecialidad(): string {
    return this.getControl('camposDinamicos')!.get('especialidad')!.value;
  }
  public get formAgregarObraSocial(): string {
    return this.getControl('camposDinamicos')!.get('agregarObraSocial')!.value;
  }
  public get formAgregarEspecialidad(): string {
    return this.getControl('camposDinamicos')!.get('agregarEspecialidad')!
      .value;
  }

  public get imagenesPaciente(): File[] {
    const imagenes: File[] = [];

    for (let i = 0; i < this.formControlImagenesPacientes.length; i++) {
      imagenes.push(this.formControlImagenesPacientes.at(i).value);
    }
    return imagenes;
  }

  public get formControlImagenesPacientes(): FormArray {
    return this.getControl('camposDinamicos')!.get('imagenes')! as FormArray;
  }

  public get formControlImagenEspecialista(): AbstractControl {
    return this.getControl('camposDinamicos')!.get('imagen')!;
  }
  public seleccionarTipoUsuario(tipoUsuario: string): void {
    this.getControl('tipoUsuario')!.setValue(tipoUsuario);
    this.form.setControl(
      'camposDinamicos',
      this.generarCamposDinamicos(tipoUsuario)
    );
    this.mostrarFormulario = true;
  }
}
