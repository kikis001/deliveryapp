export const environment = {
  production: false,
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
