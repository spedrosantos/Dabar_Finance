import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-cadastro',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="pagina-cadastro">
      <h1>Criar conta</h1>
      @if (enviado()) {
        <p role="status">Se este e-mail ainda não possui conta, enviamos um link para concluir o cadastro.</p>
      } @else {
        <form (ngSubmit)="enviar()">
          <label for="nome">Nome</label>
          <input id="nome" name="nome" [(ngModel)]="nome" required maxlength="120" />
          <label for="email">E-mail</label>
          <input id="email" name="email" type="email" [(ngModel)]="email" required maxlength="254" />
          <button type="submit" [disabled]="enviando()">{{ enviando() ? 'Enviando...' : 'Enviar link' }}</button>
        </form>
        @if (erro()) { <p role="alert">{{ erro() }}</p> }
      }
      <a routerLink="/login">Voltar ao login</a>
    </main>
  `,
  styles: [`
    .pagina-cadastro { max-width: 420px; margin: 8vh auto; padding: 24px; }
    form { display: grid; gap: 12px; margin-bottom: 20px; }
    input, button { min-height: 44px; padding: 8px 12px; font: inherit; }
  `]
})
export class Cadastro {
  private readonly auth = inject(Auth);
  nome = '';
  email = '';
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly erro = signal('');

  enviar(): void {
    if (this.enviando()) return;
    this.erro.set('');
    this.enviando.set(true);
    this.auth.solicitarCadastro(this.nome, this.email).subscribe({
      next: () => { this.enviado.set(true); this.enviando.set(false); },
      error: () => {
        this.erro.set('Não foi possível enviar o link. Tente novamente mais tarde.');
        this.enviando.set(false);
      }
    });
  }
}
