import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';
import { Router } from '@angular/router'
import { catchError, map, of } from 'rxjs';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth)
  const router = inject(Router)

  return auth.verificarSessao().pipe(
    map(() => true),
    catchError(() => of(router.createUrlTree(['/login'])))
  )


};


