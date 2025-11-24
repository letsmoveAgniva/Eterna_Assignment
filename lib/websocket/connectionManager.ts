import WebSocket from 'ws';
import { LimitOrder } from '../types/order.types';

export class ConnectionManager {
  private connections: Map<string, WebSocket>;

  constructor() {
    this.connections = new Map();
  }

  register(orderId: string, ws: WebSocket): void {
    this.connections.set(orderId, ws);
  }

  unregister(orderId: string): void {
    this.connections.delete(orderId);
  }

  broadcast(orderId: string, data: Partial<LimitOrder> | { state: string }): void {
    const ws = this.connections.get(orderId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }
}
