export interface Product {
  id: string;
  name: string;
  brand: string;
  costPrice: number;
  salePrice: number;
  stock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number; // Sale price at the time of purchase
  cost: number;  // Cost price at the time of purchase
}

export interface Order {
  id: string;
  date: string;
  items: OrderItem[];
  totalValue: number; // Total selling price (R$ total paid by client/supplier)
  totalCost: number;  // Total cost price (R$ total expense)
  amountPaid: number; // For clients, partial payments. Debt is totalValue - amountPaid
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  orders: Order[];
}
