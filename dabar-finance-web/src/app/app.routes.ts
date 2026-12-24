import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Dashboard } from './features/dashboard/dashboard';
import { authGuard } from './core/guards/auth-guard';
import { MainLayout } from './layouts/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'cadastro',
    loadComponent: () => import('./features/auth/cadastro/cadastro').then(m => m.Cadastro),
  },
  {
    path: 'confirmar-cadastro',
    loadComponent: () => import('./features/auth/confirmar-cadastro/confirmar-cadastro')
      .then(m => m.ConfirmarCadastro),
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: Dashboard
      },
      {
        path: 'lancamentos',
        loadComponent: () => import('./features/lancamentos/lancamentos')
          .then(m => m.Lancamentos)
      },
      {
        path: 'contas',
        loadComponent: () => import('./features/contas/contas').then(m => m.Contas)
      },
      {
        path: 'categorias',
        loadComponent: () => import('./features/categorias/categorias').then(m => m.Categorias)
      },
    ]
  }
];
