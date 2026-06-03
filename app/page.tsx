'use client';

import { useState, useEffect } from 'react';
import { ProductDatabase } from '@/components/ProductDatabase';
import { SupplierOrder } from '@/components/SupplierOrder';
import { ClientsManager } from '@/components/ClientsManager';
import { Database, ShoppingCart, Users, Terminal } from 'lucide-react';
import { Product, Client } from '@/lib/types';
import { Logo } from '@/components/Logo';

const defaultProducts: Product[] = [
  { id: '1', name: 'Creatina Monohidratada 300g', brand: 'Growth', costPrice: 45.00, salePrice: 85.00, stock: 12 },
  { id: '2', name: 'Whey Protein Concentrado 900g', brand: 'Max Titanium', costPrice: 75.00, salePrice: 140.00, stock: 8 },
  { id: '3', name: 'Pré-Treino Pro-Horus 150g', brand: 'Max Titanium', costPrice: 38.00, salePrice: 75.00, stock: 15 },
  { id: '4', name: 'BCAA 120 Cápsulas Ultra', brand: 'Probiótica', costPrice: 22.00, salePrice: 49.00, stock: 6 },
  { id: '5', name: 'Glutamina L-Pure 300g', brand: 'Growth', costPrice: 32.00, salePrice: 65.00, stock: 10 }
];

const defaultClients: Client[] = [
  { 
    id: 'c1', 
    name: 'Carlos Oliveira', 
    phone: '(11) 97777-6666', 
    orders: [
      {
        id: 'o-init-1',
        date: new Date(Date.now() - 4 * 1000 * 60 * 60 * 24).toISOString(),
        items: [
          { productId: '1', name: 'Creatina Monohidratada 300g', quantity: 1, price: 85.00, cost: 45.00 }
        ],
        totalValue: 85.00,
        totalCost: 45.00,
        amountPaid: 85.00
      }
    ]
  },
  {
    id: 'c2',
    name: 'Ana Júlia Ramos',
    phone: '(11) 98888-5555',
    orders: [
      {
        id: 'o-init-2',
        date: new Date(Date.now() - 2 * 1000 * 60 * 60 * 24).toISOString(),
        items: [
          { productId: '2', name: 'Whey Protein Concentrado 900g', quantity: 1, price: 140.00, cost: 75.00 }
        ],
        totalValue: 140.00,
        totalCost: 75.00,
        amountPaid: 100.00
      }
    ]
  }
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<'database' | 'orders' | 'clients'>('database');
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [supplierOrderItems, setSupplierOrderItems] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Load data from localStorage upon mounting
  useEffect(() => {
    try {
      const savedProducts = localStorage.getItem('studio_integrado_products_v2');
      if (savedProducts) {
        setProducts(JSON.parse(savedProducts));
      } else {
        setProducts(defaultProducts);
        localStorage.setItem('studio_integrado_products_v2', JSON.stringify(defaultProducts));
      }

      const savedClients = localStorage.getItem('mirai_clients_v1');
      if (savedClients) {
        setClients(JSON.parse(savedClients));
      } else {
        setClients(defaultClients);
        localStorage.setItem('mirai_clients_v1', JSON.stringify(defaultClients));
      }

      const savedSupplierOrder = localStorage.getItem('mirai_supplier_order_v1');
      if (savedSupplierOrder) {
        setSupplierOrderItems(JSON.parse(savedSupplierOrder));
      }
    } catch (e) {
      console.error('Falha ao restaurar dados do localStorage:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save supplier order cart changes to localStorage dynamically
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('mirai_supplier_order_v1', JSON.stringify(supplierOrderItems));
    }
  }, [supplierOrderItems, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 border-4 border-red-650 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-2">Carregando dados...</span>
        </div>
      </div>
    );
  }

  return (
    <div id="app-root-container" className="h-screen flex flex-col md:flex-row overflow-hidden font-sans antialiased text-gray-900 bg-[#f5f5f5]">
      {/* Sidebar Navigation Panel */}
      <aside className="w-full md:w-64 bg-white border-r border-gray-100 flex flex-col shrink-0 z-10 shadow-xs">
        {/* Brand Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <Logo />
        </div>

        {/* Navigation Actions */}
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('database')}
            id="tab-btn-database"
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'database' 
                ? 'bg-red-650 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <Database size={20} />
            <span className="text-sm">Planilha de Estoque</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            id="tab-btn-orders"
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'orders' 
                ? 'bg-red-650 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <ShoppingCart size={20} />
            <span className="text-sm">Pedido de Reposição</span>
          </button>

          <button
            onClick={() => setActiveTab('clients')}
            id="tab-btn-clients"
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'clients' 
                ? 'bg-red-650 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <Users size={20} />
            <span className="text-sm">Controle de Clientes</span>
          </button>
        </nav>

        {/* Footer status bar */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex items-center gap-3">
          <div className="bg-emerald-50 text-emerald-600 p-2 rounded-lg">
            <Terminal size={14} />
          </div>
          <div className="border-l border-gray-200 pl-3">
            <p className="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Módulo Ativo</p>
            <p className="text-[11px] text-gray-800 font-black uppercase tracking-tight">
              {activeTab === 'database' && 'Estoque / Preços'}
              {activeTab === 'orders' && 'Fazer Pedido'}
              {activeTab === 'clients' && 'CRM e Clientes'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden pb-[72px] md:pb-0 bg-[#fbfbfb] z-0">
        {activeTab === 'database' && <ProductDatabase products={products} setProducts={setProducts} />}
        {activeTab === 'orders' && <SupplierOrder products={products} orderItems={supplierOrderItems} setOrderItems={setSupplierOrderItems} />}
        {activeTab === 'clients' && <ClientsManager products={products} clients={clients} setClients={setClients} supplierOrderItems={supplierOrderItems} setSupplierOrderItems={setSupplierOrderItems} />}
      </main>

      {/* Mobile Bottom Navigation (hidden on desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-150 flex justify-around px-2 py-2 z-20 pb-safe shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        <button 
          onClick={() => setActiveTab('database')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'database' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <Database size={20} className={activeTab === 'database' ? 'stroke-red-600' : ''} />
          <span className="text-[9px] font-bold uppercase tracking-wider">Estoque</span>
        </button>

        <button 
          onClick={() => setActiveTab('orders')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'orders' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <ShoppingCart size={20} className={activeTab === 'orders' ? 'stroke-red-600' : ''} />
          <span className="text-[9px] font-bold uppercase tracking-wider">Fazer Pedido</span>
        </button>

        <button 
          onClick={() => setActiveTab('clients')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'clients' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <Users size={20} className={activeTab === 'clients' ? 'stroke-red-600' : ''} />
          <span className="text-[9px] font-bold uppercase tracking-wider">Clientes</span>
        </button>
      </nav>
    </div>
  );
}
