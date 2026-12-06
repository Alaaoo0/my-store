"use client";
import Image from "next/image";
import Link from "next/link";

export default function QRPage() {
  // غير الرابط هون لرابط متجرك الأساسي
  const storeUrl = "https://aliboss-store.vercel.app";
  
  return (
    <div className="max-w-md mx-auto p-6 mt-10 bg-white rounded-lg shadow-md border text-center" dir="rtl">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">QR Code المتجر</h1>
      
      <div className="bg-gray-50 p-6 rounded-xl inline-block mb-6">
        <img 
          src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${storeUrl}`} 
          alt="QR Code" 
          className="w-64 h-64 mx-auto"
        />
      </div>
      
      <p className="text-gray-600 mb-6">امسح الكود للدخول إلى المتجر مباشرة</p>
      
      <Link href="/admin" className="bg-gray-800 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-900 inline-block">
        رجوع للوحة التحكم
      </Link>
    </div>
  );
}
