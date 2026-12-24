import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Movimentacoes } from './movimentacoes';

describe('Idempotência das movimentações', () => {
  let service: Movimentacoes;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(Movimentacoes);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia a chave no lançamento e na transferência', () => {
    const chave = '2fb701d2-6c7d-4e57-9a26-f8451c5a4ad1';
    const lancamento = {
      contaId: 1, categoriaId: 2, valor: 10, tipo: 'RECEITA' as const,
      descricao: 'Receita', dataMovimentacao: '2026-01-01'
    };
    service.cadastrar(lancamento, chave).subscribe();
    const primeira = http.expectOne('/api/movimentacoes');
    expect(primeira.request.headers.get('Idempotency-Key')).toBe(chave);
    primeira.flush({ id: 1 });

    service.transferir({ contaOrigemId: 1, contaDestinoId: 2, valor: 10 }, chave).subscribe();
    const segunda = http.expectOne('/api/transferencias');
    expect(segunda.request.headers.get('Idempotency-Key')).toBe(chave);
    segunda.flush('Transferencia realizada');
  });
});
