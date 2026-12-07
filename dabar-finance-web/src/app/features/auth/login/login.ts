import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Router } from '@angular/router';
import { finalize, timeout } from 'rxjs';


@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',

})
export class Login {
  email: string = "";
  senha: string = "";
  carregando = signal(false);
  mensagemErro = signal('')

  constructor(
    private auth: Auth,
    private router: Router
  ) { }

  entrar(): void {
    this.mensagemErro.set('')
    this.carregando.set(true)
    this.auth.login(this.email, this.senha).pipe(
      timeout(3000),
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
};



