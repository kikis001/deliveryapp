export const environment = {
  production: true,
  api: {
    baseUrl: 'http://localhost:8080/api',
    endpoints: {
      autenticacion: {
        registro: '/autenticacion/registro',
        acceso: '/autenticacion/acceso',
      },
    },
  },
} as const;
