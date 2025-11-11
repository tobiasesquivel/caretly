import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { NavBarComponent } from '@shared/components/nav-bar/nav-bar.component';
import { filter, Subscription } from 'rxjs';

@Component({
  selector: 'app-home',
  imports: [NavBarComponent, RouterOutlet],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  mostrarBienvenida: boolean = true;
  private routerSubscription?: Subscription;

  constructor(private router: Router) {}

  ngOnInit() {
    // Verificar si hay una ruta activa al cargar
    this.verificarRutaActiva();

    // Suscribirse a cambios de ruta
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.verificarRutaActiva();
      });
  }

  ngOnDestroy() {
    this.routerSubscription?.unsubscribe();
  }

  private verificarRutaActiva() {
    // Si la URL es exactamente '/home' sin rutas hijas, mostrar bienvenida
    const url = this.router.url;
    this.mostrarBienvenida = url === '/home' || url === '/home/';
  }
}
