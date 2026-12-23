import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect,
  viewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Contas, Conta } from '../../core/services/contas';
import { forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Movimentacoes, Movimentacao } from '../../core/services/movimentacoes';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, OnDestroy {

  private readonly contasService = inject(Contas);

  readonly saldoTotal = signal(0);
  readonly carregandoSaldo = signal(true);
  readonly erroSaldo = signal(false);
  private readonly movimentacoesService = inject(Movimentacoes);
  private graficoEvolucao?: Chart;
  private graficoCategorias?: Chart;
  readonly listaMovimentacoes = signal<Movimentacao[]>([]);
  readonly carregandoMovimentacoes = signal(true);
  readonly erroMovimentacoes = signal(false);
  readonly periodoSelecionado = signal(
    `${new Date().getFullYear()}-${String(
      new Date().getMonth() + 1
    ).padStart(2, '0')}`
  );

  readonly movimentacoesMes = computed(() =>
    this.listaMovimentacoes().filter(m =>
      m.dataMovimentacao.startsWith(this.periodoSelecionado())
    )
  );

  readonly receitas = computed(() =>
    this.movimentacoesMes()
      .filter(m => m.tipo === 'RECEITA')
      .reduce((total, m) => total + m.valor, 0)
  );

  readonly despesas = computed(() =>
    this.movimentacoesMes()
      .filter(m => m.tipo === 'DESPESA')
      .reduce((total, m) => total + Math.abs(m.valor), 0)
  );

  readonly saldoMes = computed(() =>
    this.receitas() - this.despesas()
  );
  readonly ultimasMovimentacoes = computed(() =>
    [...this.listaMovimentacoes()]
      .sort((a, b) =>
        b.dataMovimentacao.localeCompare(a.dataMovimentacao) ||
        b.id - a.id
      )
      .slice(0, 5)
  );
  readonly contasComSaldo = signal<(Conta & {
    saldo: number | null
  })[]>([]);

  readonly carregandoContas = signal(true);
  readonly erroContas = signal(false);

  readonly canvasEvolucao =
    viewChild<ElementRef<HTMLCanvasElement>>('canvasEvolucao');

  readonly canvasCategorias =
    viewChild<ElementRef<HTMLCanvasElement>>('canvasCategorias');

  constructor() {
    effect(() => {
      const canvas = this.canvasEvolucao();
      const dados = this.evolucaoFinanceira();

      if (canvas) {
        this.criarGraficoEvolucao(canvas.nativeElement, dados);
      }
    });

    effect(() => {
      const canvas = this.canvasCategorias();
      const dados = this.despesasPorCategoria();

      if (canvas) {
        this.criarGraficoCategorias(canvas.nativeElement, dados);
      }
    });
  }

  private criarGraficoEvolucao(
    canvas: HTMLCanvasElement,
    dados: ReturnType<typeof this.evolucaoFinanceira>
  ): void {
    this.graficoEvolucao?.destroy();

    this.graficoEvolucao = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: dados.map(d => d.mes),
        datasets: [
          {
            label: 'Receitas',
            data: dados.map(d => d.receitas),
            backgroundColor: '#16834d',
            borderRadius: 5,
            maxBarThickness: 28
          },
          {
            label: 'Despesas',
            data: dados.map(d => d.despesas),
            backgroundColor: '#b43c35',
            borderRadius: 5,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: '#eeeae2'
            },
            ticks: {
              callback: valor =>
                Number(valor).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                })
            }
          }
        }
      }
    });
  }

  private criarGraficoCategorias(
    canvas: HTMLCanvasElement,
    dados: ReturnType<typeof this.despesasPorCategoria>
  ): void {
    this.graficoCategorias?.destroy();

    this.graficoCategorias = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: dados.map(d => d.nome),
        datasets: [
          {
            data: dados.map(d => d.valor),
            backgroundColor: [
              '#0d2b4e',
              '#c8922a',
              '#527ca5',
              '#16834d',
              '#b43c35',
              '#758398',
              '#8b681f',
              '#9aa4b2'
            ],
            borderWidth: 2,
            borderColor: '#ffffff',
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 16
            }
          }
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.graficoEvolucao?.destroy();
    this.graficoCategorias?.destroy();
  }

  readonly despesasPorCategoria = computed(() => {
    const categorias = new Map<string, number>();

    this.movimentacoesMes()
      .filter(m => m.tipo === 'DESPESA')
      .forEach(m => {
        const categoria = m.categoriaNome || 'Sem categoria';
        const valorAtual = categorias.get(categoria) || 0;

        categorias.set(
          categoria,
          valorAtual + Math.abs(m.valor)
        );
      });

    return Array.from(categorias, ([nome, valor]) => ({
      nome,
      valor,
      percentual: this.despesas() > 0
        ? (valor / this.despesas()) * 100
        : 0
    })).sort((a, b) => b.valor - a.valor);
  });

  ngOnInit(): void {
    this.carregarSaldo();
    this.carregarMovimentacoes();
    this.carregarContas();
  }

  carregarSaldo(): void {
    this.carregandoSaldo.set(true);
    this.erroSaldo.set(false);

    this.contasService.consultarSaldoConsolidado().subscribe({
      next: saldo => {
        this.saldoTotal.set(saldo);
        this.carregandoSaldo.set(false);
      },
      error: () => {
        this.erroSaldo.set(true);
        this.carregandoSaldo.set(false);
      }
    });
  }
  carregarMovimentacoes(): void {
    this.carregandoMovimentacoes.set(true);
    this.erroMovimentacoes.set(false);

    this.movimentacoesService.listar().subscribe({
      next: movimentacoes => {
        this.listaMovimentacoes.set(movimentacoes);
        this.carregandoMovimentacoes.set(false);
      },
      error: () => {
        this.erroMovimentacoes.set(true);
        this.carregandoMovimentacoes.set(false);
      }
    });
  }

  readonly evolucaoFinanceira = computed(() => {
    const [ano, mes] = this.periodoSelecionado()
      .split('-')
      .map(Number);

    const hoje = new Date(ano, mes - 1, 1);

    return Array.from({ length: 6 }, (_, indice) => {
      const data = new Date(
        hoje.getFullYear(),
        hoje.getMonth() - 5 + indice,
        1
      );

      const referencia = `${data.getFullYear()}-${String(
        data.getMonth() + 1
      ).padStart(2, '0')}`;

      const movimentacoes = this.listaMovimentacoes().filter(m =>
        m.dataMovimentacao.startsWith(referencia)
      );

      const receitas = movimentacoes
        .filter(m => m.tipo === 'RECEITA')
        .reduce((total, m) => total + m.valor, 0);

      const despesas = movimentacoes
        .filter(m => m.tipo === 'DESPESA')
        .reduce((total, m) => total + Math.abs(m.valor), 0);

      return {
        mes: data.toLocaleDateString('pt-BR', { month: 'short' }),
        receitas,
        despesas,
        saldo: receitas - despesas
      };
    });
  });
  carregarContas(): void {
    this.carregandoContas.set(true);
    this.erroContas.set(false);

    this.contasService.listar().subscribe({
      next: contas => {
        const contasAtivas = contas.filter(c => c.ativa);

        if (contasAtivas.length === 0) {
          this.contasComSaldo.set([]);
          this.carregandoContas.set(false);
          return;
        }

        const consultas = contasAtivas.map(conta =>
          this.contasService.consultarSaldo(conta.id).pipe(
            map(resposta => ({
              ...conta,
              saldo: resposta.saldo
            })),
            catchError(() => of({
              ...conta,
              saldo: null
            }))
          )
        );

        forkJoin(consultas).subscribe({
          next: resultado => {
            this.contasComSaldo.set(resultado);
            this.carregandoContas.set(false);
          }
        });
      },
      error: () => {
        this.erroContas.set(true);
        this.carregandoContas.set(false);
      }
    });
  }

 alterarMes(mes: string): void {
  this.periodoSelecionado.set(
    `${this.anoSelecionado()}-${mes}`
  );
}

alterarAno(ano: string): void {
  this.periodoSelecionado.set(
    `${ano}-${this.mesSelecionado()}`
  );
}

  readonly meses = [
    { valor: '01', nome: 'Janeiro' },
    { valor: '02', nome: 'Fevereiro' },
    { valor: '03', nome: 'Março' },
    { valor: '04', nome: 'Abril' },
    { valor: '05', nome: 'Maio' },
    { valor: '06', nome: 'Junho' },
    { valor: '07', nome: 'Julho' },
    { valor: '08', nome: 'Agosto' },
    { valor: '09', nome: 'Setembro' },
    { valor: '10', nome: 'Outubro' },
    { valor: '11', nome: 'Novembro' },
    { valor: '12', nome: 'Dezembro' }
  ];

  readonly anos = computed(() => {
    const anoAtual = new Date().getFullYear();

    const primeiroAno = Math.min(
      anoAtual,
      ...this.listaMovimentacoes().map(m =>
        Number(m.dataMovimentacao.substring(0, 4))
      )
    );

    return Array.from(
      { length: anoAtual - primeiroAno + 1 },
      (_, indice) => anoAtual - indice
    );
  });

  readonly mesSelecionado = computed(() =>
    this.periodoSelecionado().split('-')[1]
  );

  readonly anoSelecionado = computed(() =>
    this.periodoSelecionado().split('-')[0]
  );
}