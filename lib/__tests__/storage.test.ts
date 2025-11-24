import { OrderDatabase } from '../storage/database';
import { ConnectionManager } from '../websocket/connectionManager';
import WebSocket from 'ws';

describe('Storage and WebSocket', () => {
  test('OrderDatabase stores and retrieves orders', () => {
    const db = new OrderDatabase();
    const order: any = {
      orderId: 'test1',
      orderType: 'limit',
      fromToken: 'SOL',
      toToken: 'USDC',
      quantity: 10,
      targetPrice: 100,
      state: 'queued',
      retryCount: 0,
      timestamp: new Date().toISOString(),
      lastUpdate: new Date().toISOString()
    };
    
    db.insert(order);
    const retrieved = db.findById('test1');
    expect(retrieved).toBeDefined();
    expect(retrieved?.orderId).toBe('test1');
  });

  test('ConnectionManager registers and broadcasts to websockets', () => {
    const mgr = new ConnectionManager();
    const messages: string[] = [];
    
    const mockWs: any = {
      readyState: WebSocket.OPEN,
      send: (msg: string) => messages.push(msg)
    };
    
    mgr.register('order1', mockWs);
    mgr.broadcast('order1', { state: 'queued' });
    
    expect(messages.length).toBe(1);
    expect(JSON.parse(messages[0]).state).toBe('queued');
  });

  test('ConnectionManager unregisters connections', () => {
    const mgr = new ConnectionManager();
    const mockWs: any = {
      readyState: WebSocket.OPEN,
      send: jest.fn()
    };
    
    mgr.register('order2', mockWs);
    mgr.unregister('order2');
    mgr.broadcast('order2', { state: 'queued' });
    
    expect(mockWs.send).not.toHaveBeenCalled();
  });
});
