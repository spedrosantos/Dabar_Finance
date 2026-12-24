
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface Movimentacao {
  id: number;
  contaId: number;
  valor: number;
  tipo: 'RECEITA' | 'DESPESA' | 'TRANSFERENCIA_ENTRADA' | 'TRANSFERENCIA_SAIDA';
  descricao: string;
  criadaEm: string;
  dataMovimentacao: string;
  transferenciaId: string | null;
  categoriaId: number | null;
  categoriaNome: string;
}

export interface CadastrarMovimentacao {
  contaId: number;
  valor: number;
  tipo: 'RECEITA' | 'DESPESA';
  descricao: string;
  dataMovimentacao: string;
  categoriaId: number;
}

export interface Transferir {
  contaOrigemId: number;
  contaDestinoId: number;
  valor: number;
}

@Injectable({
  providedIn: 'root',
})
export class Movimentacoes {
  constructor(private http: HttpClient) { }

  private readonly apiUrl = `${environment.apiBaseUrl}/movimentacoes`;
  private readonly transferenciasUrl = `${environment.apiBaseUrl}/transferencias`;

  listar() {
    return this.http.get<Movimentacao[]>(this.apiUrl);
  }

  buscarPorId(id: number) {
    return this.http.get<Movimentacao>(`${this.apiUrl}/${id}`);
  }

  cadastrar(dto: CadastrarMovimentacao, chave: string) {
    return this.http.post<Movimentacao>(this.apiUrl, dto, {
      headers: { 'Idempotency-Key': chave }
    });
  }

  transferir(dto: Transferir, chave: string) {
    return this.http.post(this.transferenciasUrl, dto, {
      headers: { 'Idempotency-Key': chave },
      responseType: 'text'
    });
  }
}
