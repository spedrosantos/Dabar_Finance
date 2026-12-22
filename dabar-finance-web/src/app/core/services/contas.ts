import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Conta {
  id: number;
  usuarioId: number;
  instituicaoId: number | null;
  nome: string;
  tipo: 'BANCO' | 'CARTEIRA';
  agencia: string | null;
  numero: string | null;
  criadaEm: string;
  ativa: boolean;
}

export interface CadastrarConta {
  instituicaoId: number | null;
  nome: string;
  tipo: 'BANCO' | 'CARTEIRA';
  agencia: string | null;
  numero: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class Contas {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/contas`;

  listar() {
    return this.http.get<Conta[]>(this.apiUrl);
  }

  buscarPorId(id: number) {
    return this.http.get<Conta>(`${this.apiUrl}/${id}`);
  }

  cadastrar(dto: CadastrarConta) {
    return this.http.post<Conta>(this.apiUrl, dto);
  }

  consultarSaldo(id: number) {
    return this.http.get<{ saldo: number }>(`${this.apiUrl}/${id}/saldo`);
  }

  consultarSaldoConsolidado() {
    return this.http.get<number>(`${this.apiUrl}/saldo/consolidado`)
  }

  arquivar(id: number) {
    return this.http.patch<void>(`${this.apiUrl}/${id}/arquivar`, {});
  }

  reativar(id: number) {
    return this.http.patch<void>(`${this.apiUrl}/${id}/reativar`, {});
  }

  excluir(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
