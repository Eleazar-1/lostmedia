import { Component, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { LogoComponent } from '../logo/logo.component';
import { AvatarComponent } from '../avatar/avatar.component';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { ItemService } from '../../core/services/item.service';
import { ThemeService } from '../../core/services/theme.service';
import { NotificationBellComponent } from '../notification-bell/notification-bell.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FormsModule, LogoComponent, AvatarComponent, AutocompleteComponent, NotificationBellComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  private readonly auth = inject(AuthService);
  private readonly messages = inject(MessageService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly currentUser = this.auth.currentUser;
  readonly isAuthenticated = this.auth.isAuthenticated;
  readonly unreadCount = this.messages.unreadCount;

  readonly itemSearch = inject(ItemService).suggestionOptions;
  readonly theme = inject(ThemeService);

  /** En login y registro (data.minimalHeader) solo se muestra el logo. */
  readonly minimal = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.isMinimal(this.router.routerState.snapshot.root))
    ),
    // Al cargar la página directamente aún no hay navegación: se decide por la URL para no
    // mostrar el buscador un instante y quitarlo después.
    { initialValue: this.isMinimalPath(window.location.pathname) }
  );

  readonly searchTerm = signal('');
  readonly mobileOpen = signal(false);
  readonly userMenuOpen = signal(false);

  submitSearch(): void {
    const keyword = this.searchTerm().trim();
    this.closeMenus();
    this.router.navigate(['/'], {
      queryParams: keyword ? { keyword } : {}
    });
  }

  private isMinimalPath(path: string): boolean {
    const first = path.split('/')[1] ?? '';
    return this.router.config.some((r) => r.path === first && r.data?.['minimalHeader']);
  }

  private isMinimal(route: ActivatedRouteSnapshot): boolean {
    let r: ActivatedRouteSnapshot | null = route;
    while (r) {
      if (r.data['minimalHeader']) return true;
      r = r.firstChild;
    }
    return false;
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen.update((v) => !v);
  }

  closeMenus(): void {
    this.mobileOpen.set(false);
    this.userMenuOpen.set(false);
  }

  logout(): void {
    this.closeMenus();
    this.auth.logout().subscribe({
      next: () => {
        this.messages.resetUnread();
        this.toast.success('Has cerrado sesión correctamente.');
        this.router.navigate(['/']);
      },
      error: () => {
        this.auth.clearLocalSession();
        this.router.navigate(['/']);
      }
    });
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.userMenuOpen.set(false);
  }
}
