import { Component } from '@angular/core';
import { RegisterFormComponent } from '../form/register-form.component';
import { AuthLayoutComponent } from '../../shared/auth-layout/auth-layout.component';

@Component({
  selector: 'app-register-page',
  imports: [AuthLayoutComponent, RegisterFormComponent],
  templateUrl: './register-page.component.html',
  styleUrl: './register-page.component.css'
})
export class RegisterPageComponent {



}
