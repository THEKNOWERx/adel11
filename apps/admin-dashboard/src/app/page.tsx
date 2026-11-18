import React from 'react';

export default function AdminHomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-[#006699]">MED-RESCUE ADMIN</h1>
        <p className="mt-2 text-lg text-slate-600">لوحة المراقبة والإدارة المركزية - المملكة الأردنية الهاشمية</p>
        <div className="mt-6 rounded-md bg-amber-50 p-4 border border-amber-200">
          <p className="text-sm font-medium text-amber-800">
            تنبيه أمني: الوصول مقتصر على الكوادر الطبية والإدارية المصرح لها رسمياً
          </p>
        </div>
      </div>
    </main>
  );
}
