'use client';
import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import Link from 'next/link';

export default function Home() {
  const [message, setMessage] = useState('Backend aranıyor...');
  const [socketStatus, setSocketStatus] = useState('Bağlantı yok 🔴');

  useEffect(() => {
    // 1. API Testi (Veritabanı kontrolü)
    const checkBackend = async () => {
      try {
        const res = await axios.get('http://localhost:5001/test-db');
        setMessage(res.data.message);
      } catch (error) {
        console.error(error);
        setMessage('Backend ile bağlantı kurulamadı ❌');
      }
    };

    checkBackend();

    // 2. Socket Testi (Canlı bağlantı)
    const socket = io('http://localhost:5001');

    socket.on('connect', () => {
      setSocketStatus('Canlı Bağlantı Aktif! 🟢');
      console.log('Socket bağlandı:', socket.id);
    });

    socket.on('disconnect', () => {
      setSocketStatus('Bağlantı Koptu 🔴');
    });

    // Temizlik
    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-900 text-white">
      <h1 className="text-4xl font-bold mb-8">Restoran Yönetim Sistemi 🍔</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-center w-full max-w-4xl">
        {/* Veritabanı Kutusu */}
        <div className="p-6 border border-gray-700 rounded-xl bg-gray-800 hover:bg-gray-700 transition">
          <h2 className="text-xl font-semibold mb-2 text-blue-400">Veritabanı Durumu</h2>
          <p className="text-lg">{message}</p>
        </div>

        {/* Socket Kutusu */}
        <div className="p-6 border border-gray-700 rounded-xl bg-gray-800 hover:bg-gray-700 transition">
          <h2 className="text-xl font-semibold mb-2 text-purple-400">Socket.io Durumu</h2>
          <p className="text-lg">{socketStatus}</p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 md:grid-cols-5 gap-3 w-full max-w-4xl">
        <Link href="/login" className="text-center bg-blue-600 hover:bg-blue-700 font-bold py-3 rounded-lg transition">
          Login
        </Link>
        <Link href="/admin" className="text-center bg-gray-700 hover:bg-gray-600 font-bold py-3 rounded-lg transition">
          Admin
        </Link>
        <Link href="/kitchen" className="text-center bg-orange-600 hover:bg-orange-500 font-bold py-3 rounded-lg transition">
          Kitchen
        </Link>
        <Link href="/waiter" className="text-center bg-green-600 hover:bg-green-500 font-bold py-3 rounded-lg transition">
          Waiter
        </Link>
        <Link href="/menu" className="text-center bg-indigo-600 hover:bg-indigo-500 font-bold py-3 rounded-lg transition">
          Musteri Menu
        </Link>
      </div>
      
      <p className="mt-12 text-gray-500 text-sm">Next.js (JavaScript) + Node.js Bağlantı Testi</p>
    </div>
  );
}
