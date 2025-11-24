import Fastify from 'fastify';
import fastifyWebsocket from '@fastify/websocket';
import { v4 as uuid } from 'uuid';
import { ConnectionManager } from './websocket/connectionManager';
import { LimitOrder } from './types/order.types';
import { OrderDatabase } from './storage/database';
import { TaskProcessor } from './processor/taskProcessor';

const APP_PORT = process.env.PORT ? Number(process.env.PORT) : 3001;

async function createApp() {
  const app = Fastify({ logger: true });
  await app.register(fastifyWebsocket);

  const connMgr = new ConnectionManager();
  const db = new OrderDatabase();
  const processor = new TaskProcessor(connMgr, db);

  app.post('/api/orders/execute', async (req, reply) => {
    const payload = req.body as any;
    
    if (!payload || !payload.fromToken || !payload.toToken || !payload.quantity || !payload.targetPrice) {
      return reply.status(400).send({ error: 'fromToken, toToken, quantity, and targetPrice are required' });
    }

    const orderId = uuid();
    const now = new Date().toISOString();
    
    const order: LimitOrder = {
      orderId,
      orderType: 'limit',
      fromToken: payload.fromToken,
      toToken: payload.toToken,
      quantity: Number(payload.quantity),
      targetPrice: Number(payload.targetPrice),
      state: 'queued',
      retryCount: 0,
      timestamp: now,
      lastUpdate: now
    };

    db.insert(order);
    processor.enqueue(order, 3);

    reply.send({ 
      orderId, 
      statusEndpoint: '/api/orders/execute?orderId=' + orderId 
    });
  });

  app.get('/api/orders/execute', { websocket: true }, (socket: any, req: any) => {
    const orderId = req.query.orderId;
    
    if (!orderId) {
      socket.send(JSON.stringify({ error: 'orderId is required' }));
      socket.close();
      return;
    }

    connMgr.register(orderId, socket);

    const order = db.findById(orderId);
    if (order) {
      socket.send(JSON.stringify(order));
    }

    socket.on('close', () => connMgr.unregister(orderId));
  });

  return app;
}

if (require.main === module) {
  (async () => {
    const app = await createApp();
    app.listen({ port: APP_PORT, host: '0.0.0.0' }).then(() => {
      app.log.info(`Limit Order Engine running on ${APP_PORT}`);
    });
  })();
}

export { createApp };
