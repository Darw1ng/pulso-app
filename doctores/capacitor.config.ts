import type { CapacitorConfig } from '@capacitor/cli';
import { resolverUrlPanel, rutaDeRespaldo, urlDeInicio } from './url-panel.cjs';

// La app NO empaqueta el build del frontend: abre Pulso de producción en su WebView (mismo molde
// que la app de Yo Controlo). Así el front queda en el MISMO origen que en el navegador: las ligas
// que arma con `window.location.origin` (reserva en línea, invitaciones) salen bien, no hay que
// tocar CORS, y cada despliegue del front llega a la app sin publicar una versión nueva.
//
// www/ solo trae la pantalla de respaldo "Sin conexión" (server.errorPath).
//
// Desde el 4-dic-2026 el front (app.pulsoapp.com.mx) y la API (api.pulsoapp.com.mx) comparten
// dominio: la cookie que renueva la sesión ya es propia, también en iPhone. Falta comprobarlo en
// un iPhone real. MainActivity sigue permitiendo cookies de terceros en Android; ya no hace falta
// y no estorba. Ver README.
const urlPanel = resolverUrlPanel(process.env.PULSO_URL_PANEL);
const hostPanel = new URL(urlPanel).host;

const config: CapacitorConfig = {
  // PROVISIONAL: el identificador queda fijo para siempre al publicar en las tiendas. Confirmar
  // con Erick antes de la primera subida.
  appId: 'mx.sitirt.pulso',
  appName: 'Pulso',
  webDir: 'www',
  // Turquesa de la marca detrás del WebView: es lo que se ve mientras carga, en vez de un
  // destello blanco.
  backgroundColor: '#0E9498',
  // El front puede saber que corre dentro de la app (para esconder el alta y los planes, que en
  // una app de tienda no deben ofrecerse) leyendo esto del user agent.
  appendUserAgent: 'PulsoApp/doctores',
  server: {
    url: urlDeInicio(urlPanel),
    // Solo el host de Pulso navega DENTRO de la app. Lo demás (el PDF de una receta o un estudio
    // en su URL firmada, Stripe, Google, mailto:, tel:, wa.me) lo abre el teléfono con su
    // navegador o la app que corresponda.
    allowNavigation: [hostPanel],
    androidScheme: 'https',
    cleartext: false,
    errorPath: rutaDeRespaldo(urlPanel),
  },
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    // SystemBars viene en @capacitor/android 8. `native` respeta el viewport del front (que hoy
    // no trae viewport-fit=cover): el WebView queda debajo de la barra de estado. LIGHT = íconos
    // oscuros, porque la barra superior de Pulso es clara.
    SystemBars: {
      insetsHandling: 'native',
      style: 'LIGHT',
    },
    // Entrar con Apple o Google (26-nov-2026, @capgo/capacitor-social-login). El front lo
    // llama por el puente (`frontend/src/lib/cuentaNativa.ts` en Pulso); quien valida el
    // token es el backend. Solo se empaquetan los dos que se usan: el SDK de Facebook NO
    // entra (rastreo ajeno y una declaración de privacidad más en la tienda).
    SocialLogin: {
      providers: { google: true, apple: true, facebook: false, twitter: false },
      logLevel: 1,
    },
  },
};

export default config;
