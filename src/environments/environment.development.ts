export const environment = {
  production: false,
  api: {
    baseUrl: 'http://localhost:8080/api/v1',
    wsUrl: 'ws://localhost:8080/ws',
    endpoints: {
      autenticacion: {
        registro: '/auth/registro',
        acceso: '/auth/acceso',
        verificarCorreo: '/auth/verificar-correo',
        reenviarCodigo: '/auth/reenviar-codigo',
      },
      zona: '/zona',
      archivos: '/archivos',
      tiendas: '/tiendas',
      productos: '/productos',
      empleados: '/empleados',
      direcciones: '/direcciones',
      pedidos: '/pedidos',
      reparto: '/reparto',
      perfil: '/perfil',
      pagos: '/pagos',
    },
  },
} as const;
