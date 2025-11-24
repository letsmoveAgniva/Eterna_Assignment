import { createApp } from '../index';
import WebSocket from 'ws';
const fetch = require('node-fetch');

let app: any;
let serverUrl: string;

beforeAll(async () => {
  app = await createApp();
  await app.listen({ port: 0 });
  const addr = app.server.address();
  serverUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await app.close();
});

test('POST creates limit order and WebSocket receives updates', async () => {
  const response = await fetch(`${serverUrl}/api/orders/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      fromToken: 'SOL', 
      toToken: 'USDC', 
      quantity: 10,
      targetPrice: 100
    })
  });

  const body = await response.json();
  expect(body.orderId).toBeTruthy();

  const ws = new WebSocket(serverUrl.replace('http', 'ws') + '/api/orders/execute?orderId=' + body.orderId);

  const updates: any[] = [];
  await new Promise<void>((resolve, reject) => {
    ws.on('message', (msg) => {
      const data = JSON.parse(msg.toString());
      updates.push(data);
      if (data.state === 'success' || data.state === 'error') {
        ws.close();
        resolve();
      }
    });
    setTimeout(() => reject(new Error('timeout')), 12000);
  });

  expect(updates.length).toBeGreaterThanOrEqual(2);
  const final = updates[updates.length - 1];
  expect(['success', 'error']).toContain(final.state);
});
