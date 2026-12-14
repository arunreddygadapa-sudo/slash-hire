import { NextResponse } from 'next/server';

const PLANS: Record<string, { name: string; amountInr: number }> = {
  growth: { name: 'Growth', amountInr: 4999 },
  enterprise: { name: 'Enterprise', amountInr: 14999 },
};

export async function POST(req: Request) {
  try {
    const { planId, email } = (await req.json()) as {
      planId: string;
      email: string;
    };

    const plan = PLANS[planId];
    if (!plan || !email) {
      return NextResponse.json(
        { error: 'Invalid plan or employer email.' },
        { status: 400 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured.' },
        { status: 500 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: plan.amountInr * 100, // Razorpay expects paise
        currency: 'INR',
        receipt: `sh_${planId}_${Date.now()}`,
        notes: { planId, email },
      }),
    });

    const order = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: order?.error?.description || 'Failed to create Razorpay order.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      planName: plan.name,
      amountInr: plan.amountInr,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error creating billing order.' },
      { status: 500 }
    );
  }
}