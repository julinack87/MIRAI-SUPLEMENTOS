'use client';

import { useState } from 'react';
import { Product } from '@/lib/types';
import { Edit2, Plus, Search, Trash2, X, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';

interface ProductDatabaseProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

export function ProductDatabase({ products, setProducts }: ProductDatabaseProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('');

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setName('');
    setBrand('');
    setCostPrice('');
    setSalePrice('');
    setStock('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setBrand(product.brand);
    setCostPrice(product.costPrice.toString());
    setSalePrice(product.salePrice.toString());
    setStock(product.stock.toString());
    setIsModalOpen(true);
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      const updated = products.filter(p => p.id !== id);
      setProducts(updated);
      localStorage.setItem('studio_integrado_products_v2', JSON.stringify(updated));
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();

    const costNum = parseFloat(costPrice) || 0;
    const saleNum = parseFloat(salePrice) || 0;
    const stockNum = parseInt(stock) || 0;

    let updatedProducts: Product[];

    if (editingProduct) {
      updatedProducts = products.map(p => 
        p.id === editingProduct.id 
          ? { ...p, name, brand, costPrice: costNum, salePrice: saleNum, stock: stockNum }
          : p
      );
    } else {
      const newProduct: Product = {
        id: Math.random().toString(36).substring(2, 9),
        name,
        brand: brand || 'Sem Marca',
        costPrice: costNum,
        salePrice: saleNum,
        stock: stockNum,
      };
      updatedProducts = [...products, newProduct];
    }

    setProducts(updatedProducts);
    localStorage.setItem('studio_integrado_products_v2', JSON.stringify(updatedProducts));
    setIsModalOpen(false);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.brand.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Inventory Evaluation Metrics
  const totalCostValue = products.reduce((sum, p) => sum + (p.costPrice * p.stock), 0);
  const totalSaleValue = products.reduce((sum, p) => sum + (p.salePrice * p.stock), 0);
  const totalExpectedProfit = totalSaleValue - totalCostValue;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
      {/* Header and Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-gray-950 uppercase tracking-tight">Planilha de Produtos</h2>
          <p className="text-xs text-gray-500 font-medium">Cadastre e ajuste preços, marcas e estoque dos seus suplementos.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          id="btn-add-product"
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-md shadow-red-500/10 cursor-pointer text-sm"
        >
          <Plus size={16} />
          Cadastrar Produto
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div id="metric-inventory-cost" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Custo Total de Estoque</p>
            <p className="text-lg font-black text-gray-900">R$ {totalCostValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="p-2.5 bg-gray-50 rounded-xl text-gray-600">
            <DollarSign size={20} />
          </div>
        </div>

        <div id="metric-inventory-revenue" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Valor Total de Venda</p>
            <p className="text-lg font-black text-red-600">R$ {totalSaleValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="p-2.5 bg-red-50 rounded-xl text-red-600">
            <TrendingUp size={20} />
          </div>
        </div>

        <div id="metric-inventory-profit" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Lucro Bruto Estimado</p>
            <p className="text-lg font-black text-emerald-600">R$ {totalExpectedProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      {/* Search Bar / Filter */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm flex items-center gap-3">
        <Search size={18} className="text-gray-400" />
        <input
          type="text"
          id="search-products"
          placeholder="Buscar produtos por nome ou marca..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table id="products-table" className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">Produto</th>
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">Marca</th>
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-right">Preço de Custo</th>
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-right">Preço de Venda</th>
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-center">Estoque</th>
                <th className="p-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-gray-400 font-medium">
                    Nenhum produto cadastrado que corresponda à busca.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id} id={`product-row-${p.id}`} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <p className="text-sm font-bold text-gray-900">{p.name}</p>
                    </td>
                    <td className="p-4">
                      <span className="text-xs bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded-md uppercase">
                        {p.brand}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <span className="text-sm font-medium text-gray-500">
                        R$ {p.costPrice.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <span className="text-sm font-black text-red-600">
                        R$ {p.salePrice.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {p.stock === 0 ? (
                          <span className="flex items-center gap-1 text-xs text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded-full">
                            <AlertTriangle size={12} />
                            Sem estoque
                          </span>
                        ) : p.stock < 5 ? (
                          <span className="flex items-center gap-1 text-xs text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full">
                            <AlertTriangle size={12} />
                            {p.stock} un
                          </span>
                        ) : (
                          <span className="text-xs text-gray-700 font-bold">
                            {p.stock} un
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEditModal(p)}
                          id={`edit-product-${p.id}`}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Editar preços e dados"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          id={`delete-product-${p.id}`}
                          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="Excluir produto"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div id="product-modal" className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up border border-gray-100">
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-black text-gray-950 uppercase tracking-tight text-sm">
                {editingProduct ? 'Editar Preços & Informações' : 'Cadastrar Novo Produto'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nome do Produto</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Creatina 100% Pura"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Marca</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Max Titanium"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Preço de Custo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="0.00"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Preço de Venda (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="0.00"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Estoque Inicial (Quant.)</label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                />
              </div>

              {costPrice && salePrice && (
                <div className="bg-red-50/50 rounded-xl p-3 text-xs border border-red-100 flex justify-between">
                  <div className="text-gray-500 font-medium">Margem de Lucro Estimada:</div>
                  <div className="font-extrabold text-red-600">
                    R$ {(parseFloat(salePrice) - parseFloat(costPrice)).toFixed(2)} (
                    {parseFloat(costPrice) > 0 
                      ? (((parseFloat(salePrice) - parseFloat(costPrice)) / parseFloat(costPrice)) * 100).toFixed(0)
                      : 100}% de margem)
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-gray-100 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all shadow-md shadow-red-500/10 cursor-pointer"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
