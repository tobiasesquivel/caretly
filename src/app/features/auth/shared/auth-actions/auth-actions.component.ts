import { Component } from '@angular/core';
import { AuthLayoutComponent } from "../auth-layout/auth-layout.component";
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-actions',
  imports: [AuthLayoutComponent, AuthLayoutComponent, RouterLink],
  templateUrl: './auth-actions.component.html',
  styleUrl: './auth-actions.component.css'
})
export class AuthActionsComponent {

}
