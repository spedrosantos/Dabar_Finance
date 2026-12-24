import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-confirmar-cadastro',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="pagina-confirmacao">
      <h1>Concluir cadastro</h1>
      @if (concluido()) {
        <p role="status">Cadastro concluído. Você já pode entrar.</p>
      } @else {
        <form (ngSubmit)="confirmar()">
          <label for="senha">Crie uma senha</label>
          <input id="senha" name="senha" type="password" [(ngModel)]="senha"
                 minlength="8" maxlength="128" required autocomplete="new-password" />
          <label for="repetir">Repita a senha</label>
          <input id="repetir" name="repetir" type="password" [(ngModel)]="repetir"
                 minlength="8" maxlength="128" required autocomplete="new-password" />
          <button type="submit" [disabled]="enviando()">{{ enviando() ? 'Confirmando...' : 'Concluir cadastro' }}</button>
        </form>
        @if (erro()) { <p role="alert">{{ erro() }}</p> }
      }
      <a routerLink="/login">Ir para o login</a>
    </main>
  `,
  styles: [`
    .pagina-confirmacao { max-width: 420px; margin: 8vh auto; padding: 24px; }
    form { display: grid; gap: 12px; margin-bottom: 20px; }
    input, button { min-height: 44px; padding: 8px 12px; font: inherit; }
  `]
})
export class ConfirmarCadastro {
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly token = this.route.snapshot.queryParamMap.get('token');
  senha = '';
  repetir = '';
  readonly enviando = signal(false);
  readonly concluido = signal(false);
  readonly erro = signal('');

  constructor() {
    if (this.token) history.replaceState(history.state, '', '/confirmar-cadastro');
  }

  confirmar(): void {
    if (!this.token || this.senha !== this.repetir) {
      this.erro.set('Confira o link e as senhas informadas.');
      return;
    }
    if (this.enviando()) return;
    this.enviando.set(true);
    this.erro.set('');
    this.auth.confirmarCadastro(this.token, this.senha).subscribe({
      next: () => { this.concluido.set(true); this.enviando.set(false); },
      error: () => {
        this.erro.set('Link inválido, expirado ou conta já existente. Solicite outro link ou faça login.');
        this.enviando.set(false);
      }
    });
  }
}
