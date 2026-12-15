import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';


@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/Auth/Login`;


  verificarSessao() {
    return this.http.get<void>(`${environment.apiBaseUrl}/Usuarios/me`);
  }
  logout() {
    return this.http.post<void>(`${environment.apiBaseUrl}/Auth/Logout`, {});
  }

  login(email: string, senha: string) {
    const credenciais = {
      email,
      senha
    };


    return this.http.post<void>(this.apiUrl, credenciais)
  }
}



