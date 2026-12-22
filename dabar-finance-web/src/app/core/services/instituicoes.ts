import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Instituicao {
  id: number;
  nome: string;
  compe: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class Instituicoes {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/instituicoes`;

  listar() {
    return this.http.get<Instituicao[]>(this.apiUrl);
  }

  buscarPorId(id: number) {
    return this.http.get<Instituicao>(`${this.apiUrl}/${id}`);
  }
}
