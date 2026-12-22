import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Contas as ContasService, Conta } from '../../core/services/contas';

@Component({
  selector: 'app-contas',
  imports: [],
  templateUrl: './contas.html',
  styleUrl: './contas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contas implements OnInit{
  private readonly contasService = inject(ContasService);
  readonly listaContas = signal<Conta[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal(false);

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
  }
}
