import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { environment } from './environments/environment';

if (environment.requireHttps && window.location.protocol !== 'https:') {
  document.body.textContent = 'Acesse o Dabar Finance por HTTPS.';
  throw new Error('HTTPS é obrigatório em produção.');
}

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
