import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { switchMap } from 'rxjs';


@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/Auth/Login`;


  verificarSessao() {
    return this.http.get<void>(`${environment.apiBaseUrl}/Usuarios/me`).pipe(
      switchMap(() => this.gerarCsrf())
    );
  }
  logout() {
    return this.gerarCsrf().pipe(
      switchMap(() => this.http.post<void>(`${environment.apiBaseUrl}/Auth/Logout`, {}))
    );
  }

  gerarCsrf() {
    return this.http.get<void>(`${environment.apiBaseUrl}/Auth/csrf`);
  }


  login(email: string, senha: string) {
    const credenciais = {
      email,
      senha
    };
    return this.gerarCsrf().pipe(
      switchMap(() =>
        this.http.post<void>(this.apiUrl, credenciais).pipe(
          switchMap(() => this.gerarCsrf())
        )
      )
    );
  }
}



