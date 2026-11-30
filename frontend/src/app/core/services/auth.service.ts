import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordPayload,
  CurrentUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload
} from '../models/user.model';
import { ApiMessage } from '../models/common.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}`;

  private readonly _currentUser = signal<CurrentUser | null>(null);
  private readonly _sessionChecked = signal(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly sessionChecked = this._sessionChecked.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  /** Comprueba si hay una sesión activa al arrancar la aplicación. */
  loadSession(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.base}/auth/me`).pipe(
      tap({
        next: (user) => {
          this._currentUser.set(user);
          this._sessionChecked.set(true);
        },
        error: () => {
          this._currentUser.set(null);
          this._sessionChecked.set(true);
        }
      })
    );
  }

  login(payload: LoginPayload): Observable<CurrentUser> {
    return this.http.post<CurrentUser>(`${this.base}/auth/login`, payload).pipe(
      tap((user) => this._currentUser.set(user))
    );
  }

  register(payload: RegisterPayload): Observable<CurrentUser> {
    return this.http.post<CurrentUser>(`${this.base}/auth/register`, payload).pipe(
      tap((user) => this._currentUser.set(user))
    );
  }

  refresh(): Observable<CurrentUser> {
    return this.http.post<CurrentUser>(`${this.base}/auth/refresh`, {}).pipe(
      tap((user) => this._currentUser.set(user))
    );
  }

  logout(): Observable<ApiMessage> {
    return this.http.post<ApiMessage>(`${this.base}/auth/logout`, {}).pipe(
      tap(() => this._currentUser.set(null))
    );
  }

  updateProfile(payload: UpdateProfilePayload): Observable<CurrentUser> {
    return this.http.put<CurrentUser>(`${this.base}/users/me`, payload).pipe(
      tap((user) => this._currentUser.set(user))
    );
  }

  changePassword(payload: ChangePasswordPayload): Observable<ApiMessage> {
    return this.http.post<ApiMessage>(`${this.base}/users/me/password`, payload);
  }

  updateAvatar(file: File): Observable<CurrentUser> {
    const form = new FormData();
    form.append('avatar', file);
    return this.http.post<CurrentUser>(`${this.base}/users/me/avatar`, form).pipe(
      tap((user) => this._currentUser.set(user))
    );
  }

  deleteAccount(password: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/users/me`, {
      params: { password }
    }).pipe(tap(() => this._currentUser.set(null)));
  }

  /** Limpia el estado local sin llamar al backend (p. ej. tras un 401 irrecuperable). */
  clearLocalSession(): void {
    this._currentUser.set(null);
  }
}
