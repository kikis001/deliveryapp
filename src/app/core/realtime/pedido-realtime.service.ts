import { Injectable, OnDestroy } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import { merge, Observable, Subject, timer } from 'rxjs';
import { filter, map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface EventoPedidoWs {
  pedidoId: number;
  tiendaId: number;
  clienteId: number;
  repartidorId: number | null;
  estadoAnterior: string | null;
  estadoNuevo: string;
  fechaHora: string;
  comentario: string;
}

@Injectable({ providedIn: 'root' })
export class PedidoRealtimeService implements OnDestroy {
  private client: Client | null = null;
  private conectado = false;
  private readonly mensajes$ = new Subject<{ destino: string; payload: EventoPedidoWs }>();
  private readonly suscripciones = new Set<string>();

  escucharCanal(destino: string): Observable<EventoPedidoWs | null> {
    this.asegurarCliente();
    this.suscribirDestino(destino);

    const streamWs$ = this.mensajes$.pipe(
      filter((m) => m.destino === destino),
      map((m) => m.payload),
    );

    const respaldoPolling$ = timer(15000, 15000).pipe(
      filter(() => !this.conectado),
      map(() => null),
    );

    return merge(streamWs$, respaldoPolling$);
  }

  private asegurarCliente(): void {
    if (this.client || typeof window === 'undefined') {
      return;
    }

    this.client = new Client({
      brokerURL: environment.api.wsUrl,
      reconnectDelay: 6000,
      onConnect: () => {
        this.conectado = true;
        for (const dest of this.suscripciones) {
          this.registrarStompSub(dest);
        }
      },
      onWebSocketClose: () => {
        this.conectado = false;
      },
      onStompError: () => {
        this.conectado = false;
      },
    });

    this.client.activate();
  }

  private suscribirDestino(destino: string): void {
    if (this.suscripciones.has(destino)) {
      return;
    }
    this.suscripciones.add(destino);
    if (this.conectado) {
      this.registrarStompSub(destino);
    }
  }

  private registrarStompSub(destino: string): void {
    this.client?.subscribe(destino, (msg: IMessage) => {
      try {
        const payload = JSON.parse(msg.body) as EventoPedidoWs;
        this.mensajes$.next({ destino, payload });
      } catch {
        // Ignorar tramas no válidas
      }
    });
  }

  ngOnDestroy(): void {
    void this.client?.deactivate();
  }
}
