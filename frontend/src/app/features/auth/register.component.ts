import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { apiErrorMessage, apiFieldErrors } from '../../core/utils/api-error';
import { LogoComponent } from '../../shared/logo/logo.component';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password === confirm ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LogoComponent],
  templateUrl: './register.component.html',
  styleUrl: './auth.scss'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly messages = inject(MessageService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly serverErrors = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group(
    {
      displayName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      username: ['', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_.-]+$/)
      ]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
      ]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordsMatch }
  );

  invalid(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  submit(): void {
    this.serverErrors.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.messages.refreshUnread();
        this.toast.success('¡Cuenta creada! Te damos la bienvenida a LostMedia.');
        this.router.navigateByUrl('/');
      },
      error: (err) => {
        this.loading.set(false);
        const message = apiErrorMessage(err, 'No se pudo crear la cuenta');
        const fieldErrors = apiFieldErrors(err);
        // Un conflicto (409) llega como mensaje general; lo asociamos al campo
        // correcto para que quede fijo bajo él y no solo en un toast que desaparece.
        if (err instanceof HttpErrorResponse && err.status === 409) {
          if (/usuario/i.test(message)) {
            fieldErrors['username'] = message;
          } else {
            fieldErrors['email'] = message;
          }
        }
        this.serverErrors.set(fieldErrors);
        this.toast.error(message);
      }
    });
  }
}
