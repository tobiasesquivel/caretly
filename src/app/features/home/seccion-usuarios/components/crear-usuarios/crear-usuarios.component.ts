import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { CrearAdministradoresComponent } from "./crear-administradores/crear-administradores.component";
import { RegisterFormComponent } from "@features/auth/register/form/register-form.component";

@Component({
  selector: 'app-crear-usuarios',
  standalone: true,
  imports: [FormsModule, CrearAdministradoresComponent, RegisterFormComponent],
  templateUrl: './crear-usuarios.component.html',
})
export class CrearUsuariosComponent {

    tipoUsuario: string = '';

}