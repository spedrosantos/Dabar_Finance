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

  
  login(email: string, senha: string) {
    const credenciais = {
      email,
      senha
    };

    return this.http.post<LoginResponse>(this.apiUrl, credenciais)
  }
}



