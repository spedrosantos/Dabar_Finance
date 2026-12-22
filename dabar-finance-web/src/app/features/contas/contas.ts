import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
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
  readonly contasAtivas = computed(() =>
    this.listaContas().filter(conta => conta.ativa)
  );

  readonly contasArquivadas = computed(() =>
    this.listaContas().filter(conta => !conta.ativa)
  );
  readonly saldoConsolidado = signal<number | null>(null);
  readonly erroSaldo = signal(false);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  readonly formularioAberto = signal(false);
  private readonly instituicoesService = inject(InstituicoesService);
  readonly listaInstituicoes = signal<Instituicao[]>([]);
  readonly salvando = signal(false);
  readonly erroCadastro = signal('');
  readonly processandoContaId = signal<number | null>(null);
  readonly erroAcao = signal('');
  readonly filtroContas = signal<'ATIVAS' | 'ARQUIVADAS'>('ATIVAS');
  readonly saldosContas = signal<Record<number, number | null>>({});
  readonly errosSaldoConta = signal<Record<number, boolean>>({});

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
        this.carregarSaldos(contas);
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

  arquivarConta(conta: Conta): void {
    if (!confirm(`Deseja arquivar a conta "${conta.nome}"?`)) {
      return;
    }

    this.erroAcao.set('');
    this.processandoContaId.set(conta.id);

    this.contasService.arquivar(conta.id).subscribe({
      next: () => {
        this.processandoContaId.set(null);
        this.carregarContas();
      },
      error: (erro) => {
        console.error('Erro ao arquivar conta:', erro);
        this.erroAcao.set('Não foi possível arquivar a conta.');
        this.processandoContaId.set(null);
      }
    });
  }

  reativarConta(conta: Conta): void {
    this.erroAcao.set('');
    this.processandoContaId.set(conta.id);

    this.contasService.reativar(conta.id).subscribe({
      next: () => {
        this.processandoContaId.set(null);
        this.carregarContas();
      },
      error: (erro) => {
        console.error('Erro ao reativar conta:', erro);
        this.erroAcao.set('Não foi possível reativar a conta.');
        this.processandoContaId.set(null);
      }
    });
  }

  excluirConta(conta: Conta): void {
    if (!confirm(`Tem certeza que deseja excluir a conta "${conta.nome}"?`)) {
      return;
    }

    this.erroAcao.set('');
    this.processandoContaId.set(conta.id);

    this.contasService.excluir(conta.id).subscribe({
      next: () => {
        this.processandoContaId.set(null);
        this.carregarContas();
        this.atualizarSaldoConsolidado();
      },
      error: (erro) => {
        console.error('Erro ao excluir conta:', erro);

        if (erro.status === 409) {
          this.erroAcao.set('Esta conta possui movimentações e não pode ser excluída. Arquive-a.');
        } else {
          this.erroAcao.set('Não foi possível excluir a conta.');
        }

        this.processandoContaId.set(null);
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

  nomeInstituicao(id: number | null): string {
    if (id === null) {
      return 'Carteira';
    }

    return this.listaInstituicoes().find(
      instituicao => instituicao.id === id
    )?.nome ?? 'Instituição não identificada';
  }

  carregarSaldos(contas: Conta[]): void {
    contas.forEach(conta => {
      this.saldosContas.update(saldos => ({
        ...saldos,
        [conta.id]: null
      }));

      this.contasService.consultarSaldo(conta.id).subscribe({
        next: (resultado) => {
          this.saldosContas.update(saldos => ({
            ...saldos,
            [conta.id]: resultado.saldo
          }));
        },
        error: (erro) => {
          console.error(`Erro ao carregar saldo da conta ${conta.id}:`, erro);

          this.errosSaldoConta.update(erros => ({
            ...erros,
            [conta.id]: true
          }));
        }
      });
    });
  }

  ngOnInit(): void {
    this.carregarContas();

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
