import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../../core/services/auth';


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

  constructor(private auth: Auth) {}
  
  entrar(): void {
    this.auth.login(this.email, this.senha).subscribe({
      next: (resposta) => {
        this.auth.salvarToken(resposta.token)
      },
      error: (erro) => {
        console.log(erro);
      }
    })
  }
};



