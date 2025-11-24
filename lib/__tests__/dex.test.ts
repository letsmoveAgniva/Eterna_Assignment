import { DexPriceChecker } from '../dex/priceChecker';

describe('DexPriceChecker', () => {
  test('fetches Jupiter price quote', async () => {
    const checker = new DexPriceChecker();
    const quote = await checker.fetchJupiterPrice('SOL', 'USDC', 100);
    expect(quote.exchange).toBe('Jupiter');
    expect(quote.rate).toBeGreaterThan(0);
    expect(quote.feePercent).toBeGreaterThan(0);
  });

  test('fetches Orca price quote', async () => {
    const checker = new DexPriceChecker();
    const quote = await checker.fetchOrcaPrice('SOL', 'USDC', 100);
    expect(quote.exchange).toBe('Orca');
    expect(quote.rate).toBeGreaterThan(0);
  });

  test('selects best exchange based on effective rate', async () => {
    const checker = new DexPriceChecker();
    const q1 = { exchange: 'Jupiter', rate: 1.0, feePercent: 0.003 };
    const q2 = { exchange: 'Orca', rate: 0.99, feePercent: 0.002 };
    const best = checker.selectBestExchange(q1, q2);
    expect(best.exchange).toBe('Jupiter');
  });

  test('performs swap and returns transaction', async () => {
    const checker = new DexPriceChecker();
    const result = await checker.performSwap('Jupiter', { orderId: 'test' });
    expect(result.transactionId).toBeTruthy();
    expect(result.finalPrice).toBeGreaterThan(0);
  });
});
