'use client';

import { useState, useEffect } from 'react';
import { ProductDatabase } from '@/components/ProductDatabase';
import { SupplierOrder } from '@/components/SupplierOrder';
import { ClientsManager } from '@/components/ClientsManager';
import { Database, ShoppingCart, Users } from 'lucide-react';
import { Product, Client } from '@/lib/types';
import { Logo } from '@/components/Logo';

const defaultProducts: Product[] = [
  { id: '1', name: 'Ac hialuronico 200mg + L carnosina 500 mg + Msm 400 mg 60 cp - ROSTO', cost: 51.48, price: 120.00 },
  { id: '2', name: 'B1 250 mg + B2 250mg + B3 250 mg + B5 250mg + B6 250 mg + B7 5mg - 120 cap - TESTE', cost: 59.88, price: 110.00 },
  { id: '3', name: 'B7 5 mg + B6 250 mg + B 3 250 mg - 120 cp (COMPLEXO B)', cost: 33.48, price: 85.00 },
  { id: '4', name: 'Betaina 300 mg + Pepsina 40 mg 120 cp - ENZIMAS GÁSTRICAS', cost: 35.88, price: 150.00 },
  { id: '5', name: 'Biotina 5 mg 120 cp', cost: 28.68, price: 75.00 },
  { id: '6', name: 'Blend Lactobacilus + Glucoman 500 mg 30 Cp', cost: 47.88, price: 100.00 },
  { id: '7', name: 'Clorela 500 mg 60 cp', cost: 34.68, price: 75.00 },
  { id: '8', name: 'Estradiol transdermico bioidentico - frasco dose controlada - 0,5 mg - 60 doses', cost: 117.60, price: 220.00 },
  { id: '9', name: 'Ferro Bisciglinato 30 mg + Vitamina C 300 mg 30 Cp', cost: 17.88, price: 50.00 },
  { id: '10', name: 'Lactase 10.000 FCC 120 cp - TESTE', cost: 12.00, price: 120.00 },
  { id: '11', name: 'Lactase 10.000 FCC 30 cp', cost: 22.20, price: 60.00 },
  { id: '12', name: 'lugol 5% 100ml', cost: 49.08, price: 100.00 },
  { id: '13', name: 'Magnesio Dimalato 600mg 60 cp', cost: 25.08, price: 50.00 },
  { id: '14', name: 'Progesterona micronizada bioidêntica - 100mg - 60 cap', cost: 114.36, price: 220.00 },
  { id: '15', name: 'Protease 40 mg + Lipase 40 mg + Amilase 40 mg 120 cp Gastrorresistentes ( ENZIMAS PLUS) TESTE', cost: 57.48, price: 288.00 },
  { id: '16', name: 'Protease 80mg + Lipase 80 mg + Amilase 80 mg 120 cp Gastrorresistentes ( ENZIMAS PLUS)', cost: 71.88, price: 215.00 },
  { id: '17', name: 'Protease 80mg + Lipase 80 mg + Amilase 80 mg 240 cp Gastrorresistentes - ENZIMAS PLUS FAMILY', cost: 104.28, price: 360.00 },
  { id: '18', name: 'Q 10 100mg + Vit B6 50 mg + Picolinato 400 mcg + Mg Quelado 80 mg + 5 htp 50 mg 60 cp (GLICO CONTROL)', cost: 47.88, price: 120.00 },
  { id: '19', name: 'Resveratrol 25mg 120 cp', cost: 41.88, price: 108.00 },
  { id: '20', name: 'Silimarina 200 mg + rhodiola 100 mg 60 cápsulas (DR FÍGADO)', cost: 29.88, price: 100.00 },
  { id: '21', name: 'Spirulina 500 mg 60 cp', cost: 34.68, price: 75.00 },
  { id: '22', name: 'Vit B12 1000 mcg Sublingual 60 cp', cost: 41.88, price: 115.00 },
  { id: '23', name: 'Vit D 10.000UI + Vit K2 200 Mcg + Mg Dimalato 400 mg + Q10 100 mg 120 cp (+ IMUNE FAMILY)', cost: 59.88, price: 200.00 },
  { id: '24', name: 'Vit D 10.000UI + Vit K2 200 Mcg + Mg Dimalato 400 mg + Q10 100 mg 60 cp (+ IMUNE)', cost: 35.88, price: 150.00 },
  { id: '25', name: 'Vitamina D 10.000UI + Vitamina K2 200 Mcg 60 Cp', cost: 28.74, price: 80.00 },
  { id: '26', name: 'Zinco Quelado 10 mg + Vit C 300 mg 30 cp', cost: 17.88, price: 50.00 },
  { id: '27', name: 'betaina 300mg + pepsina 40mg 240 caps NOVO', cost: 110.00, price: 360.00 },
  { id: '28', name: 'zinco quelado 15mg + seleniometionina 100mcg + vit c lipossomal 500mg 60 caps NOVO', cost: 32.90, price: 120.00 },
  { id: '29', name: 'silimarina 200mg 120 caps NOVO', cost: 80.00, price: 195.00 },
  { id: '30', name: 'Boswellia serrata 150 mg + 5g piperina + 200mg cúrcuma 120 cap (INFLAMENOS)', cost: 79.00, price: 170.00 },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<'database' | 'orders' | 'clients'>('database');
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [supplierOrderItems, setSupplierOrderItems] = useState<Record<string, number>>({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('studio_integrado_products_v2');
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setProducts(JSON.parse(saved));
      } else {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setProducts(defaultProducts);
      }
    } catch (e) {
      console.error('Failed to load products from storage:', e);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProducts(defaultProducts);
    }
    
    try {
      const savedClients = localStorage.getItem('mirai_clients_v1');
      if (savedClients) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setClients(JSON.parse(savedClients));
      }
    } catch(e) {
       console.error('Failed to load clients:', e);
    }

    try {
      const savedSupplierOrder = localStorage.getItem('mirai_supplier_order_v1');
      if (savedSupplierOrder) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSupplierOrderItems(JSON.parse(savedSupplierOrder));
      }
    } catch(e) {
       console.error('Failed to load supplier order:', e);
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem('studio_integrado_products_v2', JSON.stringify(products));
        localStorage.setItem('mirai_clients_v1', JSON.stringify(clients));
        localStorage.setItem('mirai_supplier_order_v1', JSON.stringify(supplierOrderItems));
      } catch (e) {
        console.error('Failed to save to storage:', e);
      }
    }
  }, [products, clients, supplierOrderItems, isLoaded]);

  if (!isLoaded) return (
    <div className="flex h-screen items-center justify-center bg-[#f5f5f5]">
      <div className="text-gray-400 font-bold animate-pulse">Carregando...</div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f5f5] flex-col md:flex-row">
      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden md:flex w-64 bg-white border-r border-gray-200 flex-col z-10">
        <div className="p-6 border-b border-gray-200 flex flex-col items-center">
          <Logo />
          <p className="text-[10px] text-gray-400 mt-4 font-bold uppercase tracking-widest text-center w-full border-t border-gray-100 pt-3">Assistente de Vendas</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('database')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'database' 
                ? 'bg-red-600 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <Database size={20} />
            <span className="text-sm">Base de Dados</span>
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'orders' 
                ? 'bg-red-600 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <ShoppingCart size={20} />
            <span className="text-sm">Pedir ao Fornecedor</span>
          </button>
          <button
            onClick={() => setActiveTab('clients')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'clients' 
                ? 'bg-red-600 text-white shadow-md font-bold' 
                : 'text-gray-500 hover:bg-red-50 hover:text-red-700 font-medium'
            }`}
          >
            <Users size={20} />
            <span className="text-sm">Clientes</span>
          </button>
        </nav>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden bg-white border-b border-gray-200 p-2.5 px-4 flex justify-between items-center z-10 shadow-sm sticky top-0">
        <div className="flex items-center gap-3">
          <Logo size="small" />
          <div className="border-l border-gray-100 pl-3">
            <p className="text-[8px] text-gray-400 font-black tracking-widest uppercase mb-0">Ativo</p>
            <p className="text-[11px] text-black font-black uppercase tracking-tight">
              {activeTab === 'database' && 'Planilha'}
              {activeTab === 'orders' && 'Fazer Pedido'}
              {activeTab === 'clients' && 'Clientes'}
            </p>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden pb-[72px] md:pb-0 bg-[#f5f5f5] z-0">
        {activeTab === 'database' && <ProductDatabase products={products} setProducts={setProducts} />}
        {activeTab === 'orders' && <SupplierOrder products={products} orderItems={supplierOrderItems} setOrderItems={setSupplierOrderItems} />}
        {activeTab === 'clients' && <ClientsManager products={products} clients={clients} setClients={setClients} supplierOrderItems={supplierOrderItems} setSupplierOrderItems={setSupplierOrderItems} />}
      </main>

      {/* Mobile Bottom Navigation (hidden on desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around px-2 py-2 z-20 pb-safe shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <button 
          onClick={() => setActiveTab('database')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'database' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <Database size={22} className={activeTab === 'database' ? 'fill-red-600 stroke-white' : ''} />
          <span className="text-[10px] font-bold uppercase tracking-wide">Planilha</span>
        </button>
        <button 
          onClick={() => setActiveTab('orders')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'orders' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <ShoppingCart size={22} className={activeTab === 'orders' ? 'fill-red-600 stroke-white' : ''} />
          <span className="text-[10px] font-bold uppercase tracking-wide">Pedidos</span>
        </button>
        <button 
          onClick={() => setActiveTab('clients')} 
          className={`flex flex-col items-center gap-1 p-2 rounded-lg w-full transition-colors ${activeTab === 'clients' ? 'text-red-600' : 'text-gray-400'}`}
        >
          <Users size={22} className={activeTab === 'clients' ? 'fill-red-600 stroke-white' : ''} />
          <span className="text-[10px] font-bold uppercase tracking-wide">Clientes</span>
        </button>
      </nav>
    </div>
  );
}
