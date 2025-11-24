import fs from 'fs';
import path from 'path';
import { LimitOrder } from '../types/order.types';

const DB_FILE = path.join(__dirname, '../../orders-db.json');

export class OrderDatabase {
  private cache: Map<string, LimitOrder>;

  constructor() {
    this.cache = new Map();
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const content = fs.readFileSync(DB_FILE, 'utf8');
        const data = JSON.parse(content || '{}');
        Object.entries(data).forEach(([id, order]) => {
          this.cache.set(id, order as LimitOrder);
        });
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
    }
  }

  private saveToDisk() {
    const obj = Object.fromEntries(this.cache);
    fs.writeFileSync(DB_FILE, JSON.stringify(obj, null, 2));
  }

  insert(order: LimitOrder): void {
    this.cache.set(order.orderId, order);
    this.saveToDisk();
  }

  findById(id: string): LimitOrder | undefined {
    return this.cache.get(id);
  }

  getAll(): LimitOrder[] {
    return Array.from(this.cache.values());
  }
}
