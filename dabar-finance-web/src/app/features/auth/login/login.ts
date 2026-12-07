import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';


@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',

})
export class Login {
  email: string = "";
  senha: string = "";
  carregando: boolean = false;

  constructor(
    private auth: Auth,
    private router: Router
  ) { }

  entrar(): void {
    this.carregando = true
    this.auth.login(this.email, this.senha).pipe(
      finalize(() => {
        this.carregando = false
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



