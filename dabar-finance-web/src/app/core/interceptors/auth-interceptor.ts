import { HttpInterceptorFn } from '@angular/common/http';
import { Auth } from '../services/auth';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth)
  const router = inject(Router)
  const token = auth.obterToken()

  if (!req.url.startsWith("http://localhost:5000/api/")) {
    return next(req)
  }

  if (!auth.estaAutenticado()) {
    if (token !== '') {
      auth.logout()
      router.navigate(['/login'])
    }
    return next(req);
  }


  const reqAutenticada = req.clone({
    setHeaders: {
      'Authorization': `Bearer ${token}`
    }
  });

  return next(reqAutenticada).pipe(
    catchError((erro) => {
      auth.logout()
      router.navigate(['/login'])

      return throwError(() => erro);
    })
  );
};
