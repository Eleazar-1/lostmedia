import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { ItemService } from '../../core/services/item.service';
import { ToastService } from '../../core/services/toast.service';
import { ItemStatus, ItemSummary } from '../../core/models/item.model';
import { Page } from '../../core/models/common.model';
import { apiErrorMessage, apiFieldErrors } from '../../core/utils/api-error';

import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';

type Tab = 'items' | 'recovered' | 'messages' | 'settings';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    DatePipe, ReactiveFormsModule, FormsModule, RouterLink, AvatarComponent, StatusBadgeComponent,
    SpinnerComponent, EmptyStateComponent, PaginationComponent, ConfirmDialogComponent
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly itemService = inject(ItemService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly user = this.auth.currentUser;

  readonly activeTab = signal<Tab>('items');
  readonly loadingItems = signal(false);
  readonly itemsPage = signal<Page<ItemSummary> | null>(null);
  readonly statusFilter = signal<string>('');

  readonly savingProfile = signal(false);
  readonly savingPassword = signal(false);
  readonly serverErrors = signal<Record<string, string>>({});

  readonly deleteItemId = signal<number | null>(null);
  readonly deleteAccountOpen = signal(false);
  deleteAccountPassword = '';

  readonly statusChips = [
    { value: '', label: 'Todas' },
    { value: 'AVAILABLE', label: 'Disponibles' },
    { value: 'IN_RECOVERY', label: 'En recuperación' },
    { value: 'RECOVERED', label: 'Recuperados' },
    { value: 'ARCHIVED', label: 'Archivadas' }
  ];

  readonly statusOptions: { value: ItemStatus; label: string }[] = [
    { value: 'AVAILABLE', label: 'Disponible' },
    { value: 'IN_RECOVERY', label: 'En recuperación' },
    { value: 'RECOVERED', label: 'Recuperado' },
    { value: 'ARCHIVED', label: 'Archivado' }
  ];

  readonly profileForm = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    username: ['', [
      Validators.required, Validators.minLength(3), Validators.maxLength(30),
      Validators.pattern(/^[a-zA-Z0-9_.-]+$/)
    ]],
    bio: ['', [Validators.maxLength(500)]]
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [
      Validators.required, Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    ]]
  });

  ngOnInit(): void {
    const u = this.user();
    if (u) {
      this.profileForm.patchValue({
        displayName: u.displayName,
        username: u.username,
        bio: u.bio ?? ''
      });
    }
    this.loadItems(0);
  }

  setTab(tab: Tab): void {
    this.activeTab.set(tab);
    if (tab === 'items') this.loadItems(0);
    if (tab === 'recovered') this.loadRecovered(0);
  }

  // --------------------------------------------------- Publicaciones
  loadItems(page: number): void {
    this.loadingItems.set(true);
    this.itemService.myItems(this.statusFilter() || null, page).subscribe({
      next: (res) => { this.itemsPage.set(res); this.loadingItems.set(false); },
      error: () => { this.itemsPage.set(null); this.loadingItems.set(false); }
    });
  }

  loadRecovered(page: number): void {
    this.loadingItems.set(true);
    this.itemService.myItems('RECOVERED', page).subscribe({
      next: (res) => { this.itemsPage.set(res); this.loadingItems.set(false); },
      error: () => { this.itemsPage.set(null); this.loadingItems.set(false); }
    });
  }

  filterByStatus(status: string): void {
    this.statusFilter.set(status);
    this.loadItems(0);
  }

  changePage(page: number): void {
    if (this.activeTab() === 'recovered') this.loadRecovered(page);
    else this.loadItems(page);
  }

  changeItemStatus(itemId: number, status: ItemStatus): void {
    this.itemService.updateStatus(itemId, status).subscribe({
      next: () => {
        this.toast.success('Estado actualizado.');
        this.changePage(this.itemsPage()?.page ?? 0);
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudo cambiar el estado'))
    });
  }

  confirmDeleteItem(): void {
    const id = this.deleteItemId();
    if (!id) return;
    this.itemService.delete(id).subscribe({
      next: () => {
        this.deleteItemId.set(null);
        this.toast.success('Publicación eliminada.');
        this.changePage(0);
      },
      error: (err) => {
        this.deleteItemId.set(null);
        this.toast.error(apiErrorMessage(err, 'No se pudo eliminar'));
      }
    });
  }

  // --------------------------------------------------- Configuración
  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    input.value = '';
    this.auth.updateAvatar(file).subscribe({
      next: () => this.toast.success('Foto de perfil actualizada.'),
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudo actualizar la foto'))
    });
  }

  saveProfile(): void {
    this.serverErrors.set({});
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.savingProfile.set(true);
    const value = this.profileForm.getRawValue();
    this.auth.updateProfile({
      displayName: value.displayName,
      username: value.username,
      bio: value.bio || null
    }).subscribe({
      next: () => {
        this.savingProfile.set(false);
        this.toast.success('Perfil actualizado.');
      },
      error: (err) => {
        this.savingProfile.set(false);
        this.serverErrors.set(apiFieldErrors(err));
        this.toast.error(apiErrorMessage(err, 'No se pudo actualizar el perfil'));
      }
    });
  }

  savePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    this.auth.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset();
        this.toast.success('Contraseña actualizada.');
      },
      error: (err) => {
        this.savingPassword.set(false);
        this.toast.error(apiErrorMessage(err, 'No se pudo cambiar la contraseña'));
      }
    });
  }

  confirmDeleteAccount(): void {
    if (!this.deleteAccountPassword) {
      this.toast.error('Introduce tu contraseña para confirmar.');
      return;
    }
    this.auth.deleteAccount(this.deleteAccountPassword).subscribe({
      next: () => {
        this.deleteAccountOpen.set(false);
        this.toast.success('Tu cuenta ha sido eliminada.');
        this.router.navigate(['/']);
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudo eliminar la cuenta'))
    });
  }

  invalid(form: 'profileForm' | 'passwordForm', control: string): boolean {
    const group = this[form] as FormGroup;
    const c = group.get(control);
    return !!c && c.invalid && (c.dirty || c.touched);
  }
}
