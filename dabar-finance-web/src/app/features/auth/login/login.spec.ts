import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { HttpHeaders } from '@angular/common/http';
import { vi } from 'vitest';
import { provideRouter } from '@angular/router';

import { Login } from './login';
import { Auth } from '../../../core/services/auth';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let resposta: Subject<{ token: string }>;

  beforeEach(async () => {
    resposta = new Subject();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: Auth, useValue: { login: () => resposta } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('impede novas requisições até o fim do Retry-After', async () => {
    const tela: HTMLElement = fixture.nativeElement;
    const botao = tela.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const login = vi.spyOn(TestBed.inject(Auth), 'login');

    botao.click();
    await fixture.whenStable();
    expect(botao.disabled).toBe(true);

    resposta.error({ status: 429, headers: new HttpHeaders({ 'Retry-After': '1' }) });
    await fixture.whenStable();
    expect(botao.disabled).toBe(true);
    expect(tela.querySelector('[role="alert"]')?.textContent).toContain('Muitas tentativas');

    component.entrar();
    expect(login).toHaveBeenCalledTimes(1);

    fixture.destroy();
    fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const telaRecarregada: HTMLElement = fixture.nativeElement;
    const botaoRecarregado = telaRecarregada.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(botaoRecarregado.disabled).toBe(true);
    fixture.componentInstance.entrar();
    expect(login).toHaveBeenCalledTimes(1);

    await vi.waitFor(() => expect(botaoRecarregado.disabled).toBe(false), { timeout: 2000 });
  });

  it('mostra e oculta a senha sem enviar o formulário', async () => {
    const tela: HTMLElement = fixture.nativeElement;
    const campo = tela.querySelector<HTMLInputElement>('#senha')!;
    const botao = tela.querySelector<HTMLButtonElement>('.alternar-senha')!;

    expect(campo.type).toBe('password');
    botao.click();
    await fixture.whenStable();
    expect(campo.type).toBe('text');
    expect(botao.getAttribute('aria-label')).toBe('Ocultar senha');
    expect(component.carregando()).toBe(false);

    botao.click();
    await fixture.whenStable();
    expect(campo.type).toBe('password');
  });
});
