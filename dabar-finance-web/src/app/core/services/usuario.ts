import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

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

  private readonly apiUrl = `${environment.apiBaseUrl}/Usuarios`;

  obterMeuPerfil() {
    return this.http.get<UsuarioResponse>(`${this.apiUrl}/me`);
  }


}
