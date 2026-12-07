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

  constructor(
    private auth: Auth,
    private router: Router
  ) { }

  entrar(): void {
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
        console.log(erro);
      }
    })
  }
};



