/**
 * El backend se publica siempre bajo /api, servido en el mismo origen:
 *  - En desarrollo (ng serve) mediante proxy.conf.json.
 *  - En Docker/producción mediante Nginx (reverse proxy a /api).
 * Por eso no se usa nunca "localhost:8080" directamente desde el navegador.
 */
export const environment = {
  production: false,
  apiUrl: '/api'
};
