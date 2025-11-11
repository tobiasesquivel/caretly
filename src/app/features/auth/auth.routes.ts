import { Routes } from "@angular/router";

export const AUTH_ROUTES: Routes = [
  {
    path: "",
    loadComponent: () => import("./shared/auth-actions/auth-actions.component").then(componente => componente.AuthActionsComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./login/pages/login-page.component').then(
        (componente) => componente.LoginPageComponent
      ),
    data: { animation: "togglePage" }
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./register/pages/register-page.component').then(
        (componente) => componente.RegisterPageComponent
      ),
  },
];
