import { NextResponse } from 'next/server';
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    let settings = await prisma.settings.findUnique({ where: { id: 'global' } });
    if (!settings) {
      settings = await prisma.settings.create({ data: { id: 'global' } });
    }
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json({ message: 'فشل جلب الإعدادات' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    
    // ✅ إجبار سعر الشحن إنه يكون رقم
    if (data.flatShippingCost !== undefined) {
      data.flatShippingCost = parseFloat(data.flatShippingCost) || 0;
    }

    // ✅ إجبار شعار الخصم إنه ينحفظ كـ نص (حتى لو كان فاضي)
    if (data.discountBadge === undefined || data.discountBadge === null) {
      data.discountBadge = "";
    }

    const settings = await prisma.settings.upsert({
      where: { id: 'global' },
      update: data,
      create: { id: 'global', ...data },
    });
    return NextResponse.json(settings);
  } catch (error: any) {
    console.error("SETTINGS POST ERROR:", error);
    return NextResponse.json({ message: 'فشل حفظ الإعدادات: ' + error.message }, { status: 500 });
  }
}
