import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXsrfConfiguration } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Auth } from './auth';

describe('Auth', () => {
  let service: Auth;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' })),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtém CSRF antes do login e renova após autenticar', () => {
    document.cookie = 'XSRF-TOKEN=token-de-teste; path=/';
    service.login('teste@dabar.com', 'senha').subscribe();
    http.expectOne('/api/Auth/csrf').flush(null);
    const login = http.expectOne('/api/Auth/Login');
    expect(login.request.method).toBe('POST');
    expect(login.request.headers.get('X-XSRF-TOKEN')).toBe('token-de-teste');
    login.flush(null);
    http.expectOne('/api/Auth/csrf').flush(null);
    document.cookie = 'XSRF-TOKEN=; max-age=0; path=/';
  });

  it('renova CSRF antes do logout', () => {
    sessionStorage.setItem('dabar-operacao-pendente-7', 'operacao-de-teste');
    sessionStorage.setItem('chave-de-outro-recurso', 'preservar');
    service.logout().subscribe();
    http.expectOne('/api/Auth/csrf').flush(null);
    const logout = http.expectOne('/api/Auth/Logout');
    expect(logout.request.method).toBe('POST');
    logout.flush(null);
    expect(sessionStorage.getItem('dabar-operacao-pendente-7')).toBeNull();
    expect(sessionStorage.getItem('chave-de-outro-recurso')).toBe('preservar');
    sessionStorage.removeItem('chave-de-outro-recurso');
  });

  it('renova CSRF ao restaurar uma sessão', () => {
    service.verificarSessao().subscribe();
    http.expectOne('/api/Usuarios/me').flush({ id: 1 });
    http.expectOne('/api/Auth/csrf').flush(null);
  });
});
