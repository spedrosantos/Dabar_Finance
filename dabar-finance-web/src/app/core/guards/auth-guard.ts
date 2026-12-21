import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';
import { Router } from '@angular/router'
import { catchError, map, of } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth)
  const router = inject(Router)

  return auth.verificarSessao().pipe(
    map(() => true),
    catchError((erro: HttpErrorResponse) => of(router.createUrlTree(['/login'], {
      queryParams: { motivo: erro.status === 401 ? 'sessao' : erro.status === 403 ? 'acesso' : 'conexao' }
    })))
  )


};


