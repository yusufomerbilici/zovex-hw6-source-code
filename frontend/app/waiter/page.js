'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import io from 'socket.io-client';

export default function WaiterScreen() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]); 
  const [cart, setCart] = useState([]); 
  const [tableNo, setTableNo] = useState('Masa 1'); 
  const [readyOrders, setReadyOrders] = useState([]); 
  
  // YENİ: Ödeme ve Adisyon state'leri
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [billData, setBillData] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Kart');

  const router = useRouter();

  const fetchProducts = async (token) => {
    try {
      const res = await axios.get('http://localhost:5001/api/products', { headers: { 'auth-token': token } });
      setProducts(res.data);
    } catch (err) { console.error('Ürünler çekilemedi', err); }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    
    setUser(JSON.parse(localStorage.getItem('user')));
    fetchProducts(token);

    const socket = io('http://localhost:5001');
    socket.on('order_ready', (readyOrder) => setReadyOrders((prev) => [...prev, readyOrder]));
    socket.on('partial_ready', (partialOrder) => setReadyOrders((prev) => [...prev, partialOrder]));
    
    // Masa tamamen kapandığında garsonu haberdar et
    socket.on('table_closed', (data) => {
      if(data.table_no === tableNo) {
        setCart([]); // Açıkta kalan sipariş sepetini temizle
      }
    });

    return () => socket.disconnect();
  }, [router, tableNo]);

  const addToCart = (product) => { 
    setCart((prev) => {
      const exist = prev.find(i => i.product_id === product.id);
      if (exist) return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product_id: product.id, name: product.name, price: product.price, quantity: 1, note: '' }];
    });
  };

  const updateNote = (id, note) => setCart(prev => prev.map(i => i.product_id === id ? { ...i, note } : i));
  const clearCart = () => setCart([]);
  
  const submitOrder = async () => { 
    if (cart.length === 0) return;
    try {
      await axios.post('http://localhost:5001/api/orders', { table_no: tableNo, items: cart }, { headers: { 'auth-token': localStorage.getItem('token') } });
      alert('Sipariş İletildi!'); clearCart(); 
    } catch (err) { alert('Hata!'); }
  };

  const dismissReadyOrder = (id) => setReadyOrders(prev => prev.filter(o => o.id !== id));
  const totalAmount = cart.reduce((tot, item) => tot + (item.price * item.quantity), 0);

  // YENİ: Masanın güncel adisyonunu backend'den çekip Modal'ı açan fonksiyon
  const openPaymentModal = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5001/api/orders/table/${tableNo}`, { headers: { 'auth-token': token } });
      
      if(res.data.items.length === 0) {
        alert(`${tableNo} için açık bir hesap bulunmuyor.`);
        return;
      }

      setBillData(res.data);
      setPayAmount(res.data.remaining_debt.toString()); // Varsayılan olarak kalan tüm borcu yaz
      setIsPaymentModalOpen(true);
    } catch (err) {
      alert('Adisyon çekilemedi veya bu masada sipariş yok!');
    }
  };

  // YENİ: Ödemeyi backend'e ileten fonksiyon
  const handlePayment = async () => {
    const amountToPay = parseFloat(payAmount);
    if (!amountToPay || amountToPay <= 0) return alert('Lütfen geçerli bir tutar girin.');
    if (amountToPay > billData.remaining_debt) return alert('Kalan borçtan fazla ödeme alamazsınız!');

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`http://localhost:5001/api/orders/table/${tableNo}/pay`, {
        amount: amountToPay,
        method: payMethod
      }, { headers: { 'auth-token': token } });

      if(res.data.remaining <= 0) {
        alert(`✅ ${tableNo} Hesabı Tamamen Kapatıldı!`);
        setIsPaymentModalOpen(false);
        setBillData(null);
      } else {
        alert(`💸 Ödeme alındı! Kalan Borç: ${res.data.remaining} ₺`);
        openPaymentModal(); // Güncel borcu görmek için adisyonu tekrar çek
      }
    } catch (err) {
      alert('Ödeme alınırken hata oluştu.');
    }
  };

  if (!user) return <div className="min-h-screen bg-gray-900 text-white p-10">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6 relative">
      
      {/* YENİ: ÖDEME VE ADİSYON MODALI (AÇILIR PENCERE) */}
      {isPaymentModalOpen && billData && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 border-2 border-gray-600 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="bg-gray-900 p-5 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">🧾 {billData.table_no} Adisyonu</h2>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-gray-400 hover:text-red-400 text-3xl font-bold leading-none">&times;</button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              <h3 className="text-gray-400 text-sm font-bold mb-3 uppercase tracking-wider">Sipariş Geçmişi</h3>
              <ul className="space-y-2 mb-6 border border-gray-700 rounded-lg p-3 bg-gray-900/50">
                {billData.items.map((item, i) => (
                  <li key={i} className="flex justify-between border-b border-gray-700/50 pb-2 last:border-0 last:pb-0">
                    <span><span className="text-orange-400 font-bold">{item.quantity}x</span> {item.name}</span>
                    <span className="text-gray-300">{(item.price * item.quantity).toFixed(2)} ₺</span>
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                <div className="bg-gray-700 rounded-lg p-3">
                  <div className="text-gray-400 text-xs uppercase mb-1">Toplam Hesap</div>
                  <div className="text-xl font-bold text-white">{parseFloat(billData.total_amount).toFixed(2)} ₺</div>
                </div>
                <div className="bg-green-900/40 border border-green-700/50 rounded-lg p-3">
                  <div className="text-green-400 text-xs uppercase mb-1">Ödenen</div>
                  <div className="text-xl font-bold text-green-400">{parseFloat(billData.paid_amount).toFixed(2)} ₺</div>
                </div>
                <div className="bg-red-900/40 border border-red-700/50 rounded-lg p-3">
                  <div className="text-red-400 text-xs uppercase mb-1">Kalan Borç</div>
                  <div className="text-xl font-bold text-red-400">{parseFloat(billData.remaining_debt).toFixed(2)} ₺</div>
                </div>
              </div>

              <div className="bg-gray-700 p-4 rounded-xl">
                <h3 className="font-bold text-lg mb-3">Hemen Ödeme Al</h3>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-xs text-gray-400 block mb-1">Ödenecek Tutar (₺)</label>
                    <input 
                      type="number" 
                      value={payAmount} 
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white font-bold text-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-gray-400 block mb-1">Ödeme Yöntemi</label>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setPayMethod('Kart')}
                        className={`flex-1 py-3 rounded-lg font-bold transition ${payMethod === 'Kart' ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-300 hover:bg-gray-500'}`}
                      >💳 Kart</button>
                      <button 
                        onClick={() => setPayMethod('Nakit')}
                        className={`flex-1 py-3 rounded-lg font-bold transition ${payMethod === 'Nakit' ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300 hover:bg-gray-500'}`}
                      >💵 Nakit</button>
                    </div>
                  </div>
                </div>
                <button onClick={handlePayment} className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-4 rounded-lg mt-4 text-lg shadow-lg">
                  {payAmount} ₺ Ödemeyi Tamamla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANA GARSON EKRANI (ÜST BAR) */}
      <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-4">
        <h1 className="text-2xl font-bold text-blue-400">Garson Ekranı - Hızlı Sipariş 📝</h1>
        <div className="flex gap-4">
          <select value={tableNo} onChange={(e) => setTableNo(e.target.value)} className="bg-gray-800 border border-gray-600 rounded-lg p-2 text-white font-bold text-lg">
            {[...Array(10)].map((_, i) => <option key={i} value={`Masa ${i + 1}`}>Masa {i + 1}</option>)}
          </select>
          <button onClick={() => router.push('/admin')} className="bg-gray-700 px-4 py-2 rounded-lg">Ana Menü</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* MENÜ KISMI */}
        <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700 flex flex-col h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {products.map((p) => (
              <button key={p.id} onClick={() => addToCart(p)} className="bg-gray-700 hover:bg-blue-600 transition p-4 rounded-lg flex flex-col items-center min-h-[100px]">
                <span className="font-bold text-lg mb-2">{p.name}</span>
                <span className="text-green-400 font-semibold">{p.price} ₺</span>
              </button>
            ))}
          </div>
        </div>

        {/* ADİSYON (YENİ SİPARİŞ) KISMI */}
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 flex flex-col h-[75vh]">
          <h2 className="text-xl font-semibold text-gray-300 mb-4 border-b border-gray-700 pb-2">Adisyon - {tableNo}</h2>
          <div className="flex-1 overflow-y-auto space-y-3">
            {cart.map((item, i) => (
              <div key={i} className="flex flex-col bg-gray-700 p-3 rounded text-sm border border-gray-600">
                <div className="flex justify-between">
                  <div><span className="font-bold">{item.name}</span><div className="text-gray-400 text-xs">Adet: {item.quantity}</div></div>
                  <div className="font-bold text-green-400">{(item.price * item.quantity).toFixed(2)} ₺</div>
                </div>
                <input type="text" placeholder="Not ekle..." value={item.note} onChange={(e) => updateNote(item.product_id, e.target.value)} className="mt-2 bg-gray-800 border-none rounded px-2 py-1 text-xs text-white" />
              </div>
            ))}
          </div>
          
          <div className="mt-4 flex flex-col gap-2">
            <button onClick={submitOrder} className="w-full bg-blue-600 hover:bg-blue-500 font-bold py-3 rounded-lg transition">Mutfağa Gönder 👨‍🍳</button>
            <button onClick={openPaymentModal} className="w-full bg-green-600 hover:bg-green-500 font-bold py-3 rounded-lg transition border border-green-400">Adisyon & Ödeme Al 💳</button>
          </div>
        </div>

        {/* SERVİS BEKLEYENLER KISMI */}
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 flex flex-col h-[75vh]">
          <h2 className="text-xl font-semibold text-green-400 border-b border-gray-700 pb-2 mb-4">Servis Bekleyenler 🛎️</h2>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {readyOrders.length === 0 ? <p className="text-gray-500 text-center mt-10 text-sm">Sipariş yok.</p> : (
              readyOrders.map((order, i) => (
                <div key={i} className={`border p-4 rounded-xl flex flex-col gap-3 ${order.isPartial ? 'bg-blue-600/20 border-blue-500' : 'bg-green-600/20 border-green-500'}`}>
                  <div className={`flex items-center ${order.isPartial ? 'text-blue-400' : 'text-green-400'}`}>
                    <span className="text-2xl mr-2">{order.isPartial ? '🏃' : '🔔'}</span>
                    <span className="font-bold text-lg">
                      {order.isPartial ? `${order.table_no} - ${order.quantity}x ${order.itemName}` : `${order.table_no} Tümü Hazır!`}
                    </span>
                  </div>
                  <button onClick={() => dismissReadyOrder(order.id)} 
                    className={`${order.isPartial ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'} text-white py-2 rounded-lg font-bold transition w-full`}>
                    Teslim Ettim ✅
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}