import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
    title: 'LostMedia · Objetos encontrados'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
    title: 'Iniciar sesión · LostMedia',
    // Cabecera reducida: solo el logo, sin buscador ni menú
    data: { minimalHeader: true }
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
    title: 'Crear cuenta · LostMedia',
    data: { minimalHeader: true }
  },
  {
    path: 'items/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/item-form/item-form.component').then((m) => m.ItemFormComponent),
    title: 'Publicar objeto · LostMedia'
  },
  {
    path: 'items/:id/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/item-form/item-form.component').then((m) => m.ItemFormComponent),
    title: 'Editar publicación · LostMedia'
  },
  {
    path: 'items/:id',
    loadComponent: () =>
      import('./features/item-detail/item-detail.component').then((m) => m.ItemDetailComponent),
    title: 'Detalle del objeto · LostMedia'
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then((m) => m.ProfileComponent),
    title: 'Mi perfil · LostMedia'
  },
  {
    path: 'users/:id',
    loadComponent: () =>
      import('./features/profile/public-profile.component').then((m) => m.PublicProfileComponent),
    title: 'Perfil · LostMedia'
  },
  {
    path: 'messages',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/messages/messages.component').then((m) => m.MessagesComponent),
    title: 'Mensajes · LostMedia'
  },
  {
    path: 'messages/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/messages/messages.component').then((m) => m.MessagesComponent),
    title: 'Mensajes · LostMedia'
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Página no encontrada · LostMedia'
  }
];
