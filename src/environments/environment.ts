export const environment = {
  production: true,
  api: {
    baseUrl: '/api/v1',
    wsUrl:
      typeof window !== 'undefined'
        ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
        : '/ws',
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
