import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { LogoComponent } from '../logo/logo.component';
import { AvatarComponent } from '../avatar/avatar.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FormsModule, LogoComponent, AvatarComponent],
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
