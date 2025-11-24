import { delay, randomInRange, generateTxHash } from '../helpers/utils';

interface PriceQuote {
  exchange: string;
  rate: number;
  feePercent: number;
}

interface SwapResult {
  transactionId: string;
  finalPrice: number;
}

export class DexPriceChecker {
  async fetchJupiterPrice(from: string, to: string, amt: number): Promise<PriceQuote> {
    await delay(150 + Math.random() * 100);
    const baseRate = 1.0;
    const rate = baseRate * randomInRange(0.975, 1.02);
    return { exchange: 'Jupiter', rate, feePercent: 0.0025 };
  }

  async fetchOrcaPrice(from: string, to: string, amt: number): Promise<PriceQuote> {
    await delay(150 + Math.random() * 100);
    const baseRate = 1.0;
    const rate = baseRate * randomInRange(0.97, 1.025);
    return { exchange: 'Orca', rate, feePercent: 0.003 };
  }

  async performSwap(exchange: string, orderData: any): Promise<SwapResult> {
    // Simulate swap execution time
    await delay(1800 + Math.random() * 1200);
    const finalPrice = randomInRange(0.975, 1.025);
    return { 
      transactionId: generateTxHash(), 
      finalPrice 
    };
  }

  selectBestExchange(q1: PriceQuote, q2: PriceQuote): PriceQuote {
    // Select based on best effective rate after fees
    const effective1 = q1.rate * (1 - q1.feePercent);
    const effective2 = q2.rate * (1 - q2.feePercent);
    return effective1 >= effective2 ? q1 : q2;
  }
}
