import { NextResponse } from 'next/server';
import { Enquiry, saveEnquiry } from '@/lib/enquiries';

export async function POST(request: Request) {
  const parsed = Enquiry.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  await saveEnquiry(parsed.data);
  return NextResponse.json({ ok: true }, { status: 201 });
}
