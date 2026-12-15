import { Component, inject, OnInit, signal } from '@angular/core';
import { Usuario } from '../../../core/services/usuario';
import { Auth } from '../../../core/services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  imports: [],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit {
  private usuarioService = inject(Usuario)
  private authService = inject(Auth)
  private router = inject(Router)


  nomeUsuario = signal<string>('')
  carregando = signal<boolean>(true)
  erro = signal<boolean>(false)

  sair(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login'])
      },
      error: (erro) => {
        console.log(erro);
      }
    });
  }

  ngOnInit(): void {
    this.usuarioService.obterMeuPerfil().subscribe({
      next: (usuario) => {
        this.nomeUsuario.set(usuario.nome)
        this.carregando.set(false)

      },
      error: (erro) => {
        this.carregando.set(false)
        this.erro.set(true)
        console.log(erro)
      }
    })
  }

}
