const WebSocket = require('ws');
const http = require('http');

const API_URL = 'https://eterna-assignment.onrender.com';

function submitOrder(fromToken, toToken, quantity, targetPrice) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ fromToken, toToken, quantity, targetPrice });
    
    const options = {
      hostname: 'eterna-assignment.onrender.com',
      port: 443,
      path: '/api/orders/execute',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const https = require('https');
    const req = https.request(options, (res) => {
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
    const ws = new WebSocket(`wss://eterna-assignment.onrender.com/api/orders/execute?orderId=${orderId}`);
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

async function testDeployment() {
  console.log('Testing Limit Order Engine on Render\n');
  console.log('URL: https://eterna-assignment.onrender.com\n');

  const orders = [
    { fromToken: 'SOL', toToken: 'USDC', quantity: 10, targetPrice: 100 },
    { fromToken: 'ETH', toToken: 'USDC', quantity: 2, targetPrice: 2500 },
    { fromToken: 'BTC', toToken: 'USDC', quantity: 0.5, targetPrice: 45000 }
  ];

  try {
    console.log('Submitting 3 test orders...\n');
    
    const submissions = await Promise.all(
      orders.map(order => submitOrder(order.fromToken, order.toToken, order.quantity, order.targetPrice))
    );

    console.log('\nTracking order execution:\n');

    const trackingPromises = submissions.map(response => trackOrder(response.orderId));
    
    await Promise.all(trackingPromises);

    console.log('\nDeployment test completed successfully!');

  } catch (error) {
    console.error('Deployment test failed:', error.message);
    process.exit(1);
  }
}

testDeployment();
