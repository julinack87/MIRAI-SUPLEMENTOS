'use client';

import { useState } from 'react';
import { Product } from '@/lib/types';
import { ShoppingCart, Plus, Minus, Check, ArrowRight, DollarSign, TrendingUp, Sparkles, Trash2 } from 'lucide-react';

interface SupplierOrderProps {
  products: Product[];
  orderItems: Record<string, number>; // productId -> quantity
  setOrderItems: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

export function SupplierOrder({ products, orderItems, setOrderItems }: SupplierOrderProps) {
  const [successMsg, setSuccessMsg] = useState(false);

  // Helper to change quantity
  const handleQuantityChange = (productId: string, delta: number) => {
    setOrderItems(prev => {
      const current = prev[productId] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleClearOrder = () => {
    setOrderItems({});
  };

  // Process order (Adds to inventory stocks)
  const handleConfirmSupplierOrder = () => {
    const activeItems = Object.entries(orderItems).filter(([_, qty]) => qty > 0);
    if (activeItems.length === 0) return;

    // Mutate and save product stock
    const productsCopy = [...products];
    activeItems.forEach(([id, qty]) => {
      const idx = productsCopy.findIndex(p => p.id === id);
      if (idx !== -1) {
        productsCopy[idx].stock += qty;
      }
    });

    // Save and clear
    localStorage.setItem('studio_integrado_products_v2', JSON.stringify(productsCopy));
    setOrderItems({});
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 4000);
    
    // Refresh page or trigger callback
    window.location.reload(); // Simple way to coordinate full localStorage reload since state is lifted
  };

  // Calculations for summary
  const selectedEntries = Object.entries(orderItems).map(([id, qty]) => {
    const prod = products.find(p => p.id === id);
    return { product: prod, quantity: qty };
  }).filter(item => item.product !== undefined) as { product: Product, quantity: number }[];

  const totalCost = selectedEntries.reduce((sum, item) => sum + (item.product.costPrice * item.quantity), 0);
  const totalFutureRetail = selectedEntries.reduce((sum, item) => sum + (item.product.salePrice * item.quantity), 0);
  const estimatedProfit = Math.max(0, totalFutureRetail - totalCost);
  const estimatedTithe = estimatedProfit * 0.10;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:flex lg:gap-6 space-y-6 lg:space-y-0 h-full">
      {/* Products choosing list */}
      <div className="flex-1 space-y-4">
        <div>
          <h2 className="text-xl font-black text-gray-950 uppercase tracking-tight">Fazer Pedido de Reposição</h2>
          <p className="text-xs text-gray-500 font-medium">Selecione os suplementos que deseja encomendar do fornecedor para reabastecer o estoque.</p>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-4 rounded-xl text-xs font-bold flex items-center gap-2 animate-bounce">
            <Check size={16} />
            Estoque reabastecido com sucesso! A planilha de produtos foi atualizada.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {products.length === 0 ? (
            <div className="col-span-full border border-dashed border-gray-200 rounded-xl p-8 text-center text-sm text-gray-400">
              Nenhum produto cadastrado na planilha ainda. Por favor, adicione na primeira aba.
            </div>
          ) : (
            products.map((p) => {
              const qty = orderItems[p.id] || 0;
              return (
                <div key={p.id} id={`supplier-item-${p.id}`} className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-col justify-between gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-wide">{p.brand}</p>
                      <h4 className="text-sm font-bold text-gray-900 mt-0.5">{p.name}</h4>
                    </div>
                    <span className="text-[10px] font-bold uppercase text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                      Estoque: {p.stock} un
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-100/50 pt-3">
                    <div>
                      <p className="text-[8px] text-gray-400 font-bold uppercase">Preço de Custo</p>
                      <p className="text-sm font-extrabold text-gray-900">R$ {p.costPrice.toFixed(2)}</p>
                    </div>

                    <div className="flex items-center gap-2.5 bg-gray-50 border border-gray-150 rounded-lg p-1">
                      <button
                        onClick={() => handleQuantityChange(p.id, -1)}
                        className="p-1 hover:bg-gray-200 text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-xs font-black w-6 text-center text-gray-800">{qty}</span>
                      <button
                        onClick={() => handleQuantityChange(p.id, 1)}
                        className="p-1 hover:bg-gray-200 text-gray-600 rounded-md transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Checkout Sidebar Summary Panel */}
      <div className="w-full lg:w-96 flex flex-col">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-md p-5 flex flex-col h-full space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="flex items-center gap-2 font-black text-gray-950 uppercase tracking-tight text-sm">
              <ShoppingCart size={16} className="text-red-600" />
              Resumo do Pedido
            </h3>
            {selectedEntries.length > 0 && (
              <button
                onClick={handleClearOrder}
                className="text-xs text-gray-400 hover:text-red-600 font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 size={12} />
                Limpar
              </button>
            )}
          </div>

          {/* Cart items list */}
          <div className="flex-1 overflow-y-auto max-h-48 lg:max-h-[300px] divide-y divide-gray-55 space-y-2 pr-1">
            {selectedEntries.length === 0 ? (
              <div className="py-8 font-medium text-xs text-gray-400 text-center">
                Selecione as quantidades dos produtos ao lado para montar a carga de reposição.
              </div>
            ) : (
              selectedEntries.map(({ product, quantity }) => (
                <div key={product.id} className="flex justify-between items-center text-xs py-2">
                  <div>
                    <p className="font-extrabold text-gray-800">{product.name}</p>
                    <p className="text-[10px] text-gray-400">{quantity} un x R$ {product.costPrice.toFixed(2)} (Custo)</p>
                  </div>
                  <span className="font-bold text-gray-900">R$ {(product.costPrice * quantity).toFixed(2)}</span>
                </div>
              ))
            )}
          </div>

          {/* Financial Breakdown Module - EXACT COMPILATION DEMANDED BY USER */}
          <div id="supplier-order-breakdown" className="bg-gray-50 rounded-xl p-4 border border-gray-150 space-y-3">
            {/* Total value of the order - actual invoice */}
            <div className="flex justify-between items-center text-xs border-b border-gray-200/60 pb-2.5">
              <div className="flex items-center gap-1.5">
                <DollarSign size={14} className="text-gray-500" />
                <span className="font-bold text-gray-550">VALOR DO PEDIDO (Custo):</span>
              </div>
              <span className="font-black text-sm text-gray-950">
                R$ {totalCost.toFixed(2)}
              </span>
            </div>

            {/* Prospective revenue */}
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-gray-400 font-bold uppercase tracking-wider">Venda Futura Estimada:</span>
              <span className="font-bold text-red-600">R$ {totalFutureRetail.toFixed(2)}</span>
            </div>

            {/* Simulated client style layout: despesa, lucro, dízimo */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/50">
              <div className="bg-white p-2 rounded-lg border border-gray-100 flex flex-col justify-between">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Lucro Bruto:</span>
                <span className="text-xs font-black text-emerald-600 mt-1 flex items-center gap-1">
                  <TrendingUp size={12} />
                  R$ {estimatedProfit.toFixed(2)}
                </span>
              </div>

              <div className="bg-white p-2 rounded-lg border border-gray-100 flex flex-col justify-between">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Dízimo (10%):</span>
                <span className="text-xs font-black text-amber-600 mt-1 flex items-center gap-0.5">
                  <Sparkles size={11} />
                  R$ {estimatedTithe.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-[9px] text-gray-400 leading-tight pt-1">
              * O valor do dízimo é calculado como 10% sobre o lucro bruto estimado ({estimatedProfit > 0 ? 'R$ ' + estimatedProfit.toFixed(2) : 'R$ 0.00'}) quando revendido a preço de varejo.
            </p>
          </div>

          <button
            onClick={handleConfirmSupplierOrder}
            disabled={selectedEntries.length === 0}
            className={`w-full py-3 rounded-xl font-bold text-sm tracking-tight flex items-center justify-center gap-2 transition-all cursor-pointer ${
              selectedEntries.length > 0
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/10'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            Confirmar Pedido & Reabastecer
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
