'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import io from 'socket.io-client';
import axios from 'axios';

export default function KitchenScreen() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]); 
  const [expandedNotes, setExpandedNotes] = useState({}); 
  const [completedItems, setCompletedItems] = useState({}); 
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(userData));

    // YENİ: Sayfa ilk açıldığında veya F5 atıldığında veritabanından siparişleri çek!
    const fetchKitchenOrders = async () => {
      try {
        const res = await axios.get('http://localhost:5001/api/orders/kitchen', { 
          headers: { 'auth-token': token } 
        });
        setOrders(res.data);
      } catch (err) { console.error('Siparişler çekilemedi', err); }
    };
    fetchKitchenOrders();

    const socket = io('http://localhost:5001');
    socket.on('new_order', (newOrder) => setOrders((prev) => [...prev, newOrder]));
    return () => socket.disconnect();
  }, [router]);

  const markAsReady = async (orderId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5001/api/orders/${orderId}/ready`, {}, { headers: { 'auth-token': token } });
      setOrders(orders.filter((o) => o.id !== orderId));
    } catch (err) { alert('Sipariş güncellenirken hata oluştu!'); }
  };

  // YENİ: TEK TIKLA 1 ADET GÖNDEREN HIZLI FONKSİYON
  const sendOneItem = async (orderId, itemIndex, itemName, e) => {
    e.stopPropagation(); 
    
    try {
      const token = localStorage.getItem('token');
      // Arka planda garsona 1 adet gönderildiğini bildiriyoruz
      await axios.post(`http://localhost:5001/api/orders/${orderId}/partial`, 
        { itemName, quantity: 1 }, 
        { headers: { 'auth-token': token } }
      );

      // EKRANDAKİ ADEDİ 1 DÜŞÜRÜYORUZ! (Soru sormadan, pop-up çıkarmadan)
      setOrders(prevOrders => prevOrders.map(order => {
        if (order.id === orderId) {
          const updatedItems = [...order.items];
          updatedItems[itemIndex] = { 
            ...updatedItems[itemIndex], 
            quantity: updatedItems[itemIndex].quantity - 1 
          };
          return { ...order, items: updatedItems };
        }
        return order;
      }));

    } catch (err) { 
      console.error(err);
      alert('Bildirim gönderilemedi!'); 
    }
  };

  const toggleNote = (orderId, itemIndex, e) => {
    e.stopPropagation(); 
    setExpandedNotes((prev) => ({ ...prev, [`${orderId}-${itemIndex}`]: !prev[`${orderId}-${itemIndex}`] }));
  };

  const toggleItemReady = (orderId, itemIndex) => {
    setCompletedItems((prev) => ({ ...prev, [`${orderId}-${itemIndex}`]: !prev[`${orderId}-${itemIndex}`] }));
  };

  if (!user) return <div className="min-h-screen bg-gray-900 text-white p-10">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="flex justify-between items-center mb-8 border-b border-gray-700 pb-4">
        <h1 className="text-3xl font-bold text-orange-400">Mutfak Ekranı 👨‍🍳</h1>
        <button onClick={() => router.push('/admin')} className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg">Ana Menü</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {orders.map((order, orderIndex) => {
          const allItemsReady = order.items && order.items.every((_, i) => completedItems[`${order.id}-${i}`]);

          return (
            <div key={orderIndex} className={`bg-gray-800 border-2 rounded-xl p-5 flex flex-col transition-all ${allItemsReady ? 'border-green-500' : 'border-orange-500/50'}`}>
              <div className="flex justify-between items-center border-b border-gray-700 pb-3 mb-3">
                <span className="text-2xl font-bold">{order.table_no}</span>
              </div>
              
              <div className="flex-1 mb-4">
                <div className="p-2 bg-gray-700 rounded-lg text-sm border border-gray-600">
                  <ul className="space-y-1">
                    {order.items && order.items.map((item, i) => {
                      const isItemReady = completedItems[`${order.id}-${i}`];
                      return (
                        <li key={i} onClick={() => toggleItemReady(order.id, i)} className={`flex flex-col border-b border-gray-600/50 pb-2 p-2 rounded-lg cursor-pointer ${isItemReady ? 'bg-green-900/30 opacity-60' : 'hover:bg-gray-600'}`}>
                          <div className="flex justify-between items-start">
                            <div className={`flex items-center ${isItemReady ? 'line-through text-gray-400' : ''}`}>
                              <span className="font-bold text-lg mr-3 text-orange-400">{item.quantity}x</span> 
                              <span>{item.name}</span>
                            </div>
                            
                            <div className="flex items-center">
                              {isItemReady && <span className="text-green-400 mr-2 text-lg">✓</span>}
                              
                              {/* YENİ: TEK TIKLA 1 ADET GÖNDERME BUTONU */}
                              {item.quantity > 1 && !isItemReady && (
                                <button onClick={(e) => sendOneItem(order.id, i, item.name, e)}
                                  className="text-blue-400 hover:text-blue-300 ml-2 bg-blue-500/10 hover:bg-blue-500/20 px-3 py-1 rounded-lg text-xs font-bold transition-all border border-blue-500/30 shadow-sm active:scale-95">
                                  ➖ 1 Gönder
                                </button>
                              )}
                              
                              {item.note && <button onClick={(e) => toggleNote(order.id, i, e)} className="text-red-500 ml-2 bg-red-500/10 px-2 py-1 rounded text-xs">⚠️ NOT</button>}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <button onClick={() => { if (!allItemsReady) return alert("Tüm yemekler bitmedi!"); markAsReady(order.id); }}
                className={`w-full font-bold py-3 rounded-lg ${allItemsReady ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-400 opacity-80'}`}>
                {allItemsReady ? 'Siparişi Garsona Gönder ✅' : 'Tüm Ürünleri Hazırlayın ⏳'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}