import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Router } from '@angular/router';
import { finalize, timeout } from 'rxjs';

const CHAVE_BLOQUEIO_LOGIN = 'dabar.login.bloqueadoAte';

@Component({
  selector: 'app-login',
  imports: [NgOptimizedImage, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',

})
export class Login {
  email: string = "";
  senha: string = "";
  carregando = signal(false);
  senhaVisivel = signal(false);
  loginBloqueado = signal(false);
  mensagemErro = signal('')
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private auth: Auth,
    private router: Router
  ) {
    const bloqueadoAte = Number(sessionStorage.getItem(CHAVE_BLOQUEIO_LOGIN));
    if (bloqueadoAte > Date.now()) {
      this.bloquearLoginAte(bloqueadoAte);
    }
  }

  entrar(): void {
    if (this.carregando() || this.loginBloqueado()) {
      return;
    }

    this.mensagemErro.set('')
    this.carregando.set(true)
    this.auth.login(this.email, this.senha).pipe(
      timeout(3000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.carregando.set(false)
      })
    ).subscribe({
      next: (resposta) => {
        this.auth.salvarToken(resposta.token)
        this.router.navigate(['/dashboard']);
      },
      error: (erro) => {
        if (erro.status === 401) {
          this.mensagemErro.set('E-mail ou senha incorretos.');
        } else if (erro.status === 429) {
          const retryAfter = Number(erro.headers?.get('Retry-After') ?? 60);
          const segundos = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60;
          const bloqueadoAte = Date.now() + segundos * 1000;
          sessionStorage.setItem(CHAVE_BLOQUEIO_LOGIN, String(bloqueadoAte));
          this.bloquearLoginAte(bloqueadoAte);
        } else if (erro.status === 0) {
          this.mensagemErro.set('Não foi possível conectar ao servidor.');
        } else if (erro.name === 'TimeoutError') {
          this.mensagemErro.set('Tempo limite de conexão excedido.');
        } else {
          this.mensagemErro.set('Não foi possível realizar o login. Tente novamente mais tarde.');
        }
      }
    })
  }

  private bloquearLoginAte(bloqueadoAte: number): void {
    this.loginBloqueado.set(true);
    this.mensagemErro.set('Muitas tentativas de login. Aguarde e tente novamente.');

    const timer = setTimeout(() => {
      unregister();
      sessionStorage.removeItem(CHAVE_BLOQUEIO_LOGIN);
      this.loginBloqueado.set(false);
      this.mensagemErro.set('');
    }, Math.max(0, bloqueadoAte - Date.now()));
    const unregister = this.destroyRef.onDestroy(() => clearTimeout(timer));
  }
};



