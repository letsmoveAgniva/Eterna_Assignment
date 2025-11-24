const WebSocket = require('ws');
const http = require('http');

const API_URL = 'http://127.0.0.1:3001';

function submitOrder(fromToken, toToken, quantity, targetPrice) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ fromToken, toToken, quantity, targetPrice });
    
    const options = {
      hostname: '127.0.0.1',
      port: 3001,
      path: '/api/orders/execute',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(body));
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${body}`));
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function trackOrder(orderId) {
  return new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:3001/api/orders/execute?orderId=${orderId}`);
    const updates = [];

    ws.on('open', () => {
      console.log(`[${orderId}] WebSocket connected`);
    });

    ws.on('message', (data) => {
      const update = JSON.parse(data);
      updates.push(update);
      console.log(`[${orderId}] ${update.state}: ${update.message || ''}`);

      if (update.state === 'success' || update.state === 'error') {
        ws.close();
        resolve(updates);
      }
    });

    ws.on('error', (err) => {
      console.error(`[${orderId}] WebSocket error:`, err.message);
      ws.close();
      resolve(updates);
    });

    ws.on('close', () => {
      console.log(`[${orderId}] WebSocket closed`);
    });
  });
}

async function testLimitOrders() {
  console.log('Testing Limit Order Engine\n');

  const orders = [
    { fromToken: 'SOL', toToken: 'USDC', quantity: 10, targetPrice: 100 },
    { fromToken: 'ETH', toToken: 'USDC', quantity: 2, targetPrice: 2500 },
    { fromToken: 'BTC', toToken: 'USDC', quantity: 0.5, targetPrice: 45000 },
    { fromToken: 'BONK', toToken: 'SOL', quantity: 1000000, targetPrice: 0.00001 },
    { fromToken: 'RAY', toToken: 'USDC', quantity: 50, targetPrice: 3.5 }
  ];

  try {
    console.log('Submitting orders...\n');
    
    const submissions = await Promise.all(
      orders.map(order => submitOrder(order.fromToken, order.toToken, order.quantity, order.targetPrice))
    );

    console.log('\nTracking order execution:\n');

    const trackingPromises = submissions.map(response => trackOrder(response.orderId));
    
    await Promise.all(trackingPromises);

    console.log('\nAll orders completed');

  } catch (error) {
    console.error('Test failed:', error.message);
    process.exit(1);
  }
}

testLimitOrders();
