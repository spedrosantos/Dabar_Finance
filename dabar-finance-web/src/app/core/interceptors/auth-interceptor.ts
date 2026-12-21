import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router)
const requisicaoLogin = req.url.endsWith('/Auth/Login')  
const requisicaoPerfil = req.url.endsWith('/Usuarios/me')

if (!req.url.startsWith(`${environment.apiBaseUrl}/`)) {
    return next(req);
}

  return next(req).pipe(
    catchError((erro) => {
      if (erro.status === 401 && !requisicaoLogin && !requisicaoPerfil && router.url !== '/login') {
        void router.navigate(['/login'])

      } 

      return throwError(() => erro);
    })
  );
};
