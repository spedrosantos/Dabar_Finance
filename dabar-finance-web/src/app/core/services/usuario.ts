import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface UsuarioResponse {
  id: number;
  nome: string;
  email: string;
}

@Injectable({
  providedIn: 'root',
})
export class Usuario {
  constructor(private http: HttpClient) { }

  private apiUrl = 'http://localhost:5000/api/Usuarios';

  obterMeuPerfil() {
    return this.http.get<UsuarioResponse>(`${this.apiUrl}/me`);
  }


}
