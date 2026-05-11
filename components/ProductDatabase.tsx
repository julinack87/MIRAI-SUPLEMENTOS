import { useState } from 'react';
import { Product } from '@/lib/types';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';

export function ProductDatabase({ 
  products, 
  setProducts 
}: { 
  products: Product[], 
  setProducts: (p: Product[]) => void 
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Product>>({});
  const [isAdding, setIsAdding] = useState(false);
  const [newForm, setNewForm] = useState<Partial<Product>>({ name: '', cost: 0, price: 0 });

  const handleSaveEdit = () => {
    if (!editForm.name || editForm.cost === undefined || editForm.price === undefined) return;
    setProducts(products.map(p => p.id === editingId ? { ...p, ...editForm } as Product : p));
    setEditingId(null);
  };

  const handleAdd = () => {
    if (!newForm.name || newForm.cost === undefined || newForm.price === undefined) return;
    const newProduct: Product = {
      id: Date.now().toString(),
      name: newForm.name,
      cost: Number(newForm.cost),
      price: Number(newForm.price)
    };
    setProducts([...products, newProduct]);
    setIsAdding(false);
    setNewForm({ name: '', cost: 0, price: 0 });
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      setProducts(products.filter(p => p.id !== id));
    }
  };

  return (
    <div className="flex-1 overflow-auto p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6 md:mb-8">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900">Planilha de Suplementos</h2>
            <p className="text-gray-500 mt-1 text-sm md:text-base">Gerencie os custos e preços de venda dos seus produtos.</p>
          </div>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center justify-center gap-2 bg-gray-900 text-white px-4 py-3 md:py-2.5 rounded-xl hover:bg-gray-800 transition-colors shadow-sm"
          >
            <Plus size={18} />
            <span className="font-medium">Adicionar Produto</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[700px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Produto</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Custo (R$)</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preço de Venda (R$)</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isAdding && (
                <tr className="bg-blue-50/50">
                  <td className="px-6 py-4">
                    <input 
                      type="text" 
                      value={newForm.name} 
                      onChange={e => setNewForm({...newForm, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      placeholder="Nome do produto"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <input 
                      type="number" 
                      value={newForm.cost || ''} 
                      onChange={e => setNewForm({...newForm, cost: Number(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-900"
                      placeholder="0.00"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <input 
                      type="number" 
                      value={newForm.price || ''} 
                      onChange={e => setNewForm({...newForm, price: Number(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-900"
                      placeholder="0.00"
                    />
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={handleAdd} className="p-2 text-green-600 hover:bg-green-50 rounded-md transition-colors">
                      <Check size={18} />
                    </button>
                    <button onClick={() => setIsAdding(false)} className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors">
                      <X size={18} />
                    </button>
                  </td>
                </tr>
              )}
              {products.map(product => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                  {editingId === product.id ? (
                    <>
                      <td className="px-6 py-4">
                        <input 
                          type="text" 
                          value={editForm.name} 
                          onChange={e => setEditForm({...editForm, name: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <input 
                          type="number" 
                          value={editForm.cost} 
                          onChange={e => setEditForm({...editForm, cost: Number(e.target.value)})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-900"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <input 
                          type="number" 
                          value={editForm.price} 
                          onChange={e => setEditForm({...editForm, price: Number(e.target.value)})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-900"
                        />
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button onClick={handleSaveEdit} className="p-2 text-green-600 hover:bg-green-50 rounded-md transition-colors">
                          <Check size={18} />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors">
                          <X size={18} />
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-6 py-4 font-medium text-gray-900">{product.name}</td>
                      <td className="px-6 py-4 font-mono text-gray-600">R$ {product.cost.toFixed(2)}</td>
                      <td className="px-6 py-4 font-mono text-gray-600">R$ {product.price.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => { setEditingId(product.id); setEditForm(product); }} 
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(product.id)} 
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {products.length === 0 && !isAdding && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    Nenhum produto cadastrado. Adicione produtos para começar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>
  );
}
