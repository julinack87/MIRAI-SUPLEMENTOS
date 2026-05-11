import { useState, useMemo } from 'react';
import { Product, Client, ClientOrder, OrderItem } from '@/lib/types';
import { Users, UserPlus, Plus, Minus, ArrowLeft, Gift, Search, X, Check, DollarSign, ShoppingBag, History, FileText, Pencil, Trash } from 'lucide-react';

export function ClientsManager({ 
  products, 
  clients, 
  setClients,
  supplierOrderItems,
  setSupplierOrderItems
}: { 
  products: Product[], 
  clients: Client[], 
  setClients: React.Dispatch<React.SetStateAction<Client[]>>,
  supplierOrderItems: Record<string, number>,
  setSupplierOrderItems: React.Dispatch<React.SetStateAction<Record<string, number>>>
}) {
  const [view, setView] = useState<'LIST' | 'DETAIL' | 'NEW_ORDER' | 'EDIT_ORDER'>('LIST');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [reorderedId, setReorderedId] = useState<string | null>(null);
  
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  const [isEditClientModalOpen, setIsEditClientModalOpen] = useState(false);
  const [editClientName, setEditClientName] = useState('');
  const [editClientPhone, setEditClientPhone] = useState('');

  const [isDeleteClientModalOpen, setIsDeleteClientModalOpen] = useState(false);

  const [cart, setCart] = useState<{ id: string, product: Product, quantity: number, isGift: boolean }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [amountPaidInput, setAmountPaidInput] = useState('');

  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>({});
  
  const [addToSupplier, setAddToSupplier] = useState(true);
  const [copiedReceiptId, setCopiedReceiptId] = useState<string | null>(null);
  const [showCartMobile, setShowCartMobile] = useState(false);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

  const selectedClient = clients.find(c => c.id === selectedClientId);

  const handleCreateClient = () => {
    if (!newClientName.trim()) return;
    const newClient: Client = {
      id: Date.now().toString(),
      name: newClientName,
      phone: newClientPhone,
      orders: []
    };
    setClients(prev => [...prev, newClient]);
    setNewClientName('');
    setNewClientPhone('');
    setIsNewClientModalOpen(false);
  };

  const openEditModal = () => {
    if (selectedClient) {
      setEditClientName(selectedClient.name);
      setEditClientPhone(selectedClient.phone || '');
      setIsEditClientModalOpen(true);
    }
  };

  const handleEditClient = () => {
    if (!editClientName.trim() || !selectedClient) return;
    setClients(prev => prev.map(c => 
      c.id === selectedClient.id ? { ...c, name: editClientName, phone: editClientPhone } : c
    ));
    setIsEditClientModalOpen(false);
  };

  const handleDeleteClient = () => {
    if (!selectedClient) return;
    setClients(prev => prev.filter(c => c.id !== selectedClient.id));
    setIsDeleteClientModalOpen(false);
    setSelectedClientId(null);
    setView('LIST');
  };

  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id && !item.isGift);
      if (existing) {
        return prev.map(item => item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: Date.now().toString() + Math.random(), product, quantity: 1, isGift: false }];
    });
    setLastAddedId(product.id);
    setTimeout(() => setLastAddedId(null), 800);
  };

  const updateCartItem = (id: string, updates: Partial<any>) => {
    setCart(prev => prev.map(item => {
      if (item.id !== id) return item;
      return { ...item, ...updates };
    }).filter(item => item.quantity > 0));
  };

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const { totalSale, totalCost, profit, tithe } = useMemo(() => {
    let tSale = 0, tCost = 0;
    cart.forEach(item => {
      tCost += item.product.cost * item.quantity;
      tSale += item.isGift ? 0 : item.product.price * item.quantity;
    });
    const tProfit = tSale - tCost;
    return { totalSale: tSale, totalCost: tCost, profit: tProfit, tithe: tProfit > 0 ? tProfit * 0.10 : 0 };
  }, [cart]);

  const handleSaveOrder = () => {
    if (!selectedClient || cart.length === 0) return;

    // eslint-disable-next-line react-hooks/purity
    const orderId = editingOrderId || Date.now().toString();
    const orderDate = editingOrderId 
      ? selectedClient.orders.find(o => o.id === editingOrderId)?.date || new Date().toISOString() 
      : new Date().toISOString();

    if (addToSupplier) {
      setSupplierOrderItems(prev => {
         const next = { ...prev };
         cart.forEach(item => {
            next[item.product.id] = (next[item.product.id] || 0) + item.quantity;
         });
         return next;
      });
    }

    const newOrder: ClientOrder = {
      id: orderId,
      date: orderDate,
      items: cart.map(i => ({
        productId: i.product.id,
        quantity: i.quantity,
        isGift: i.isGift,
        priceApplied: i.isGift ? 0 : i.product.price,
        costApplied: i.product.cost
      })),
      totalValue: totalSale,
      amountPaid: parseFloat(amountPaidInput) || 0,
      profit,
      tithe
    };
    
    setClients(prev => prev.map(c => {
      if (c.id !== selectedClient.id) return c;
      if (editingOrderId) {
        return {
          ...c,
          orders: c.orders.map(o => o.id === editingOrderId ? newOrder : o)
        };
      }
      return { ...c, orders: [...c.orders, newOrder] };
    }));

    setView('DETAIL');
    setCart([]);
    setEditingOrderId(null);
    setAmountPaidInput('');
    setSearchTerm('');
  };

  const handleEditOrder = (order: ClientOrder) => {
    const itemsForCart = order.items.map(item => {
      const product = products.find(p => p.id === item.productId);
      return {
        id: Math.random().toString(),
        product: product!,
        quantity: item.quantity,
        isGift: item.isGift
      };
    }).filter(i => i.product !== undefined);

    setCart(itemsForCart);
    setEditingOrderId(order.id);
    setAmountPaidInput(order.amountPaid.toString());
    setView('EDIT_ORDER');
  };

  const handleReorder = (order: ClientOrder) => {
    setSupplierOrderItems(prev => {
      const next = { ...prev };
      order.items.forEach(item => {
        next[item.productId] = (next[item.productId] || 0) + item.quantity;
      });
      return next;
    });
    setReorderedId(order.id);
    setTimeout(() => setReorderedId(null), 2000);
  };

  const handleCopyReceipt = (order: ClientOrder, clientName: string) => {
    const itemsList = order.items.map(i => {
      const product = products.find(p => p.id === i.productId);
      const name = product?.name || 'Produto Removido';
      const giftStr = i.isGift ? ' (Brinde)' : '';
      return `${i.quantity}x ${name}${giftStr} - R$ ${(i.priceApplied * i.quantity).toFixed(2)}`;
    }).join('\n');
    const debt = Math.max(0, order.totalValue - order.amountPaid);
    const text = `*RECIBO - MIRAI SUPLEMENTOS*\n\n*Cliente:* ${clientName}\n*Data:* ${new Date(order.date).toLocaleDateString('pt-BR')}\n\n*Itens do Pedido:*\n${itemsList}\n\n*Resumo Financeiro:*\n*Total da Compra:* R$ ${order.totalValue.toFixed(2)}\n*Valor Pago:* R$ ${order.amountPaid.toFixed(2)}${debt > 0 ? `\n*Falta Pagar:* R$ ${debt.toFixed(2)}` : ''}\n\nObrigado pela preferência!`;
    navigator.clipboard.writeText(text);
    setCopiedReceiptId(order.id);
    setTimeout(() => setCopiedReceiptId(null), 2000);
  };

  const handleUpdatePayment = (orderId: string) => {
    const amount = parseFloat(paymentInputs[orderId] || '0');
    if (amount <= 0) return;
    setClients(prev => prev.map(c => {
      if (c.id !== selectedClientId) return c;
      return {
        ...c,
        orders: c.orders.map(o => o.id === orderId ? { ...o, amountPaid: o.amountPaid + amount } : o)
      };
    }));
    setPaymentInputs(prev => ({ ...prev, [orderId]: '' }));
  };

  if (view === 'LIST') {
    return (
      <div className="flex-1 overflow-auto p-4 md:p-8 bg-gray-50/30">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-black mb-1 uppercase">Clientes</h2>
              <p className="text-gray-500 text-sm font-medium">Gerencie o histórico e pagamentos</p>
            </div>
            <button 
              onClick={() => setIsNewClientModalOpen(true)}
              className="bg-red-600 text-white px-4 py-2 hover:bg-red-700 transition-colors rounded-xl font-bold uppercase tracking-wide text-sm flex items-center gap-2 shadow-sm"
            >
              <UserPlus size={18} /> <span className="hidden md:inline">Novo Cliente</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clients.map(client => {
              const totalDebt = client.orders.reduce((acc, o) => acc + Math.max(0, o.totalValue - o.amountPaid), 0);
              const ltv = client.orders.reduce((acc, o) => acc + o.totalValue, 0);
              return (
                <div 
                  key={client.id} 
                  onClick={() => { setSelectedClientId(client.id); setView('DETAIL'); }}
                  className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm hover:border-red-600 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-black text-lg text-black uppercase tracking-tight group-hover:text-red-600 transition-colors">{client.name}</h3>
                      {client.phone && <p className="text-xs text-gray-500 font-medium">{client.phone}</p>}
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg group-hover:bg-red-50 transition-colors">
                      <History size={20} className="text-gray-400 group-hover:text-red-600" />
                    </div>
                  </div>
                  
                  <div className="flex gap-4 border-t-2 border-gray-50 pt-3 mt-2">
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider mb-0.5">Pendências</p>
                      <p className={`font-mono font-bold ${totalDebt > 0 ? 'text-red-600' : 'text-green-600'}`}>R$ {totalDebt.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase font-black tracking-wider mb-0.5">Total Comprado</p>
                      <p className="font-mono font-bold text-black">R$ {ltv.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {clients.length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-500 font-medium border-2 border-dashed border-gray-200 rounded-2xl bg-white">
                Nenhum cliente cadastrado ainda.
              </div>
            )}
          </div>
        </div>

        {isNewClientModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black uppercase text-black">Novo Cliente</h3>
                <button onClick={() => setIsNewClientModalOpen(false)} className="text-gray-400 hover:text-black">
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-black uppercase text-gray-500 mb-1 block">Nome do Cliente</label>
                  <input type="text" value={newClientName} onChange={e => setNewClientName(e.target.value)} className="w-full border-2 border-gray-200 p-3 rounded-xl focus:border-red-600 outline-none font-medium text-black" placeholder="João da Silva" />
                </div>
                <div>
                  <label className="text-xs font-black uppercase text-gray-500 mb-1 block">Telefone (Opcional)</label>
                  <input type="text" value={newClientPhone} onChange={e => setNewClientPhone(e.target.value)} className="w-full border-2 border-gray-200 p-3 rounded-xl focus:border-red-600 outline-none font-medium text-black" placeholder="(00) 00000-0000" />
                </div>
                <button onClick={handleCreateClient} disabled={!newClientName} className="w-full bg-red-600 text-white font-bold uppercase py-3 rounded-xl hover:bg-red-700 disabled:opacity-50 mt-4">
                  Cadastrar Cliente
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'DETAIL' && selectedClient) {
     return (
       <div className="flex-1 overflow-auto p-4 md:p-8 bg-gray-50/30">
          <div className="max-w-4xl mx-auto">
            <button onClick={() => { setView('LIST'); setSelectedClientId(null); }} className="flex items-center gap-2 text-gray-500 hover:text-black font-bold uppercase text-xs tracking-wider mb-6 transition-colors">
              <ArrowLeft size={16} /> Voltar para lista
            </button>
            
            <div className="bg-white p-6 md:p-8 rounded-3xl border-2 border-gray-100 shadow-sm mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
               <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-3xl font-black uppercase text-black tracking-tight">{selectedClient.name}</h2>
                    <div className="flex gap-1 ml-2">
                      <button onClick={openEditModal} className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-colors group" title="Editar Cliente">
                         <Pencil size={18} className="group-hover:scale-110 transition-transform" />
                      </button>
                      <button onClick={() => setIsDeleteClientModalOpen(true)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors group" title="Excluir Cliente">
                         <Trash size={18} className="group-hover:scale-110 transition-transform" />
                      </button>
                    </div>
                  </div>
                  {selectedClient.phone && <p className="text-gray-500 font-medium tracking-wide mt-1">{selectedClient.phone}</p>}
               </div>
               <button 
                 onClick={() => { setCart([]); setView('NEW_ORDER'); }} 
                 className="bg-black text-white px-6 py-3 rounded-xl font-bold uppercase text-sm flex items-center gap-2 hover:bg-gray-800 transition-colors w-full md:w-auto justify-center shadow-md"
               >
                 <Plus size={18} /> Nova Venda
               </button>
            </div>

            <div className="space-y-6">
               <h3 className="text-lg font-black uppercase text-gray-400 tracking-widest pl-2">Histórico de Pedidos</h3>
               {selectedClient.orders.slice().reverse().map(order => {
                  const debt = Math.max(0, order.totalValue - order.amountPaid);
                  const isPaid = debt <= 0;
                  return (
                    <div key={order.id} className={`bg-white rounded-2xl border-2 p-5 shadow-sm transition-all ${isPaid ? 'border-gray-100' : 'border-red-100'}`}>
                       <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
                         <div>
                           <p className="text-xs font-black uppercase tracking-wider text-gray-400 mb-1">{new Date(order.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                           <h4 className="font-mono text-2xl font-black text-black">R$ {order.totalValue.toFixed(2)}</h4>
                           <div className="flex flex-col items-start gap-2 mt-2">
                             <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-sm ${isPaid ? 'bg-black text-white' : 'bg-red-600 text-white'}`}>
                               {isPaid ? 'Pagamento Concluído' : 'Aberto / Falta Pagar'}
                             </span>
                             <button onClick={() => handleCopyReceipt(order, selectedClient.name)} className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-gray-100 px-2 py-1 rounded-md text-gray-600 hover:bg-gray-200 transition-colors">
                               <FileText size={12} /> {copiedReceiptId === order.id ? 'Recibo Copiado!' : 'Copiar Recibo'}
                             </button>
                             <button onClick={() => handleEditOrder(order)} className="flex items-center gap-1.5 text-[10px] font-black uppercase bg-gray-50 px-2 py-1 rounded-md text-black hover:bg-gray-200 transition-colors border border-gray-100 shadow-sm">
                               <Pencil size={12} /> Editar Pedido
                             </button>
                             <button onClick={() => handleReorder(order)} className={`flex items-center gap-1.5 text-[10px] font-black uppercase px-2 py-1 rounded-md transition-all border shadow-sm ${reorderedId === order.id ? 'bg-green-600 text-white border-green-600' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}>
                               <ShoppingBag size={12} /> {reorderedId === order.id ? 'Adicionado aos Pedidos!' : 'Re-pedir p/ Fornecedor'}
                             </button>
                           </div>
                         </div>

                         <div className="flex gap-4 md:text-right bg-gray-50 p-4 rounded-xl border border-gray-200">
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">Despesa / Custo</p>
                              <p className="font-mono font-bold text-gray-600">R$ {(order.totalValue - order.profit).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">Lucro</p>
                              <p className="font-mono font-bold text-black">R$ {order.profit.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-wider text-red-600 mb-1">Dízimo</p>
                              <p className="font-mono font-bold text-red-600">R$ {order.tithe.toFixed(2)}</p>
                            </div>
                         </div>
                       </div>

                       <div className="mb-6">
                         <p className="text-xs font-black uppercase text-gray-400 mb-3 border-b-2 border-gray-50 pb-2">Itens Solicitados</p>
                         <ul className="space-y-2">
                           {order.items.map((item, idx) => {
                             const product = products.find(p => p.id === item.productId);
                             return (
                               <li key={idx} className="flex gap-2 text-sm justify-between items-start">
                                  <div className="flex gap-2 items-start">
                                    <span className="font-bold text-gray-900 bg-gray-100 px-1.5 rounded text-xs">{item.quantity}x</span>
                                    <span className="font-medium text-black">
                                       {product?.name || 'Produto Removido do Sistema'}
                                       {item.isGift && <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded-sm"><Gift size={12}/> Brinde (Sem Custo pro Cliente)</span>}
                                    </span>
                                  </div>
                                  <span className="font-mono text-gray-500 font-bold text-xs whitespace-nowrap">R$ {(item.priceApplied * item.quantity).toFixed(2)}</span>
                               </li>
                             )
                           })}
                         </ul>
                       </div>

                       {!isPaid && (
                         <div className="bg-red-50/50 p-4 rounded-xl border border-red-100 flex flex-col md:flex-row items-center gap-4 justify-between">
                            <div>
                              <p className="text-xs font-bold uppercase text-red-800">Falta Pagar</p>
                              <p className="font-mono text-xl font-black text-red-600">R$ {debt.toFixed(2)}</p>
                            </div>
                            <div className="flex w-full md:w-auto gap-2">
                              <input 
                                type="number" 
                                placeholder={`Ex: ${debt}`} 
                                value={paymentInputs[order.id] || ''}
                                onChange={(e) => setPaymentInputs(prev => ({...prev, [order.id]: e.target.value}))}
                                className="w-full md:w-32 border-2 border-white bg-white p-3 rounded-xl outline-none focus:border-red-600 font-mono text-black shadow-sm"
                              />
                              <button 
                                onClick={() => handleUpdatePayment(order.id)}
                                disabled={!paymentInputs[order.id]}
                                className="bg-red-600 text-white font-bold uppercase px-4 rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm whitespace-nowrap"
                              >
                                Pagar
                              </button>
                            </div>
                         </div>
                       )}
                    </div>
                  );
               })}
               {selectedClient.orders.length === 0 && (
                 <div className="text-center py-12 text-gray-500 font-medium bg-white rounded-2xl border-2 border-dashed border-gray-200">
                   Nenhuma venda registrada para este cliente.
                 </div>
               )}
            </div>
          </div>

          {/* Edit Client Modal */}
          {isEditClientModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-black uppercase text-black">Editar Cliente</h3>
                  <button onClick={() => setIsEditClientModalOpen(false)} className="text-gray-400 hover:text-black">
                    <X size={24} />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-black uppercase text-gray-500 mb-1 block">Nome do Cliente</label>
                    <input type="text" value={editClientName} onChange={e => setEditClientName(e.target.value)} className="w-full border-2 border-gray-200 p-3 rounded-xl focus:border-red-600 outline-none font-medium text-black" placeholder="João da Silva" />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-gray-500 mb-1 block">Telefone (Opcional)</label>
                    <input type="text" value={editClientPhone} onChange={e => setEditClientPhone(e.target.value)} className="w-full border-2 border-gray-200 p-3 rounded-xl focus:border-red-600 outline-none font-medium text-black" placeholder="(00) 00000-0000" />
                  </div>
                  <button onClick={handleEditClient} disabled={!editClientName} className="w-full bg-black text-white font-bold uppercase py-3 rounded-xl hover:bg-gray-800 disabled:opacity-50 mt-4">
                    Salvar Alterações
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Client Modal */}
          {isDeleteClientModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-black uppercase text-red-600 mb-2">Excluir Cliente?</h3>
                    <p className="text-sm font-medium text-gray-600">Tem certeza que deseja excluir <strong>{selectedClient.name}</strong>? Se houver histórico de pedidos e pendências financeiras e você exclui-lo, essas informações serão perdidas permanentemente.</p>
                  </div>
                  <button onClick={() => setIsDeleteClientModalOpen(false)} className="text-gray-400 hover:text-black shrink-0">
                    <X size={24} />
                  </button>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setIsDeleteClientModalOpen(false)} className="flex-1 bg-gray-100 text-black font-bold uppercase py-3 rounded-xl hover:bg-gray-200">
                    Cancelar
                  </button>
                  <button onClick={handleDeleteClient} className="flex-1 bg-red-600 text-white font-bold uppercase py-3 rounded-xl hover:bg-red-700">
                    Sim, Excluir
                  </button>
                </div>
              </div>
            </div>
          )}

       </div>
     );
  }

  if ((view === 'NEW_ORDER' || view === 'EDIT_ORDER') && selectedClient) {
    return (
      <div className="flex-1 overflow-hidden bg-gray-50/30 flex flex-col md:flex-row h-full">
         <div className="flex-1 flex flex-col h-full overflow-hidden p-4 md:p-8">
            <button 
              onClick={() => { setView('DETAIL'); setShowCartMobile(false); setEditingOrderId(null); setCart([]); }} 
              className="flex items-center gap-2 text-gray-400 hover:text-black font-black uppercase text-[10px] tracking-widest mb-4 transition-colors w-fit"
            >
              <ArrowLeft size={14} /> Voltar
            </button>
            <div className="mb-4">
              <h2 className="text-xl font-black tracking-tight text-black uppercase leading-tight">
                {view === 'EDIT_ORDER' ? 'Editando Pedido - ' : 'Venda p/ '} {selectedClient.name}
              </h2>
              <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                {view === 'EDIT_ORDER' ? 'Ajuste os itens do pedido' : 'Selecione os suplementos abaixo'}
              </p>
            </div>
            
            <div className="relative mb-4">
              <Search className="absolute left-4 top-3 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar suplemento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border-2 border-gray-100 rounded-2xl focus:border-red-600 text-black font-bold bg-white outline-none transition-all shadow-sm text-sm"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-44 md:pb-0 scrollbar-hide">
              {filteredProducts.map(product => {
                const isJustAdded = lastAddedId === product.id;
                return (
                  <div key={product.id} className={`bg-white p-5 rounded-2xl shadow-sm border-2 transition-all duration-300 flex justify-between items-center gap-4 ${isJustAdded ? 'border-green-500 bg-green-50 scale-[1.02]' : 'border-gray-50 hover:border-gray-200'}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-black text-sm leading-tight mb-1.5 line-clamp-2">{product.name}</p>
                      <p className="font-mono text-gray-400 text-[10px] font-black uppercase tracking-wider">R$ {product.price.toFixed(2)}</p>
                    </div>
                    <button 
                      onClick={() => handleAddToCart(product)}
                      className={`flex-shrink-0 w-12 h-12 rounded-xl transition-all shadow-md active:scale-90 flex items-center justify-center ${isJustAdded ? 'bg-green-600 text-white' : 'bg-black text-white hover:bg-gray-800'}`}
                    >
                      {isJustAdded ? <Check size={22} /> : <Plus size={22} />}
                    </button>
                  </div>
                );
              })}
              {filteredProducts.length === 0 && (
                <div className="text-center py-10 bg-white rounded-2xl border-2 border-dashed border-gray-100">
                  <p className="text-gray-400 text-xs font-black uppercase">Nenhum produto encontrado</p>
                </div>
              )}
            </div>
         </div>

         {/* Cart Panel - Mobile Toggle Bar */}
         <div className="md:hidden fixed bottom-24 left-0 right-0 z-[60] px-4 pointer-events-none">
            <button 
              onClick={() => {
                setShowCartMobile(true);
                // Vibration feedback if available
                if (window.navigator && window.navigator.vibrate) {
                  window.navigator.vibrate(10);
                }
              }}
              className="w-full bg-red-600 text-white p-4 py-4.5 rounded-2xl shadow-[0_8px_30px_rgb(185,28,28,0.4)] flex justify-between items-center font-black uppercase text-[11px] tracking-widest border-2 border-red-500 active:scale-95 transition-all pointer-events-auto"
            >
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="animate-bounce" />
                <span>{cart.length} {cart.length === 1 ? 'Suplemento' : 'Suplementos'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-black/10 px-3 py-1.5 rounded-xl font-mono text-xs">R$ {totalSale.toFixed(2)}</span>
                <span className="bg-white text-red-600 px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-sm">
                  VER ITENS
                </span>
              </div>
            </button>
         </div>

         {/* Cart Side Panel / Mobile Overlay */}
         <div className={`
           fixed md:static inset-0 md:inset-auto md:w-96 z-[100] md:z-20
           transition-all duration-300 ease-in-out
           ${showCartMobile ? 'visible pointer-events-auto' : 'invisible pointer-events-none md:visible md:pointer-events-auto'}
         `}>
            {/* Mobile Backdrop */}
            <div className={`md:hidden absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-300 ${showCartMobile ? 'opacity-100' : 'opacity-0'}`} onClick={() => setShowCartMobile(false)} />
            
            <div className={`
              bg-white h-[98vh] md:h-auto md:max-h-[calc(100vh-40px)] md:sticky md:top-5 md:m-5 rounded-t-[3.5rem] md:rounded-[2.5rem] shadow-2xl md:shadow-lg p-6 flex flex-col pt-8 pb-12
              transition-transform duration-300 ease-out
              fixed md:static bottom-0 left-0 right-0
              ${showCartMobile ? 'translate-y-0' : 'translate-y-full md:translate-y-0'}
            `}>
              <div className="w-16 h-1.5 bg-gray-100 rounded-full mx-auto mb-6 md:hidden" />
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-2xl font-black text-black uppercase tracking-tighter flex items-center gap-2">
                    <ShoppingBag size={28} className="text-red-600" /> Seu Carrinho
                  </h3>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Confira sua seleção</p>
                </div>
                <button onClick={() => setShowCartMobile(false)} className="p-3.5 bg-gray-100 rounded-full text-gray-500 active:scale-95 transition-transform hover:bg-gray-200">
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-1 min-h-0 scrollbar-hide">
                {cart.length === 0 ? (
                  <div className="text-center py-20 flex flex-col items-center gap-4">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-200">
                      <ShoppingBag size={40} />
                    </div>
                    <div>
                      <p className="text-black font-black uppercase text-xs">Carrinho Vazio</p>
                      <p className="text-gray-400 font-bold uppercase text-[9px] tracking-widest mt-1">Adicione produtos</p>
                    </div>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.id} className="bg-gray-50/50 border-2 border-gray-100 p-4 rounded-3xl group">
                      <div className="flex justify-between items-start mb-3 gap-3">
                        <p className="font-black text-black text-[14px] leading-tight flex-1 uppercase tracking-tight">{item.product.name}</p>
                        <button 
                          onClick={() => updateCartItem(item.id, { quantity: 0 })}
                          className="text-gray-300 hover:text-red-600 p-1"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <div className="flex items-center gap-1.5 bg-white rounded-2xl p-1 shadow-sm border border-gray-100">
                          <button onClick={() => updateCartItem(item.id, { quantity: item.quantity - 1 })} className="w-9 h-9 flex items-center justify-center bg-gray-50 rounded-xl hover:bg-black hover:text-white transition-all"><Minus size={14} /></button>
                          <span className="font-black text-sm w-8 text-center">{item.quantity}</span>
                          <button onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })} className="w-9 h-9 flex items-center justify-center bg-gray-50 rounded-xl hover:bg-black hover:text-white transition-all"><Plus size={14} /></button>
                        </div>
                        <button 
                          onClick={() => updateCartItem(item.id, { isGift: !item.isGift })}
                          className={`flex items-center gap-2 text-[11px] font-black uppercase px-4 py-2.5 rounded-2xl border-2 transition-all shadow-sm ${item.isGift ? 'bg-red-600 text-white border-red-600 shadow-md scale-105' : 'bg-white text-gray-400 border-gray-100'}`}
                        >
                          <Gift size={15} /> {item.isGift ? 'É Brinde' : 'Venda?'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-3 border-t-2 border-gray-50">
                 <div className="space-y-1">
                   <div className="flex justify-between items-center text-[9px] font-black uppercase text-gray-400 tracking-widest">
                     <span>Custo Total</span>
                     <span className="font-mono text-gray-500">R$ {totalCost.toFixed(2)}</span>
                   </div>
                   <div className="flex justify-between items-center text-[9px] font-black uppercase text-gray-400 tracking-widest">
                     <span>Lucro Estimado</span>
                     <span className={`font-mono ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>R$ {profit.toFixed(2)}</span>
                   </div>
                   <div className="flex justify-between items-center text-[9px] font-black uppercase text-red-600 tracking-widest">
                     <span>Dízimo (10%)</span>
                     <span className="font-mono">R$ {tithe.toFixed(2)}</span>
                   </div>
                 </div>

                 <div className="flex justify-between items-end py-2 border-y-2 border-gray-50 my-1">
                   <span className="text-[10px] font-black text-black uppercase tracking-widest">Total Cliente</span>
                   <span className="font-mono text-xl font-black text-black">R$ {totalSale.toFixed(2)}</span>
                 </div>
                 
                 <div className="py-1">
                   <label className="text-[9px] font-black uppercase text-gray-400 tracking-widest mb-1 block">Valor Recebido (R$)</label>
                   <input 
                     type="number" 
                     placeholder={`Ex: ${totalSale}`} 
                     value={amountPaidInput}
                     onChange={e => setAmountPaidInput(e.target.value)}
                     className="w-full bg-gray-50 border-2 border-gray-100 p-3 rounded-xl outline-none focus:border-red-600 font-mono font-black text-black text-lg shadow-inner transition-colors"
                   />
                 </div>

                 <label className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl border border-gray-100 cursor-pointer group">
                   <input type="checkbox" checked={addToSupplier} onChange={(e) => setAddToSupplier(e.target.checked)} className="accent-red-600 w-4 h-4 cursor-pointer" />
                   <span className="text-[9px] font-black uppercase text-gray-500 leading-tight">Incluir no <strong className="text-black group-hover:text-red-600 transition-colors font-black">Pedido Fornecedor</strong></span>
                 </label>

                 <button 
                   onClick={() => {
                     handleSaveOrder();
                     setShowCartMobile(false);
                   }}
                   disabled={cart.length === 0}
                   className="w-full bg-red-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest flex justify-center items-center gap-3 hover:bg-red-700 disabled:opacity-30 transition-all shadow-xl active:scale-95 text-xs mb-10"
                 >
                   <Check size={20} /> {view === 'EDIT_ORDER' ? 'Salvar Alterações' : 'Finalizar Venda'}
                 </button>
              </div>
            </div>
         </div>
      </div>
    );
  }

  return null;
}
