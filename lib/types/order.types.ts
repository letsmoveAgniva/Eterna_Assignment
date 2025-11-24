// Order types and status definitions
export type OrderType = 'limit';

export type OrderState = 
  | 'queued'
  | 'price_check' 
  | 'tx_creation'
  | 'broadcasting'
  | 'success'
  | 'error';

export interface LimitOrder {
  orderId: string;
  orderType: OrderType;
  fromToken: string;
  toToken: string;
  quantity: number;
  targetPrice: number;
  state: OrderState;
  retryCount: number;
  timestamp: string;
  lastUpdate: string;
  transactionId?: string;
  finalPrice?: number;
  errorMsg?: string;
}
