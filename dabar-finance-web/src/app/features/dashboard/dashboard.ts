import { Component, OnInit } from '@angular/core';
import { Usuario } from '../../core/services/usuario';


@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  constructor(private usuario: Usuario) { }

  ngOnInit(): void {
    this.usuario.obterMeuPerfil().subscribe({
      next: (resposta) => {
      },
      error: (erro) => {
        console.log(erro)
      }
    })
  }
} 
