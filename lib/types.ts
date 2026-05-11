export interface Product {
  id: string;
  name: string;
  cost: number;
  price: number;
}

export interface SaleResult {
  nome_do_produto: string;
  valor_da_venda: number;
  lucro_real: number;
  dizimo: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  results?: SaleResult[];
}

export interface OrderItem {
  productId: string;
  quantity: number;
  isGift: boolean;
  priceApplied: number;
  costApplied: number;
}

export interface ClientOrder {
  id: string;
  date: string;
  items: OrderItem[];
  totalValue: number;
  amountPaid: number;
  profit: number;
  tithe: number;
}

export interface Client {
  id: string;
  name: string;
  phone?: string;
  orders: ClientOrder[];
}
