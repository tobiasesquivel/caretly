import { Routes } from '@angular/router';
import { estaLoggeadoGuard } from '@core/guards/estaLoggeado-guard';

export const routes: Routes = [
    {
        path: "",
        pathMatch: "full",
        redirectTo: "auth"
    },
    {
        path: "auth",
        loadChildren: ()=> import("./features/auth/auth.routes").then( componente => componente.AUTH_ROUTES)
    },
    {
        path: "home",
        //canActivate: [estaLoggeadoGuard],
        loadChildren: ()=> import("./features/home/routes").then( componente => componente.HOME_ROUTES)
    }
];
