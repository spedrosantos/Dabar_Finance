import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

interface LoginResponse {
  token: string,

}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/Auth/Login`;

  private token = "";

  private tokenExpirado(): boolean {
   

    try {
      const token = this.token
      const partes = token.split('.')
      const payload = partes[1]
      const base64 = payload
        .replaceAll("-", "+")
        .replaceAll("_", "/");
      const decodificado = atob(base64);
      const dados = JSON.parse(decodificado);

      if (typeof dados.exp != 'number') {
        return true
      }

      const agora = Date.now() / 1000
      return dados.exp <= agora;

    } catch {
      return true

    }


  }

  salvarToken(token: string): void {
    this.token = token;
  }

  obterToken(): string {
    return this.token;
  }

  estaAutenticado(): boolean {
    const autenticado = this.token !== "";

    return autenticado && !this.tokenExpirado()
  }

  logout(): void {
    this.token = ""
  }

  login(email: string, senha: string) {
    const credenciais = {
      email,
      senha
    };

    return this.http.post<LoginResponse>(this.apiUrl, credenciais)
  }
}



