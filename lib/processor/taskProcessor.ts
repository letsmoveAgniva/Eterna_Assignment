import { DexPriceChecker } from '../dex/priceChecker';
import { ConnectionManager } from '../websocket/connectionManager';
import { LimitOrder, OrderState } from '../types/order.types';
import { OrderDatabase } from '../storage/database';

interface Task {
  taskId: string;
  data: LimitOrder;
  attempts: number;
  maxAttempts: number;
}

export class TaskProcessor {
  private tasks: Task[] = [];
  private activeCount = 0;
  private maxConcurrent = 10;
  private priceChecker: DexPriceChecker;

  constructor(
    private connMgr: ConnectionManager,
    private db: OrderDatabase
  ) {
    this.priceChecker = new DexPriceChecker();
  }

  enqueue(order: LimitOrder, maxAttempts = 3): void {
    this.tasks.push({
      taskId: order.orderId,
      data: order,
      attempts: 0,
      maxAttempts
    });
    this.processNextTask();
  }

  private async processNextTask(): Promise<void> {
    if (this.activeCount >= this.maxConcurrent || this.tasks.length === 0) {
      return;
    }

    const task = this.tasks.shift();
    if (!task) return;

    this.activeCount++;

    try {
      await this.executeTask(task);
    } catch (err) {
      task.attempts++;
      if (task.attempts < task.maxAttempts) {
        const backoffTime = 400 * Math.pow(2, task.attempts - 1);
        setTimeout(() => {
          this.tasks.push(task);
          this.processNextTask();
        }, backoffTime);
      } else {
        const order = task.data;
        order.state = 'error';
        order.errorMsg = String(err);
        this.db.insert(order);
        this.connMgr.broadcast(order.orderId, order);
      }
    } finally {
      this.activeCount--;
      this.processNextTask();
    }
  }

  private async executeTask(task: Task): Promise<void> {
    const order = task.data;

    const updateState = (state: OrderState, extra: Partial<LimitOrder> = {}) => {
      order.state = state;
      order.lastUpdate = new Date().toISOString();
      Object.assign(order, extra);
      this.db.insert(order);
      this.connMgr.broadcast(order.orderId, order);
    };

    updateState('price_check');
    const [quote1, quote2] = await Promise.all([
      this.priceChecker.fetchJupiterPrice(order.fromToken, order.toToken, order.quantity),
      this.priceChecker.fetchOrcaPrice(order.fromToken, order.toToken, order.quantity)
    ]);

    const bestQuote = this.priceChecker.selectBestExchange(quote1, quote2);
    updateState('tx_creation', { errorMsg: undefined });

    await new Promise(r => setTimeout(r, 250));
    updateState('broadcasting');

    const result = await this.priceChecker.performSwap(bestQuote.exchange, order);
    updateState('success', { 
      transactionId: result.transactionId, 
      finalPrice: result.finalPrice 
    });
  }
}
