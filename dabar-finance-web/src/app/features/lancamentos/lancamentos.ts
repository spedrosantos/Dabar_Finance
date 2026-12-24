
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
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Movimentacoes as MovimentacoesService,
  Movimentacao,
  CadastrarMovimentacao, Transferir
} from '../../core/services/movimentacoes';

import { Contas as ContasService, Conta } from '../../core/services/contas';
import { Categorias as CategoriasService, Categoria } from '../../core/services/categorias';
import { Instituicoes as InstituicoesService, Instituicao } from '../../core/services/instituicoes';
import { Usuario as UsuarioService } from '../../core/services/usuario';

type OperacaoPendente =
  | { chave: string; tipo: 'LANCAMENTO'; dados: CadastrarMovimentacao }
  | { chave: string; tipo: 'TRANSFERENCIA'; dados: Transferir };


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
  private readonly usuarioService = inject(UsuarioService);
  private chaveSessao: string | null = null;
  readonly operacaoPendente = signal<OperacaoPendente | null>(null);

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
    const conta = this.filtroConta();

    const idsContas = new Set(
      this.contasFiltradas().map(c => c.id)
    );

    return this.movimentacoesPeriodo().filter(m => {
      const correspondeTipo =
        tipo === 'TODOS' ||
        (tipo === 'TRANSFERENCIA' && m.transferenciaId !== null) ||
        m.tipo === tipo;

      const correspondeConta =
        conta === null || m.contaId === conta;

      const correspondeInstituicao =
        this.filtroInstituicao() === null ||
        idsContas.has(m.contaId);

      const textoBusca = [
        m.descricao,
        m.categoriaNome,
        this.nomeConta(m.contaId),
        m.dataMovimentacao
      ].join(' ').toLocaleLowerCase();

      const correspondeBusca = textoBusca.includes(termo);

      return correspondeTipo &&
        correspondeConta &&
        correspondeInstituicao &&
        correspondeBusca;

    }).sort((a, b) =>
      b.dataMovimentacao.localeCompare(a.dataMovimentacao) ||
      b.id - a.id
    );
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

  readonly tipoLancamento = signal<
    'RECEITA' | 'DESPESA' | 'TRANSFERENCIA'
  >('DESPESA');

  readonly nomeLancamento = signal('');
  readonly valorLancamento = signal<number | null>(null);
  readonly contaLancamento = signal<number | null>(null);
  readonly categoriaLancamento = signal<number | null>(null);
  readonly dataLancamento = signal(dataLocalISO(new Date()));
  readonly contaDestinoLancamento = signal<number | null>(null);
  readonly filtroConta = signal<number | null>(null);

  readonly contasDestinoDisponiveis = computed(() =>
    this.contasAtivas().filter(
      conta => conta.id !== this.contaLancamento()
    )
  );

  private readonly instituicoesService = inject(InstituicoesService);

  readonly listaInstituicoes = signal<Instituicao[]>([]);
  readonly filtroInstituicao = signal<number | null>(null);
  readonly instituicoesDisponiveis = computed(() =>
    this.listaInstituicoes().filter(instituicao =>
      this.listaContas().some(
        conta => conta.instituicaoId === instituicao.id
      )
    )
  );

  readonly contasFiltradas = computed(() => {
    const instituicao = this.filtroInstituicao();

    return this.listaContas().filter(conta =>
      instituicao === null ||
      conta.instituicaoId === instituicao
    );
  });


  ngOnInit(): void {
    this.usuarioService.obterMeuPerfil().subscribe({
      next: usuario => {
        this.chaveSessao = `dabar-operacao-pendente-${usuario.id}`;
        const salvo = sessionStorage.getItem(this.chaveSessao);
        if (!salvo) return;
        try {
          const pendente = JSON.parse(salvo) as OperacaoPendente;
          if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pendente.chave) ||
            !['LANCAMENTO', 'TRANSFERENCIA'].includes(pendente.tipo)) throw new Error('Operação inválida');
          this.operacaoPendente.set(pendente);
          if (pendente.tipo === 'TRANSFERENCIA') {
            this.tipoLancamento.set('TRANSFERENCIA');
            this.contaLancamento.set(pendente.dados.contaOrigemId);
            this.contaDestinoLancamento.set(pendente.dados.contaDestinoId);
            this.valorLancamento.set(pendente.dados.valor);
          } else {
            this.tipoLancamento.set(pendente.dados.tipo);
            this.contaLancamento.set(pendente.dados.contaId);
            this.categoriaLancamento.set(pendente.dados.categoriaId);
            this.valorLancamento.set(Math.abs(pendente.dados.valor));
            this.nomeLancamento.set(pendente.dados.descricao);
            this.dataLancamento.set(pendente.dados.dataMovimentacao);
          }
          this.formularioAberto.set(true);
        } catch {
          sessionStorage.removeItem(this.chaveSessao);
        }
      }
    });
    this.carregarMovimentacoes();
    this.carregarContas();
    this.carregarCategorias();
    this.carregarInstituicoes();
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
    this.contaDestinoLancamento.set(null);
  }

  descartarOperacaoPendente(): void {
    if (this.salvando()) return;
    this.limparOperacaoPendente();
    this.fecharFormulario();
  }

  private limparOperacaoPendente(): void {
    if (this.chaveSessao) sessionStorage.removeItem(this.chaveSessao);
    this.operacaoPendente.set(null);
  }

  private registrarOperacaoPendente(pendente: OperacaoPendente): void {
    this.operacaoPendente.set(pendente);
    if (this.chaveSessao) sessionStorage.setItem(this.chaveSessao, JSON.stringify(pendente));
  }

  private enviarOperacao(pendente: OperacaoPendente): void {
    if (this.salvando()) return;
    this.salvando.set(true);
    const requisicao: Observable<unknown> = pendente.tipo === 'TRANSFERENCIA'
      ? this.movimentacoesService.transferir(pendente.dados, pendente.chave)
      : this.movimentacoesService.cadastrar(pendente.dados, pendente.chave);
    requisicao.subscribe({
      next: () => {
        this.salvando.set(false);
        this.limparOperacaoPendente();
        this.fecharFormulario();
        this.carregarMovimentacoes();
        this.carregarContas();
      },
      error: (erro: HttpErrorResponse) => {
        this.salvando.set(false);
        this.erroCadastro.set(erro.status === 0
          ? 'Resultado incerto. Tente novamente com a mesma operação.'
          : 'Operação não confirmada. Tente novamente ou descarte a operação pendente.');
      }
    });
  }

  salvarMovimentacao(): void {
    if (this.salvando()) return;
    this.erroCadastro.set('');

    if (!this.chaveSessao) {
      this.erroCadastro.set('Aguarde a identificação do usuário e tente novamente.');
      return;
    }

    if (this.operacaoPendente()) {
      this.enviarOperacao(this.operacaoPendente()!);
      return;
    }

    if (this.tipoLancamento() === 'TRANSFERENCIA') {
      this.salvarTransferencia();
      return;
    }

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
      tipo: this.tipoLancamento() === 'RECEITA' ? 'RECEITA' : 'DESPESA',
      dataMovimentacao: this.dataLancamento()
    };

    const pendente: OperacaoPendente = { chave: crypto.randomUUID(), tipo: 'LANCAMENTO', dados: dto };
    this.registrarOperacaoPendente(pendente);
    this.enviarOperacao(pendente);
  }

  formatarValor(valor: number | null): string {
    return (valor ?? 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  alterarValor(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const numeros = input.value.replace(/\D/g, '');
    const valor = Number(numeros) / 100;

    this.valorLancamento.set(valor);
    input.value = this.formatarValor(valor);
  }

  salvarTransferencia(): void {
    const contaOrigemId = this.contaLancamento();
    const contaDestinoId = this.contaDestinoLancamento();
    const valor = this.valorLancamento();

    if (!contaOrigemId || !contaDestinoId || !valor || valor <= 0) {
      this.erroCadastro.set('Preencha todos os campos corretamente.');
      return;
    }

    if (contaOrigemId === contaDestinoId) {
      this.erroCadastro.set('As contas devem ser diferentes.');
      return;
    }

    const dto: Transferir = {
      contaOrigemId,
      contaDestinoId,
      valor
    };

    const pendente: OperacaoPendente = { chave: crypto.randomUUID(), tipo: 'TRANSFERENCIA', dados: dto };
    this.registrarOperacaoPendente(pendente);
    this.enviarOperacao(pendente);
  }
  carregarInstituicoes(): void {
    this.instituicoesService.listar().subscribe({
      next: instituicoes => this.listaInstituicoes.set(instituicoes),
      error: erro => console.error('Erro ao carregar instituições:', erro)
    });
  }
}
