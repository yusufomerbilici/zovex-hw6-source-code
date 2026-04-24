'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]); // Ürünleri tutacağımız liste
  
  // Yeni ürün formu için değişkenler
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Ana Yemek');
  const [imageUrl, setImageUrl] = useState('');

  const router = useRouter();

  // Backend'den ürünleri çeken fonksiyon
  const fetchProducts = async (token) => {
    try {
      const res = await axios.get('http://localhost:5001/api/products', {
        headers: { 'auth-token': token } // Güvenlik görevlisine (Middleware) kimliğimizi gösteriyoruz
      });
      setProducts(res.data);
    } catch (err) {
      console.error('Ürünler çekilemedi', err);
    }
  };

  useEffect(() => {
    // Sayfa açıldığında giriş yapılmış mı kontrol et
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token) {
      router.push('/login');
    } else {
      setUser(JSON.parse(userData));
      fetchProducts(token); // Giriş yapılmışsa menüyü (ürünleri) getir
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  // Yeni Ürün Ekleme Butonuna Basıldığında Çalışacak Fonksiyon
  const handleAddProduct = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      await axios.post('http://localhost:5001/api/products', 
        { 
          name, 
          price: parseFloat(price), // Fiyatı ondalıklı sayıya çeviriyoruz
          category, 
          image_url: imageUrl || 'default.jpg' 
        },
        { headers: { 'auth-token': token } }
      );
      
      // Başarılıysa formu temizle ve listeyi yenile
      setName('');
      setPrice('');
      setImageUrl('');
      fetchProducts(token);
      alert('Ürün başarıyla menüye eklendi! 🥗');
    } catch (err) {
      alert('Ürün eklenirken bir hata oluştu.');
    }
  };

  if (!user) return <div className="min-h-screen bg-gray-900 text-white p-10 flex justify-center items-center">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-10">
      <div className="max-w-6xl mx-auto">
        {/* Üst Bilgi (Header) */}
        <div className="flex justify-between items-center mb-10 border-b border-gray-700 pb-5">
          <h1 className="text-3xl font-bold">Admin Paneli - Menü Yönetimi</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-400">Hoş geldin, <b className="text-white">{user.username}</b></span>
            <button 
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition"
            >
              Çıkış Yap
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* SOL TARAF: Ürün Ekleme Formu */}
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 h-fit">
            <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Yeni Ürün Ekle</h2>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Ürün Adı</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                  className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white" placeholder="Örn: Urfa Kebap" />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Fiyat (₺)</label>
                <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required
                  className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white" placeholder="150.00" />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Kategori</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white">
                  <option value="Ana Yemek">Ana Yemek</option>
                  <option value="İçecek">İçecek</option>
                  <option value="Tatlı">Tatlı</option>
                  <option value="Başlangıç">Başlangıç</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Resim URL (Opsiyonel)</label>
                <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white" placeholder="https://..." />
              </div>

              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded transition">
                Menüye Ekle
              </button>
            </form>
          </div>

          {/* SAĞ TARAF: Ürün Listesi */}
          <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700">
            <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Mevcut Menü</h2>
            
            {products.length === 0 ? (
              <p className="text-gray-400">Menüde henüz ürün yok.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="bg-gray-700 p-4 rounded-lg flex justify-between items-center border border-gray-600">
                    <div>
                      <h3 className="font-bold text-lg">{product.name}</h3>
                      <span className="text-xs bg-gray-600 px-2 py-1 rounded text-gray-300">{product.category}</span>
                    </div>
                    <div className="text-xl font-bold text-green-400">
                      {product.price} ₺
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}