"use client";
import { useState } from "react";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(false);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        // ✅ الحل السحري: إجبار المتصفح على عمل تحديث كامل عشان يقرأ الكوكي الجديد
        window.location.href = "/admin";
      } else {
        setError(true);
        setLoading(false);
      }
    } catch (err) {
      setError(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">دخول الإدارة</h1>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            className="w-full border p-3 rounded-lg text-black focus:ring-2 focus:ring-red-500 outline-none"
            required
          />
          
          {error && <p className="text-red-500 text-sm font-bold">كلمة المرور غلط!</p>}
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-black text-white p-3 rounded-lg font-bold hover:bg-gray-800 transition-colors disabled:bg-gray-400"
          >
            {loading ? "جاري الدخول..." : "دخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
