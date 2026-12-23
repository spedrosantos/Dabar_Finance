
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Usuario } from '../../../core/services/usuario';
import { Auth } from '../../../core/services/auth';

interface ItemMenu {
  item: string;
  rota: string;
  icone: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar implements OnInit {
  private usuarioService = inject(Usuario);
  private authService = inject(Auth);
  private router = inject(Router);

  nomeUsuario = signal<string>('');
  carregando = signal<boolean>(true);
  erro = signal<boolean>(false);
  erroLogout = signal<string>('');

itensMenu: ItemMenu[] = [
  { item: 'Dashboard', rota: '/dashboard', icone: 'layout-dashboard' },
  { item: 'Lançamentos', rota: '/lancamentos', icone: 'arrow-left-right' },
  { item: 'Contas', rota: '/contas', icone: 'wallet' },
  { item: 'Categorias', rota: '/categorias', icone: 'tags' },
];

  sair(): void {
    this.erroLogout.set('');

    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      },
      error: (erro) => {
        if (erro.status === 401) {
          void this.router.navigate(['/login']);
        } else if (erro.status === 403) {
          this.erroLogout.set('Não foi possível sair. Atualize a página e tente novamente.');
        } else if (erro.status === 0) {
          this.erroLogout.set('Sem conexão com o servidor. Tente sair novamente.');
        } else {
          this.erroLogout.set('Não foi possível sair. Tente novamente.');
        }
      }
    });
  }

  ngOnInit(): void {
    this.usuarioService.obterMeuPerfil().subscribe({
      next: (usuario) => {
        this.nomeUsuario.set(usuario.nome);
        this.carregando.set(false);
      },
      error: (erro) => {
        this.carregando.set(false);
        this.erro.set(true);
        console.log(erro);
      }
    });
  }
}
