'use client';

import { useState } from 'react';
import { Product, Client, Order, OrderItem } from '@/lib/types';
import { 
  Users, Plus, Minus, Search, Phone, History, DollarSign, TrendingUp, 
  Trash2, X, Clipboard, MessageSquare, AlertCircle, ShoppingBag, Eye 
} from 'lucide-react';

interface ClientsManagerProps {
  products: Product[];
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  supplierOrderItems: Record<string, number>;
  setSupplierOrderItems: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

export function ClientsManager({ products, clients, setClients }: ClientsManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  
  // Modals
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  
  // New Client States
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  // New Client Order States
  const [orderItemsList, setOrderItemsList] = useState<Record<string, number>>({}); // productId -> qty
  const [amountPaid, setAmountPaid] = useState('');
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  const selectedClient = clients.find(c => c.id === selectedClientId);

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    const newClient: Client = {
      id: Math.random().toString(36).substring(2, 9),
      name: clientName,
      phone: clientPhone || 'Sem Contato',
      orders: [],
    };

    const updated = [...clients, newClient];
    setClients(updated);
    localStorage.setItem('mirai_clients_v1', JSON.stringify(updated));
    setClientName('');
    setClientPhone('');
    setIsClientModalOpen(false);
  };

  const handleDeleteClient = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Tem certeza que deseja excluir este cliente e todo o seu histórico de vendas?')) {
      const updated = clients.filter(c => c.id !== id);
      setClients(updated);
      localStorage.setItem('mirai_clients_v1', JSON.stringify(updated));
      if (selectedClientId === id) {
        setSelectedClientId(null);
      }
    }
  };

  // Add order item inside modal
  const handleItemQtyChange = (productId: string, delta: number) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    setOrderItemsList(prev => {
      const current = prev[productId] || 0;
      const next = current + delta;
      
      // Prevent exceeding stock limit
      if (next > prod.stock) {
        alert(`Unidades excedem o estoque disponível (${prod.stock} un disponíveis).`);
        return prev;
      }

      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  // Save the client order
  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;

    const items = Object.entries(orderItemsList).map(([id, qty]) => {
      const prod = products.find(p => p.id === id);
      if (!prod) return null;
      return {
        productId: id,
        name: prod.name,
        quantity: qty,
        price: prod.salePrice,
        cost: prod.costPrice,
      };
    }).filter(i => i !== null) as OrderItem[];

    if (items.length === 0) {
      alert('Adicione pelo menos um item ao pedido.');
      return;
    }

    const totalVal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalCostVal = items.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
    const amtPaid = parseFloat(amountPaid) || 0;

    const newOrder: Order = {
      id: 'ord-' + Math.random().toString(36).substring(2, 9),
      date: new Date().toISOString(),
      items,
      totalValue: totalVal,
      totalCost: totalCostVal,
      amountPaid: amtPaid,
    };

    // Update Client Orders
    const updatedClients = clients.map(c => {
      if (c.id === selectedClientId) {
        return { ...c, orders: [newOrder, ...c.orders] };
      }
      return c;
    });

    // Subtract stock from Product Database
    const stockProducts = [...products];
    items.forEach(item => {
      const idx = stockProducts.findIndex(p => p.id === item.productId);
      if (idx !== -1) {
        stockProducts[idx].stock = Math.max(0, stockProducts[idx].stock - item.quantity);
      }
    });

    setClients(updatedClients);
    localStorage.setItem('mirai_clients_v1', JSON.stringify(updatedClients));
    localStorage.setItem('studio_integrado_products_v2', JSON.stringify(stockProducts));

    setOrderItemsList({});
    setAmountPaid('');
    setIsOrderModalOpen(false);

    // Refresh layout state
    window.location.reload();
  };

  // Delete Order
  const handleDeleteOrder = (orderId: string) => {
    if (!selectedClientId) return;
    if (confirm('Deseja excluir este pedido permanentemente? (Isso não reverterá o estoque dos produtos no banco automaticamente)')) {
      const updatedClients = clients.map(c => {
        if (c.id === selectedClientId) {
          return { ...c, orders: c.orders.filter(o => o.id !== orderId) };
        }
        return c;
      });
      setClients(updatedClients);
      localStorage.setItem('mirai_clients_v1', JSON.stringify(updatedClients));
    }
  };

  // Generate WhatsApp text for Receipt sharing
  const getReceiptLink = (order: Order, clientName: string) => {
    const itemsList = order.items.map(i => `• ${i.quantity}x ${i.name} - R$ ${(i.price * i.quantity).toFixed(2)}`).join('\n');
    const debt = order.totalValue - order.amountPaid;

    const text = `*RECIBO - MIRAI SUPLEMENTOS*\n\n*Cliente:* ${clientName}\n*Data:* ${new Date(order.date).toLocaleDateString('pt-BR')}\n\n*Itens do Pedido:*\n${itemsList}\n\n*Resumo Financeiro:*\n*Total da Compra:* R$ ${order.totalValue.toFixed(2)}\n*Valor Pago:* R$ ${order.amountPaid.toFixed(2)}${debt > 0 ? `\n*Falta Pagar:* R$ ${debt.toFixed(2)}` : ''}\n\nObrigado pela preferência!`;
    return text;
  };

  const handleCopyToClipboard = (text: string, orderId: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(orderId);
    setTimeout(() => setCopySuccess(null), 3000);
  };

  // Filter clients
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery)
  );

  // Financial summary of selected client
  const clientRevenue = selectedClient?.orders.reduce((sum, o) => sum + o.totalValue, 0) || 0;
  const clientPaid = selectedClient?.orders.reduce((sum, o) => sum + o.amountPaid, 0) || 0;
  const clientDebt = clientRevenue - clientPaid;
  const clientProfit = selectedClient?.orders.reduce((sum, o) => sum + (o.totalValue - o.totalCost), 0) || 0;
  const clientTithe = clientProfit * 0.10;

  // New Order Modal calculations
  const orderEntries = Object.entries(orderItemsList).map(([id, qty]) => {
    const prod = products.find(p => p.id === id);
    return { product: prod, quantity: qty };
  }).filter(e => e.product !== undefined) as { product: Product, quantity: number }[];

  const newOrderTotal = orderEntries.reduce((sum, e) => sum + (e.product.salePrice * e.quantity), 0);
  const newOrderCost = orderEntries.reduce((sum, e) => sum + (e.product.costPrice * e.quantity), 0);
  const newOrderProfit = Math.max(0, newOrderTotal - newOrderCost);
  const newOrderTithe = newOrderProfit * 0.10;

  return (
    <div className="flex-1 overflow-hidden flex h-full">
      {/* Sidebar List of Clients */}
      <div className="w-full md:w-80 bg-white border-r border-gray-100 flex flex-col shrink-0 h-full">
        {/* Search and Add Header */}
        <div className="p-4 border-b border-gray-100 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-gray-950 uppercase tracking-tight text-sm flex items-center gap-1.5">
              <Users size={16} className="text-red-650" />
              Lista de Clientes
            </h3>
            <button
              onClick={() => setIsClientModalOpen(true)}
              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg flex items-center justify-center transition-all cursor-pointer"
              title="Novo Cliente"
            >
              <Plus size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2 bg-gray-50 border border-gray-150 rounded-lg px-2.5 py-1.5">
            <Search size={14} className="text-gray-400" />
            <input
              type="text"
              placeholder="Buscar cliente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-gray-800 placeholder-gray-400 outline-none w-full"
            />
          </div>
        </div>

        {/* Client List Scroll */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {filteredClients.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400 font-medium">
              Nenhum cliente cadastrado.
            </div>
          ) : (
            filteredClients.map((c) => {
              const active = selectedClientId === c.id;
              const pendingAmt = c.orders.reduce((sum, o) => sum + (o.totalValue - o.amountPaid), 0);
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedClientId(c.id)}
                  id={`client-item-${c.id}`}
                  className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${
                    active ? 'bg-red-50/60border-l-4 border-red-600' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-gray-900">{c.name}</h4>
                    <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                      <Phone size={10} />
                      {c.phone}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {pendingAmt > 0 && (
                      <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded-md font-bold">
                        Deve R$ {pendingAmt.toFixed(0)}
                      </span>
                    )}

                    <button
                      onClick={(e) => handleDeleteClient(c.id, e)}
                      className="p-1 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Client Profile Workspace */}
      <div className="flex-1 bg-[#fbfbfb] overflow-y-auto p-4 md:p-6 h-full">
        {selectedClient ? (
          <div className="space-y-6 max-w-4xl mx-auto">
            {/* Profile Overview Card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-gray-950 uppercase tracking-tight">{selectedClient.name}</h2>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                    <Phone size={12} />
                    Telefone: <span className="font-bold text-gray-650">{selectedClient.phone}</span>
                  </p>
                </div>

                <button
                  onClick={() => setIsOrderModalOpen(true)}
                  className="flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-500/10 cursor-pointer"
                >
                  <Plus size={14} />
                  Registrar Nova Venda
                </button>
              </div>

              {/* Client Metrics Modules */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-gray-50">
                <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Total em Pedidos</p>
                  <p className="text-base font-black text-gray-900 mt-1">R$ {clientRevenue.toFixed(2)}</p>
                </div>

                <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Unidades Pagas</p>
                  <p className="text-base font-black text-emerald-600 mt-1">R$ {clientPaid.toFixed(2)}</p>
                </div>

                <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Saldo Devedor</p>
                  <p className={`text-base font-black mt-1 ${clientDebt > 0 ? 'text-amber-600' : 'text-gray-500'}`}>R$ {clientDebt.toFixed(2)}</p>
                </div>

                <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100 flex flex-col justify-between">
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Lucro / Dízimo</p>
                  <div className="mt-1 flex flex-col">
                    <span className="text-xs font-extrabold text-emerald-600">Lucro: R$ {clientProfit.toFixed(1)}</span>
                    <span className="text-[9px] font-black text-amber-500">Dízimo (10%): R$ {clientTithe.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Purchase History */}
            <div className="space-y-3">
              <h3 className="font-black text-gray-950 uppercase tracking-tight text-xs flex items-center gap-1.5">
                <History size={14} />
                Histórico de Compras ({selectedClient.orders.length})
              </h3>

              <div className="space-y-4">
                {selectedClient.orders.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-200 rounded-xl p-8 text-center text-xs text-gray-400">
                    Nenhuma venda registrada para este cliente. Toque no botão acima para registrar sua primeira venda!
                  </div>
                ) : (
                  selectedClient.orders.map((order) => {
                    const debt = order.totalValue - order.amountPaid;
                    const orderProfit = order.totalValue - order.totalCost;
                    const orderTithe = orderProfit * 0.10;
                    const orderText = getReceiptLink(order, selectedClient.name);

                    return (
                      <div key={order.id} className="bg-white border border-gray-100 rounded-2xl shadow-xs overflow-hidden flex flex-col justify-between">
                        {/* Header metadata */}
                        <div className="bg-gray-50/60 px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <p className="text-[9px] font-black uppercase text-gray-400 tracking-wider">
                              {new Date(order.date).toLocaleDateString('pt-BR', { 
                                day: '2-digit', 
                                month: 'long', 
                                year: 'numeric', 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </p>
                            <p className="text-[10px] text-gray-500 font-mono mt-0.5">ID: {order.id}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {debt > 0 ? (
                              <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded-full font-bold">
                                Parcial (Falta R$ {debt.toFixed(2)})
                              </span>
                            ) : (
                              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full font-bold">
                                Totalmente Pago
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Items listed */}
                        <div className="p-4 space-y-3">
                          <div className="divide-y divide-gray-100 pb-2.5">
                            {order.items.map((it, idx) => (
                              <div key={idx} className="py-2 flex justify-between items-center text-xs">
                                <div>
                                  <span className="font-extrabold text-gray-800">{it.name}</span>
                                  <span className="text-gray-400 text-[10px] ml-1.5">{it.quantity} un x R$ {it.price.toFixed(2)}</span>
                                </div>
                                <span className="font-extrabold text-gray-900">R$ {(it.price * it.quantity).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>

                          {/* Financial values and indicators */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50/30 p-3 rounded-xl border border-gray-100">
                            <div>
                              <p className="text-[8px] text-gray-400 font-bold uppercase">Custo Total (Despesa)</p>
                              <p className="text-sm font-bold text-gray-500">R$ {order.totalCost.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-[8px] text-gray-400 font-bold uppercase">Compra do Cliente</p>
                              <p className="text-sm font-black text-red-600">R$ {order.totalValue.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-[8px] text-gray-400 font-bold uppercase">Lucro do Pedido</p>
                              <p className="text-sm font-black text-emerald-600">R$ {orderProfit.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-[8px] text-gray-400 font-bold uppercase">Dízimo correspondente (10%)</p>
                              <p className="text-sm font-black text-amber-500">R$ {orderTithe.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>

                        {/* Order management actions */}
                        <div className="bg-gray-50/50 border-t border-gray-100 px-4 py-2.5 flex items-center justify-between gap-4">
                          <div className="flex gap-2 shrink-0">
                            {/* Copy receipt to clipboard */}
                            <button
                              onClick={() => handleCopyToClipboard(orderText, order.id)}
                              className="px-3 py-1.5 hover:bg-gray-200 text-gray-600 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer border border-gray-200"
                            >
                              <Clipboard size={12} />
                              {copySuccess === order.id ? 'Copiado!' : 'Copiar Recibo'}
                            </button>

                            {/* Share to WhatsApp */}
                            <a
                              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(orderText)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-emerald-55 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer border border-emerald-200"
                            >
                              <MessageSquare size={12} />
                              Enviar p/ Whatsapp
                            </a>
                          </div>

                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="p-1.5 text-gray-300 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                            title="Remover histórico de venda"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 h-64 border border-dashed border-gray-200 rounded-2xl bg-white space-y-3">
            <Users size={32} className="text-gray-300" />
            <div className="text-center">
              <h3 className="font-bold text-gray-900 text-sm">Painel do Cliente</h3>
              <p className="text-xs text-gray-400 mt-1">Selecione um cliente na barra lateral para ver o perfil financeiro, histórico de vendas, pendências, e gerar recibos rápidos para o WhatsApp.</p>
            </div>
          </div>
        )}
      </div>

      {/* MODAL - REGISTER A NEW CLIENT */}
      {isClientModalOpen && (
        <div id="new-client-modal" className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden border border-gray-100">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-black text-gray-950 uppercase tracking-tight text-xs">Novo Cadastro de Cliente</h3>
              <button onClick={() => setIsClientModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddClient} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: João da Silva"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  placeholder="Ex: (11) 98888-8888"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div className="pt-2 border-t border-gray-50 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md shadow-red-500/10"
                >
                  Confirmar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL - NEW CLIENT ORDER ENTRY */}
      {isOrderModalOpen && selectedClient && (
        <div id="new-order-modal" className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col md:flex-row border border-gray-100 max-h-[90vh]">
            {/* Products Selector Sidebar */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4 border-b md:border-b-0 md:border-r border-gray-100">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-extrabold text-gray-950 uppercase tracking-tight text-xs flex items-center gap-1">
                  <ShoppingBag size={14} className="text-red-500" />
                  Selecionar Suplementos
                </h3>
                <p className="text-[10px] text-gray-400">Adicione os produtos comprados por {selectedClient.name}.</p>
              </div>

              <div className="space-y-3">
                {products.length === 0 ? (
                  <p className="text-center py-6 text-xs text-gray-400">Nenhum suplemento cadastrado para venda.</p>
                ) : (
                  products.map((p) => {
                    const qty = orderItemsList[p.id] || 0;
                    return (
                      <div key={p.id} className="bg-gray-50 p-2.5 rounded-xl border border-gray-100 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold text-gray-800 leading-snug">{p.name}</p>
                          <p className="text-[9px] text-gray-400 mt-0.5">Estoque: {p.stock} un | Venda: R$ {p.salePrice.toFixed(2)}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleItemQtyChange(p.id, -1)}
                            className="p-1 hover:bg-gray-200 text-gray-600 rounded-md transition-all cursor-pointer"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="text-xs font-black w-4 text-center text-gray-800">{qty}</span>
                          <button
                            type="button"
                            onClick={() => handleItemQtyChange(p.id, 1)}
                            className="p-1 hover:bg-gray-200 text-gray-600 rounded-md transition-all cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Calculations Checkout Sidebar inside modal */}
            <div className="w-full md:w-72 bg-gray-50 p-5 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-4">
                <div className="border-b border-gray-200 pb-2">
                  <h4 className="font-extrabold text-gray-950 uppercase tracking-tight text-xs">Resumo da Venda</h4>
                </div>

                {/* Items preview in cart */}
                <div className="space-y-2 max-h-36 overflow-y-auto divide-y divide-gray-100 pr-1">
                  {orderEntries.length === 0 ? (
                    <p className="text-[10px] text-gray-400 py-4 text-center">Nenhum produto adicionado ainda.</p>
                  ) : (
                    orderEntries.map(({ product, quantity }) => (
                      <div key={product.id} className="flex justify-between items-center text-[10px] pt-1.5">
                        <span className="font-bold text-gray-700 truncate max-w-[120px]">{product.name}</span>
                        <span className="font-extrabold text-gray-950 shrink-0">{quantity}x R$ {(product.salePrice * quantity).toFixed(0)}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Financial overview */}
                <div className="bg-white rounded-xl p-3 border border-gray-150 space-y-2">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-gray-400 font-bold uppercase">Custo (Despesa):</span>
                    <span className="font-extrabold text-gray-600">R$ {newOrderCost.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-1.5 border-t border-gray-100">
                    <span className="text-gray-400 font-bold uppercase">Valor Final:</span>
                    <span className="font-black text-red-600">R$ {newOrderTotal.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-emerald-600 bg-emerald-50/50 p-1 rounded-md">
                    <span className="font-bold">Lucro:</span>
                    <span className="font-black">R$ {newOrderProfit.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-[9px] text-amber-600 bg-amber-50/30 p-1 rounded-md">
                    <span className="font-bold">Dízimo (10%):</span>
                    <span className="font-black">R$ {newOrderTithe.toFixed(2)}</span>
                  </div>
                </div>

                {/* Amount paid (Partial payment logic) */}
                <div>
                  <label className="block text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1">Valor Pago pelo Cliente (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`Ex: ${newOrderTotal.toFixed(2)}`}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                  <p className="text-[8px] text-gray-400 mt-1">Deixe em branco ou menor do que o total para guardar como pendência de saldo (fiado).</p>
                </div>
              </div>

              <form onSubmit={handleSaveOrder} className="mt-6 pt-4 border-t border-gray-200 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="w-1/2 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-xl text-center"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={orderEntries.length === 0}
                  className={`w-1/2 py-2 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-1 ${
                    orderEntries.length > 0
                      ? 'bg-red-600 hover:bg-red-700 text-white shadow-md'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Concluir Venda
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
