import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Contas as ContasService, Conta, CadastrarConta } from '../../core/services/contas';
import { CurrencyPipe } from '@angular/common';
import { Instituicoes as InstituicoesService, Instituicao } from '../../core/services/instituicoes';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-contas',
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './contas.html',
  styleUrl: './contas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class Contas implements OnInit {
  private readonly contasService = inject(ContasService);
  readonly listaContas = signal<Conta[]>([]);
  readonly saldoConsolidado = signal<number | null>(null);
  readonly erroSaldo = signal(false);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  readonly formularioAberto = signal(false);
  private readonly instituicoesService = inject(InstituicoesService);
  readonly listaInstituicoes = signal<Instituicao[]>([]);
  readonly salvando = signal(false);
  readonly erroCadastro = signal('');

  nomeConta = '';
  tipoConta: 'BANCO' | 'CARTEIRA' = 'BANCO';
  instituicaoId: number | null = null;
  agencia = '';
  numero = '';

  abrirFormulario(): void {
    this.formularioAberto.set(true);
  }

  fecharFormulario(): void {
    this.formularioAberto.set(false);
    this.limparFormulario();
  }

  salvarConta(): void {
    this.erroCadastro.set('');

    if (!this.nomeConta.trim()) {
      this.erroCadastro.set('Informe o nome da conta.');
      return;
    }

    if (
      this.tipoConta === 'BANCO' &&
      (
        this.instituicaoId === null ||
        !this.agencia.trim() ||
        !this.numero.trim()
      )
    ) {
      this.erroCadastro.set('Preencha todos os dados bancários.');
      return;
    }

    const dto: CadastrarConta = {
      nome: this.nomeConta.trim(),
      tipo: this.tipoConta,
      instituicaoId: this.tipoConta === 'BANCO' ? this.instituicaoId : null,
      agencia: this.tipoConta === 'BANCO' ? this.agencia.trim() : null,
      numero: this.tipoConta === 'BANCO' ? this.numero.trim() : null
    };

    this.salvando.set(true);

    this.contasService.cadastrar(dto).subscribe({
      next: () => {
        this.salvando.set(false);
        this.fecharFormulario();
        this.carregarContas();
        this.atualizarSaldoConsolidado();
      },
      error: (erro) => {
        console.error('Erro ao cadastrar conta:', erro);
        this.erroCadastro.set('Não foi possível cadastrar a conta.');
        this.salvando.set(false);
      }
    });
  }

  carregarContas(): void {
    this.carregando.set(true);
    this.erro.set(false);

    this.contasService.listar().subscribe({
      next: (contas) => {
        this.listaContas.set(contas);
        this.carregando.set(false);
      },
      error: (erro) => {
        console.error('Erro ao carregar contas:', erro);
        this.erro.set(true);
        this.carregando.set(false);
      }
    });
  }

  atualizarSaldoConsolidado(): void {
    this.contasService.consultarSaldoConsolidado().subscribe({
      next: (saldo) => {
        this.saldoConsolidado.set(saldo);
        this.erroSaldo.set(false);
      },
      error: (erro) => {
        console.error('Erro ao atualizar saldo:', erro);
        this.erroSaldo.set(true);
      }
    });
  }

  limparFormulario(): void {
    this.nomeConta = '';
    this.tipoConta = 'BANCO';
    this.instituicaoId = null;
    this.agencia = '';
    this.numero = '';
    this.erroCadastro.set('');
  }

  ngOnInit(): void {
    this.contasService.listar().subscribe({
      next: (contas) => {
        this.listaContas.set(contas);
        this.carregando.set(false);
      },
      error: (erro) => {
        console.error('Erro ao carregar contas:', erro);
        this.erro.set(true);
        this.carregando.set(false);
      }
    });

    this.contasService.consultarSaldoConsolidado().subscribe({
      next: (saldo) => {
        this.saldoConsolidado.set(saldo);
      },
      error: (erro) => {
        console.error('Erro ao carregar saldo consolidado:', erro);
        this.erroSaldo.set(true);
      }
    });

    this.instituicoesService.listar().subscribe({
      next: (instituicoes) => {
        this.listaInstituicoes.set(instituicoes);
      },
      error: (erro) => {
        console.error('Erro ao carregar instituições:', erro);
      }
    });
  }

}
