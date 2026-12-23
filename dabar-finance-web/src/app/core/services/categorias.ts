
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Categoria {
  id: number;
  usuarioId: number;
  nome: string;
  tipo: 'RECEITA' | 'DESPESA';
  criadaEm: string;
}

export interface CategoriaDTO {
  nome: string;
  tipo: 'RECEITA' | 'DESPESA';
}

@Injectable({
  providedIn: 'root',
})
export class Categorias {
  constructor(private http: HttpClient) { }

  private readonly apiUrl = `${environment.apiBaseUrl}/categorias`;

  listar() {
    return this.http.get<Categoria[]>(this.apiUrl);
  }

  buscarPorId(id: number) {
    return this.http.get<Categoria>(`${this.apiUrl}/${id}`);
  }

  cadastrar(dto: CategoriaDTO) {
    return this.http.post<Categoria>(this.apiUrl, dto);
  }

  atualizar(id: number, dto: CategoriaDTO) {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  excluir(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
