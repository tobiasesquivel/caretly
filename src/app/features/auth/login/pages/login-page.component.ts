import { Component, NgModule, OnInit } from '@angular/core';
import { AuthLayoutComponent } from "../../shared/auth-layout/auth-layout.component";
import { LoginFormComponent } from '../form/login-form.component';
@Component({
  selector: 'app-login-page',
  imports: [AuthLayoutComponent, LoginFormComponent],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css'
})
export class LoginPageComponent {

}

