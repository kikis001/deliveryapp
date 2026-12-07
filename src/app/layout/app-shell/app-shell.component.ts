import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSidenav } from '@angular/material/sidenav';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';

import { TokenStorageService } from '../../core/auth/token-storage.service';
import {
  ETIQUETAS_ROL,
  NAVEGACION_POR_ROL,
} from '../../core/navigation/navigation.config';
import { CartStore } from '../../features/carrito/store/cart.store';
import { MaterialModule } from '../../shared/material/material.module';

@Component({
  selector: 'app-shell',
  imports: [
    MaterialModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly cart = inject(CartStore);

  readonly sesion = this.tokenStorage.obtenerSesion();
  readonly grupos = this.sesion
    ? NAVEGACION_POR_ROL[this.sesion.rol]
    : [];
  readonly etiquetaRol = this.sesion
    ? ETIQUETAS_ROL[this.sesion.rol]
    : '';
  readonly inicial = this.sesion?.email.charAt(0).toUpperCase() ?? 'U';
  readonly tituloPagina = signal('Inicio');

  readonly esMovil = toSignal(
    this.breakpointObserver
      .observe('(max-width: 900px)')
      .pipe(map(({ matches }) => matches)),
    { initialValue: false },
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.actualizarTitulo());

    this.actualizarTitulo();
  }

  cerrarEnMovil(sidenav: MatSidenav): void {
    if (this.esMovil()) {
      void sidenav.close();
    }
  }

  cerrarSesion(): void {
    this.tokenStorage.eliminar();
    void this.router.navigate(['/auth/login']);
  }

  private actualizarTitulo(): void {
    let route = this.router.routerState.snapshot.root;

    while (route.firstChild) {
      route = route.firstChild;
    }

    this.tituloPagina.set(route.title ?? 'Inicio');
  }
}
