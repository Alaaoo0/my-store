"use client";

import { useState, useEffect } from "react";
import { useCart } from "../context/CartContext";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CheckoutPage() {
  const { cart = [], cartTotal = 0, clearCart } = useCart() || {};
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isUserLoggedIn, setIsUserLoggedIn] = useState<boolean | null>(null); 
  
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // ✅ جلب الشحن الثابت ورقم الواتساب من الإعدادات
  const [flatShipping, setFlatShipping] = useState(0);
  const [storeWhatsapp, setStoreWhatsapp] = useState("");

  const router = useRouter();
  
  // ✅ حساب الشحن الثابت
  const totalShipping = flatShipping * 100; 
  const finalTotal = cartTotal + totalShipping - (appliedCoupon?.discountAmount || 0);

  useEffect(() => {
    fetch("/api/auth/me", { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setIsUserLoggedIn(true);
          setName(data.user.name);
        } else {
          setIsUserLoggedIn(false);
          router.push("/login");
        }
      })
      .catch(() => {
        setIsUserLoggedIn(false);
        router.push("/login");
      });

    // ✅ جلب الإعدادات
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data.whatsapp) setStoreWhatsapp(data.whatsapp);
        if (data.flatShippingCost !== undefined) setFlatShipping(Number(data.flatShippingCost));
      })
      .catch(err => console.error("Error fetching settings:", err));
  }, [router]);

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    setCheckingCoupon(true);
    setCouponError("");
    setAppliedCoupon(null);

    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, cartTotal }),
    });

    const data = await res.json();
    setCheckingCoupon(false);

    if (res.ok && data.valid) {
      setAppliedCoupon(data);
    } else {
      setCouponError(data.message || "كود غير صالح");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.length === 0) return alert("السلة فاضية!");
    if (!name || !phone || !address) return alert("عبّي كل الحقول من فضلك");

    setLoading(true);
    
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          customerName: name, 
          phone, 
          address, 
          items: cart, 
          total: finalTotal,
          couponId: appliedCoupon?.couponId || null,
          discountAmount: appliedCoupon?.discountAmount || 0
        }),
      });

      if (res.ok) {
        setSuccess(true);
        if (clearCart) clearCart();
        
        let msg = `🛒 *طلب جديد (الدفع عند الاستلام)*\n\n`;
        msg += `👤 *الاسم:* ${name}\n`;
        msg += `📞 *الهاتف:* ${phone}\n`;
        msg += `📍 *العنوان:* ${address}\n\n`;
        msg += `📦 *المنتجات:*\n`;
        
        cart.forEach((item: any) => { 
          msg += `- ${item.name} × ${item.quantity} = $${((item.price * item.quantity) / 100).toFixed(2)}\n`; 
        });
        
        msg += `\n-------------------\n`;
        
        if (appliedCoupon) {
          msg += `🎟️ *الخصم (${appliedCoupon.code}):* -$${(appliedCoupon.discountAmount / 100).toFixed(2)}\n`;
        }
        
        // ✅ إضافة الشحن للرسالة فقط إذا كان هناك سعر، بدون كلمة "مجاني"
        if (totalShipping > 0) {
          msg += `🚚 *الشحن:* $${(totalShipping / 100).toFixed(2)}\n`;
        }
        
        msg += `\n💰 *المجموع النهائي:* $${(finalTotal / 100).toFixed(2)}\n`;
        
        const cleanWhatsapp = storeWhatsapp.replace(/\D/g, '');
        
        if (cleanWhatsapp) {
           window.open(`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
        }
      } else {
        const errorData = await res.json();
        alert(`فشل الطلب: ${errorData.message || 'حدث خطأ غير معروف'}`);
        setLoading(false);
      }
    } catch (error) {
      alert("صار خطأ بالاتصال بالسيرفر");
      setLoading(false);
    }
  };

  if (isUserLoggedIn === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl">
        <p className="text-lg font-bold text-gray-600">جاري التحقق من الحساب...</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto p-8 mt-20 text-center bg-white rounded-2xl shadow-sm border border-gray-100" dir="rtl">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-3xl font-black text-gray-900 mb-4">تم استلام طلبك بنجاح!</h1>
        <p className="text-gray-600 mb-8">رح نتواصل معك قريباً للتأكيد. الدفع عند الاستلام.</p>
        <Link href="/" className="bg-black text-white px-8 py-3 rounded-lg font-bold inline-block hover:bg-gray-800 transition-colors">العودة للمتجر</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 mt-8 bg-gray-50 min-h-screen" dir="rtl">
      
      <div className="flex items-center justify-center mb-10 text-sm font-bold">
        <div className="flex items-center text-gray-400"><span className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">1</span><span className="mx-2">السلة</span></div>
        <div className="w-16 h-1 bg-red-600 mx-2"></div>
        <div className="flex items-center text-red-600"><span className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center border-2 border-red-600">2</span><span className="mx-2">إتمام الطلب</span></div>
        <div className="w-16 h-1 bg-gray-200 mx-2"></div>
        <div className="flex items-center text-gray-400"><span className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">3</span><span className="mx-2">تأكيد</span></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6 md:p-8 border border-gray-100">
          {/* ✅ ظبطنا العنوان هون */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 border-r-4 border-red-500 pr-3">معلومات التوصيل</h2>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">الاسم الكامل</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3.5 text-black focus:ring-2 focus:ring-red-500 outline-none transition-all" placeholder="أدخل اسمك الثلاثي" required />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3.5 text-black focus:ring-2 focus:ring-red-500 outline-none transition-all text-left" placeholder="مثال: 70123456" dir="ltr" required />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">العنوان بالتفصيل</label>
              <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} className="w-full border border-gray-300 rounded-xl p-3.5 text-black focus:ring-2 focus:ring-red-500 outline-none transition-all" placeholder="المدينة، الشارع، رقم المبنى..." required></textarea>
            </div>
            
            <div className="border-2 border-green-500 bg-green-50 p-5 rounded-xl flex items-center gap-4">
              <span className="text-4xl">💵</span>
              <div>
                <p className="font-bold text-gray-900 text-lg">الدفع عند الاستلام</p>
                <p className="text-sm text-gray-600 mt-1">بتدفع بس لما يوصلك الطلب لعندك.</p>
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-red-600 text-white font-bold text-lg py-4 rounded-xl mt-6 hover:bg-red-700 transition-all shadow-lg shadow-red-600/30 disabled:bg-gray-400">
              {loading ? "جاري تأكيد الطلب..." : `تأكيد الطلب - $${(finalTotal / 100).toFixed(2)}`}
            </button>
          </form>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 sticky top-24">
            <h2 className="text-xl font-bold mb-4 border-b pb-3 text-gray-900">ملخص الطلب</h2>
            
            <div className="max-h-64 overflow-y-auto mb-4 pr-1">
              {cart.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center text-sm py-3 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3">
                    {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-12 h-12 object-cover rounded-lg bg-gray-50" />}
                    <div className="flex flex-col">
                      <span className="font-semibold text-gray-800 line-clamp-1">{item.name}</span>
                      <span className="text-gray-500 text-xs mt-1">الكمية: {item.quantity}</span>
                    </div>
                  </div>
                  <span className="font-bold text-gray-800">${((item.price * item.quantity) / 100).toFixed(2)}</span>
                </div>
              ))}
            </div>
            
            <div className="mb-4 pt-4 border-t border-gray-100">
              <label className="block text-sm font-bold text-gray-700 mb-2">كود الخصم</label>
              <div className="flex gap-2">
                <input type="text" value={couponCode} onChange={e => setCouponCode(e.target.value)} placeholder="أدخل الكود" className="w-full border border-gray-300 p-2.5 rounded-lg text-black uppercase outline-none" />
                <button type="button" onClick={handleApplyCoupon} disabled={checkingCoupon} className="bg-gray-800 text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-gray-900 disabled:bg-gray-400">
                  {checkingCoupon ? "..." : "تطبيق"}
                </button>
              </div>
              {couponError && <p className="text-red-500 text-xs mt-1.5">{couponError}</p>}
              {appliedCoupon && <p className="text-green-600 text-xs mt-1.5 font-bold">تم تطبيق الكود: -${(appliedCoupon.discountAmount / 100).toFixed(2)}</p>}
            </div>

            <div className="space-y-3 pt-4 border-t border-gray-100">
              <div className="flex justify-between text-gray-600 text-sm"><span>المجموع الفرعي</span><span>${(cartTotal / 100).toFixed(2)}</span></div>
              {appliedCoupon && <div className="flex justify-between text-green-600 font-bold text-sm"><span>الخصم</span><span>-${(appliedCoupon.discountAmount / 100).toFixed(2)}</span></div>}
              
              {/* ✅ الشحن يظهر فقط إذا كان هناك سعر، وبدون كلمة "مجاني" */}
              {totalShipping > 0 && (
                <div className="flex justify-between text-gray-600 text-sm">
                  <span>الشحن</span>
                  <span className="text-gray-800 font-bold">${(totalShipping / 100).toFixed(2)}</span>
                </div>
              )}
              
              <div className="flex justify-between font-black text-2xl text-red-600 mt-4 pt-4 border-t border-gray-100">
                <span>الإجمالي:</span>
                <span>${(finalTotal / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
