import { useState, useMemo } from 'react';
import { Product } from '@/lib/types';
import { Plus, Minus, Copy, Check, ShoppingBag, X, Eye, Trash2 } from 'lucide-react';

export function SupplierOrder({ 
  products, 
  orderItems, 
  setOrderItems 
}: { 
  products: Product[],
  orderItems: Record<string, number>,
  setOrderItems: React.Dispatch<React.SetStateAction<Record<string, number>>>
}) {
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const orderTotalCost = useMemo(() => {
    return Object.entries(orderItems).reduce((total, [id, qty]) => {
      const product = products.find(p => p.id === id);
      return total + (product ? product.cost * qty : 0);
    }, 0);
  }, [orderItems, products]);

  const totalItemsQuantity = useMemo(() => {
    return Object.values(orderItems).reduce((sum, qty) => sum + qty, 0);
  }, [orderItems]);

  const handleUpdateQty = (id: string, delta: number) => {
    setOrderItems(prev => {
      const current = prev[id] || 0;
      const updated = Math.max(0, current + delta);
      const newItems = { ...prev };
      if (updated === 0) {
        delete newItems[id];
      } else {
        newItems[id] = updated;
      }
      return newItems;
    });
  };

  const handleClearOrder = () => {
    setOrderItems({});
  };

  const copyOrderToClipboard = () => {
    const itemsList = Object.entries(orderItems).map(([id, qty]) => {
      const product = products.find(p => p.id === id);
      return `${qty}x ${product?.name}`;
    }).join('\n');

    const text = `*Pedido de Suplementos - Mirai Suplementos*\n\n${itemsList}\n\n*Total de Itens:* ${totalItemsQuantity}\n*Custo Total Esperado:* R$ ${orderTotalCost.toFixed(2)}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderSummaryContent = () => (
    <>
      <div className="flex-1 overflow-y-auto space-y-3 mb-6 min-h-[150px]">
         {Object.entries(orderItems).length === 0 ? (
            <p className="text-sm text-gray-500 italic">Selecione itens para montar seu pedido.</p>
         ) : (
           Object.entries(orderItems).map(([id, qty]) => {
             const product = products.find(p => p.id === id);
             return (
                <div key={id} className="flex gap-2 text-sm items-start">
                  <span className="font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded shrink-0">{qty}x</span>
                  <span className="text-black font-medium leading-tight line-clamp-2" title={product?.name}>{product?.name}</span>
                </div>
             )
           })
         )}
      </div>
      
      <div className="border-t border-gray-200 pt-4 mb-4">
         <div className="flex justify-between items-end mb-2">
           <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Total de Itens</span>
           <span className="text-lg font-bold text-black block">{totalItemsQuantity}</span>
         </div>
         <div className="flex justify-between items-end">
           <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Custo Estimado</span>
           <span className="text-xl font-black text-black font-mono block">R$ {orderTotalCost.toFixed(2)}</span>
         </div>
      </div>
      
      <button 
         onClick={copyOrderToClipboard}
         disabled={Object.entries(orderItems).length === 0}
         className="w-full py-3.5 bg-red-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-700 disabled:opacity-50 transition-colors uppercase tracking-wide text-sm shadow-md"
      >
         {copied ? <Check size={18} /> : <Copy size={18} />}
         {copied ? 'LISTA COPIADA!' : 'COPIAR PEDIDO'}
      </button>
    </>
  );

  return (
    <div className="flex-1 overflow-auto p-4 md:p-8 flex flex-col md:flex-row gap-6 bg-gray-50/30 relative">
      <div className="flex-1 pb-24 md:pb-0">
         <h2 className="text-2xl font-black tracking-tight text-black mb-2 uppercase">Montar Pedido</h2>
         <p className="text-gray-500 mb-6 text-sm md:text-base font-medium">Selecione as quantidades para envio ao fornecedor.</p>
         
         <input
           type="text"
           placeholder="Buscar suplemento..."
           value={searchTerm}
           onChange={(e) => setSearchTerm(e.target.value)}
           className="w-full mb-6 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-600 focus:border-red-600 text-black font-medium bg-white outline-none transition-colors shadow-sm"
         />
         
         <div className="space-y-3">
           {filteredProducts.map(product => {
             const qty = orderItems[product.id] || 0;
             return (
               <div key={product.id} className={`bg-white p-4 rounded-xl shadow-sm border-2 transition-colors flex justify-between items-center gap-4 ${qty > 0 ? 'border-red-600 bg-red-50/10' : 'border-gray-100'}`}>
                 <div className="flex-1 min-w-0">
                   <p className="font-bold text-black text-sm md:text-base line-clamp-2 md:line-clamp-none leading-tight mb-1">{product.name}</p>
                   <p className="font-mono text-gray-500 text-xs font-semibold">Custo: R$ {product.cost.toFixed(2)}</p>
                 </div>
                 <div className="flex items-center gap-3 bg-gray-50 p-1.5 rounded-lg border border-gray-200 shrink-0">
                   <button onClick={() => handleUpdateQty(product.id, -1)} className="p-1 text-black hover:text-red-600 hover:bg-white rounded transition-colors shadow-sm">
                     <Minus size={18} />
                   </button>
                   <span className="w-6 text-center font-black text-black text-sm">{qty}</span>
                   <button onClick={() => handleUpdateQty(product.id, 1)} className="p-1 text-black hover:text-red-600 hover:bg-white rounded transition-colors shadow-sm">
                     <Plus size={18} />
                   </button>
                 </div>
               </div>
             )
           })}
           {filteredProducts.length === 0 && (
             <p className="text-center text-gray-500 py-8 text-sm font-medium">Nenhum produto encontrado com esse nome.</p>
           )}
         </div>
      </div>
      
      {/* Desktop Summary Side Panel */}
      <div className="hidden md:block w-80 shrink-0">
         <div className="bg-white rounded-2xl shadow-xl border border-gray-200 sticky top-4 p-6 flex flex-col h-[calc(100vh-140px)]">
           <div className="flex justify-between items-center mb-6">
             <h3 className="text-lg font-black text-black flex items-center gap-2 uppercase">
               <ShoppingBag size={20} className="text-red-600" /> Resumo
             </h3>
             {Object.entries(orderItems).length > 0 && (
               <button 
                 onClick={handleClearOrder}
                 className="text-[10px] font-black text-gray-400 hover:text-red-600 flex items-center gap-1 uppercase tracking-tighter transition-colors group"
               >
                 <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
                 Limpar
               </button>
             )}
           </div>
           {renderSummaryContent()}
         </div>
      </div>

      {/* Mobile Ver Pedido FAB button */}
      {totalItemsQuantity > 0 && !isModalOpen && (
        <div className="md:hidden fixed bottom-[80px] left-0 right-0 p-4 z-20 pointer-events-none">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full bg-red-600 text-white p-4 rounded-2xl shadow-[0_8px_30px_rgba(220,38,38,0.4)] pointer-events-auto flex items-center justify-between transition-transform active:scale-95"
          >
            <div className="flex items-center gap-2 font-bold uppercase tracking-wide">
              <Eye size={20} />
              <span>Ver Pedido</span>
            </div>
            <div className="bg-white text-red-600 px-3 py-1 rounded-lg text-sm font-black shadow-sm">
              {totalItemsQuantity} {totalItemsQuantity === 1 ? 'item' : 'itens'}
            </div>
          </button>
        </div>
      )}

      {/* Mobile Modal Summary */}
      {isModalOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end flex-col p-0">
          <div className="bg-white w-full rounded-t-3xl p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] animate-in slide-in-from-bottom-5 duration-200 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h3 className="text-xl font-black text-black flex items-center gap-2 uppercase tracking-tight">
                  <ShoppingBag size={24} className="text-red-600" /> Resumo
                </h3>
                {Object.entries(orderItems).length > 0 && (
                  <button 
                    onClick={handleClearOrder}
                    className="text-[10px] font-black text-gray-400 border border-gray-100 px-2 py-1 rounded-lg flex items-center gap-1 uppercase tracking-tighter"
                  >
                    <Trash2 size={12} /> Limpar
                  </button>
                )}
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-black rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            {renderSummaryContent()}
          </div>
        </div>
      )}
    </div>
  )
}
