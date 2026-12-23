
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Movimentacoes as MovimentacoesService,
  Movimentacao,
  CadastrarMovimentacao
} from '../../core/services/movimentacoes';

import { Contas as ContasService, Conta } from '../../core/services/contas';
import { Categorias as CategoriasService, Categoria } from '../../core/services/categorias';

function dataLocalISO(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${ano}-${mes}-${dia}`;
}

@Component({
  selector: 'app-lancamentos',
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './lancamentos.html',
  styleUrl: './lancamentos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,

})
export class Lancamentos implements OnInit {
  private readonly movimentacoesService = inject(MovimentacoesService);
  private readonly contasService = inject(ContasService);
  private readonly categoriasService = inject(CategoriasService);

  readonly listaMovimentacoes = signal<Movimentacao[]>([]);
  readonly listaContas = signal<Conta[]>([]);
  readonly listaCategorias = signal<Categoria[]>([]);

  readonly carregando = signal(true);
  readonly erro = signal(false);

  readonly filtroTipo = signal<'TODOS' | 'RECEITA' | 'DESPESA' | 'TRANSFERENCIA'>('TODOS');

  readonly movimentacoesPeriodo = computed(() => {
    const inicio = this.dataInicio();
    const fim = this.dataFim();

    return this.listaMovimentacoes().filter(m =>
      (!inicio || m.dataMovimentacao >= inicio) &&
      (!fim || m.dataMovimentacao <= fim)
    );
  });

  readonly receitas = computed(() =>
    this.movimentacoesPeriodo()
      .filter(m => m.tipo === 'RECEITA')
      .reduce((total, m) => total + m.valor, 0)
  );

  readonly despesas = computed(() =>
    this.movimentacoesPeriodo()
      .filter(m => m.tipo === 'DESPESA')
      .reduce((total, m) => total + Math.abs(m.valor), 0)
  );

  readonly saldoPeriodo = computed(() =>
    this.receitas() - this.despesas()
  );

  readonly quantidadeMovimentacoes = computed(() =>
    this.movimentacoesPeriodo().length
  );

  readonly termoBusca = signal('');

  readonly dataInicio = signal(
    dataLocalISO(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  );

  readonly dataFim = signal(
    dataLocalISO(new Date())
  );

  readonly movimentacoesFiltradas = computed(() => {
    const tipo = this.filtroTipo();
    const termo = this.termoBusca().trim().toLocaleLowerCase();
    const inicio = this.dataInicio();
    const fim = this.dataFim();

    return this.movimentacoesPeriodo().filter(m => {
      const correspondeTipo =
        tipo === 'TODOS' ||
        (tipo === 'TRANSFERENCIA' && m.transferenciaId !== null) ||
        m.tipo === tipo;

      const correspondeData =
        (!inicio || m.dataMovimentacao >= inicio) &&
        (!fim || m.dataMovimentacao <= fim);

      const textoBusca = [
        m.descricao,
        m.categoriaNome,
        this.nomeConta(m.contaId),
        m.dataMovimentacao
      ].join(' ').toLocaleLowerCase();

      const correspondeBusca = textoBusca.includes(termo);

      return correspondeTipo && correspondeData && correspondeBusca;
    });
  });

  readonly hojeISO = dataLocalISO(new Date());

  readonly formularioAberto = signal(false);
  readonly salvando = signal(false);
  readonly erroCadastro = signal('');

  readonly contasAtivas = computed(() =>
    this.listaContas().filter(conta => conta.ativa)
  );

  readonly categoriasDisponiveis = computed(() =>
    this.listaCategorias().filter(
      categoria => categoria.tipo === this.tipoLancamento()
    )
  );

  readonly tipoLancamento = signal<'RECEITA' | 'DESPESA'>('DESPESA');

  readonly nomeLancamento = signal('');
  readonly valorLancamento = signal<number | null>(null);
  readonly contaLancamento = signal<number | null>(null);
  readonly categoriaLancamento = signal<number | null>(null);
  readonly dataLancamento = signal(dataLocalISO(new Date()));


  ngOnInit(): void {
    this.carregarMovimentacoes();
    this.carregarContas();
    this.carregarCategorias();
  }

  carregarMovimentacoes(): void {
    this.carregando.set(true);
    this.erro.set(false);

    this.movimentacoesService.listar().subscribe({
      next: movimentacoes => {
        this.listaMovimentacoes.set(movimentacoes);
        this.carregando.set(false);
      },
      error: erro => {
        console.error('Erro ao carregar movimentações:', erro);
        this.erro.set(true);
        this.carregando.set(false);
      }
    });
  }

  carregarContas(): void {
    this.contasService.listar().subscribe({
      next: contas => this.listaContas.set(contas),
      error: erro => console.error('Erro ao carregar contas:', erro)
    });
  }

  carregarCategorias(): void {
    this.categoriasService.listar().subscribe({
      next: categorias => this.listaCategorias.set(categorias),
      error: erro => console.error('Erro ao carregar categorias:', erro)
    });
  }

  nomeConta(id: number): string {
    return this.listaContas().find(c => c.id === id)?.nome ?? 'Conta não identificada';
  }

  abrirFormulario(): void {
    this.erroCadastro.set('');
    this.formularioAberto.set(true);
  }

  fecharFormulario(): void {
    this.formularioAberto.set(false);
    this.erroCadastro.set('');
    this.nomeLancamento.set('');
    this.valorLancamento.set(null);
    this.contaLancamento.set(null);
    this.categoriaLancamento.set(null);
    this.tipoLancamento.set('DESPESA');
    this.dataLancamento.set(dataLocalISO(new Date()));
  }

  salvarMovimentacao(): void {
    this.erroCadastro.set('');

    const nome = this.nomeLancamento().trim();
    const valor = this.valorLancamento();
    const contaId = this.contaLancamento();
    const categoriaId = this.categoriaLancamento();

    if (!nome || !valor || valor <= 0 || !contaId || !categoriaId) {
      this.erroCadastro.set('Preencha todos os campos corretamente.');
      return;
    }

    const dto: CadastrarMovimentacao = {
      contaId,
      categoriaId,
      descricao: nome,
      valor: this.tipoLancamento() === 'DESPESA' ? -valor : valor,
      tipo: this.tipoLancamento(),
      dataMovimentacao: this.dataLancamento()
    };

    this.salvando.set(true);

    this.movimentacoesService.cadastrar(dto).subscribe({
      next: () => {
        this.salvando.set(false);
        this.fecharFormulario();
        this.carregarMovimentacoes();
        this.carregarContas();
      },
      error: erro => {
        console.error('Erro ao cadastrar movimentação:', erro);

        this.erroCadastro.set(
          erro.error?.message ||
          erro.error ||
          'Não foi possível cadastrar o lançamento.'
        );

        this.salvando.set(false);
      }
    });
  }
}
