'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

export default function CustomerMenuPage() {
  const [companyId, setCompanyId] = useState('1');
  const [tableNo, setTableNo] = useState('Masa 1');
  const [company, setCompany] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const grouped = useMemo(() => {
    return products.reduce((acc, item) => {
      const key = item.category || 'Diger';
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [products]);

  const getFallbackImageForName = (name) => {
    const n = (name || '').toLowerCase();
    if (n.includes('adana') || n.includes('kebap')) return 'https://source.unsplash.com/1200x800/?adana,kebab,grill';
    if (n.includes('lahmacun')) return 'https://source.unsplash.com/1200x800/?lahmacun,turkish,pizza';
    if (n.includes('kofte') || n.includes('köfte')) return 'https://source.unsplash.com/1200x800/?turkish,meatballs,grill';
    if (n.includes('corba') || n.includes('çorba') || n.includes('soup')) return 'https://source.unsplash.com/1200x800/?lentil,soup,bowl';
    if (n.includes('salata') || n.includes('salad')) return 'https://source.unsplash.com/1200x800/?fresh,salad,bowl';
    if (n.includes('ayran')) return 'https://source.unsplash.com/1200x800/?ayran,yogurt,drink';
    if (n.includes('kola') || n.includes('cola')) return 'https://source.unsplash.com/1200x800/?cola,cold,drink';
    if (n.includes('kunefe') || n.includes('künefe')) return 'https://source.unsplash.com/1200x800/?kunefe,turkish,dessert';
    return `https://source.unsplash.com/1200x800/?${encodeURIComponent(name || 'food')},food`;
  };

  const fetchMenu = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`http://localhost:5001/api/public/menu/${companyId}`);
      setCompany(res.data.company);
      setProducts(res.data.products || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Menu yuklenemedi.');
      setCompany(null);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8 border-b border-slate-700 pb-5">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold">Musteri Menusu</h1>
            <p className="text-slate-400 mt-2">
              {company ? `${company.name} - ${tableNo}` : 'Restoran menusu'}
            </p>
          </div>

          <div className="flex gap-3">
            <input
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              placeholder="Company ID"
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 w-28"
            />
            <input
              value={tableNo}
              onChange={(e) => setTableNo(e.target.value)}
              placeholder="Masa No"
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 w-36"
            />
            <button
              onClick={fetchMenu}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-semibold"
            >
              Menuyu Yenile
            </button>
          </div>
        </div>

        {loading && <p className="text-slate-300">Yukleniyor...</p>}
        {error && <p className="text-red-400">{error}</p>}

        {!loading && !error && Object.keys(grouped).length === 0 && (
          <p className="text-slate-400">Bu restoranda menu urunu bulunamadi.</p>
        )}

        <div className="space-y-8">
          {Object.entries(grouped).map(([category, items]) => (
            <section key={category}>
              <h2 className="text-2xl font-bold mb-4 text-emerald-400">{category}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <div key={item.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                    <div className="mb-3">
                      <img
                        src={item.image_url || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200'}
                        alt={item.name}
                        className="w-full h-40 object-cover rounded-lg border border-slate-700"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied === '1') {
                            img.src = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200';
                            return;
                          }
                          img.dataset.fallbackApplied = '1';
                          img.src = getFallbackImageForName(item.name);
                        }}
                      />
                    </div>
                    <h3 className="font-bold text-lg">{item.name}</h3>
                    <div className="mt-2 text-emerald-300 font-semibold">{item.price} TL</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
