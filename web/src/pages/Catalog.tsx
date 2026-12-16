import { useState, useEffect } from 'react';
import { Search, ShoppingBag, Plus, Package } from 'lucide-react';
import { useUIStore } from '../stores/uiStore';

export default function Catalog() {
  const { showToast } = useUIStore();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // SOLO productos
        const res = await fetch(`https://idkfree.onrender.com/api/catalog/products`);
        if (res.ok) {
          const data = await res.json();
          // Backend puede devolver {items:[]}, {products:[]} o array directo
          const list = Array.isArray(data) ? data : (data?.items || data?.products || []);
          setProducts(list);
        }
      } catch (error) { console.error(error); } finally { setLoading(false); }
    };
    fetchProducts();
  }, []);

  const filteredProducts = (Array.isArray(products) ? products : []).filter(p => p.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 p-6">
      <div className="flex justify-between items-center border-b border-[#1a1a1a] pb-4">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-3">
            <ShoppingBag size={28} className="text-brand-blue" /> IDK_MARKETPLACE
          </h1>
          <p className="text-gray-500 text-sm mt-1">Descubre productos, servicios y talentos globales.</p>
        </div>
        <button onClick={() => showToast('Formulario en el siguiente paso', 'info')} className="bg-brand-blue text-black font-bold font-mono px-6 py-2 rounded-lg flex items-center gap-2">
          <Plus size={16} /> VENDER PRODUCTO
        </button>
      </div>

      <div className="flex items-center bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-4 py-3">
        <Search size={20} className="text-gray-500 mr-3" />
        <input type="text" placeholder="Buscar en el catálogo..." value={search} onChange={e => setSearch(e.target.value)} className="bg-transparent outline-none text-sm w-full text-white" />
      </div>

      {loading ? (
        <div className="text-center py-20 text-brand-blue">Cargando catálogo...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map(product => (
            <div key={product.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden group hover:border-brand-blue transition-all duration-300">
              <div className="h-48 bg-[#111] relative">
                {product.image_url ? (
                  <img src={`https://idkfree.onrender.com${product.image_url}`} alt={product.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-700"><Package size={48} /></div>
                )}
              </div>
              <div className="p-4">
                <h3 className="text-white font-bold text-sm truncate mb-2">{product.title}</h3>
                <p className="text-2xl font-black text-brand-blue">${product.price}</p>
              </div>
            </div>
          ))}
          {filteredProducts.length === 0 && <div className="col-span-4 text-center text-gray-500 py-10">No hay productos.</div>}
        </div>
      )}
    </div>
  );
}
