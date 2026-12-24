import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { catchError, switchMap, tap, throwError } from 'rxjs';


@Injectable({
  providedIn: 'root',
})
export class Auth {
  constructor(private http: HttpClient) { }
  private readonly apiUrl = `${environment.apiBaseUrl}/Auth/Login`;


  verificarSessao() {
    return this.http.get<void>(`${environment.apiBaseUrl}/Usuarios/me`).pipe(
      switchMap(() => this.gerarCsrf())
    );
  }
  logout() {
    return this.gerarCsrf().pipe(
      switchMap(() => this.http.post<void>(`${environment.apiBaseUrl}/Auth/Logout`, {})),
      tap(() => this.limparOperacoesPendentes()),
      catchError(erro => {
        if (erro.status === 401) this.limparOperacoesPendentes();
        return throwError(() => erro);
      })
    );
  }

  private limparOperacoesPendentes(): void {
    for (const chave of Object.keys(sessionStorage)) {
      if (chave.startsWith('dabar-operacao-pendente-')) sessionStorage.removeItem(chave);
    }
  }

  gerarCsrf() {
    return this.http.get<void>(`${environment.apiBaseUrl}/Auth/csrf`);
  }

  solicitarCadastro(nome: string, email: string) {
    return this.gerarCsrf().pipe(
      switchMap(() => this.http.post<{ mensagem: string }>(
        `${environment.apiBaseUrl}/Usuarios`, { nome, email }))
    );
  }

  confirmarCadastro(token: string, senha: string) {
    return this.gerarCsrf().pipe(
      switchMap(() => this.http.post<void>(
        `${environment.apiBaseUrl}/Usuarios/confirmar-cadastro`, { token, senha }))
    );
  }


  login(email: string, senha: string) {
    const credenciais = {
      email,
      senha
    };
    return this.gerarCsrf().pipe(
      switchMap(() =>
        this.http.post<void>(this.apiUrl, credenciais).pipe(
          switchMap(() => this.gerarCsrf())
        )
      )
    );
  }
}



