import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface LoginResponse {
  token: string,

}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) { }
  private apiUrl: string = 'http://localhost:5000/api/Auth/Login';

  private token = "";

  salvarToken(token: string): void {
    this.token = token;
  }

  obterToken(): string {
    return this.token;
  }

  estaAutenticado(): boolean {
    const autenticado = this.token !== "";

    return autenticado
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



