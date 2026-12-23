import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { ActivatedRoute, Router } from '@angular/router';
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
  segundosRestantes = signal(0);
  tempoRestante = computed(() => {
    const segundos = this.segundosRestantes();
    return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
  });
  mensagemErro = signal('')
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private auth: Auth,
    private router: Router,
    private route: ActivatedRoute
  ) {
    const motivo = this.route.snapshot.queryParamMap.get('motivo');
    if (motivo === 'sessao') this.mensagemErro.set('Sua sessão expirou. Entre novamente.');
    if (motivo === 'acesso') this.mensagemErro.set('Acesso negado. Entre novamente ou procure suporte.');
    if (motivo === 'conexao') this.mensagemErro.set('Não foi possível verificar sua sessão. Confira a conexão e tente novamente.');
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
     next: () => {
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
        } else if (erro.status === 403) {
          this.mensagemErro.set('Requisição recusada. Atualize a página e tente novamente.');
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

    const atualizarTempo = () => {
      const restante = Math.max(0, Math.ceil((bloqueadoAte - Date.now()) / 1000));
      this.segundosRestantes.set(restante);
      if (restante > 0) return;

      clearInterval(timer);
      unregister();
      sessionStorage.removeItem(CHAVE_BLOQUEIO_LOGIN);
      this.loginBloqueado.set(false);
      this.mensagemErro.set('');
    };
    const timer = setInterval(atualizarTempo, 1000);
    const unregister = this.destroyRef.onDestroy(() => clearInterval(timer));
    atualizarTempo();
  }
};



