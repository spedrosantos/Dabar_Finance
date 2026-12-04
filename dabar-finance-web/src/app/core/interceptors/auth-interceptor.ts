import { HttpInterceptorFn } from '@angular/common/http';
import { Auth } from '../services/auth';
import { inject } from '@angular/core';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject (Auth)
  const token = auth.obterToken()

  if (token === ""){
    return next(req);
  }

  if (!req.url.startsWith("http://localhost:5000/api/")) {
    return next(req)
  }

  const reqAutenticada = req.clone ({
    setHeaders: {
      'Authorization': `Bearer ${token}`
    }
  });

  return next(reqAutenticada);
};
