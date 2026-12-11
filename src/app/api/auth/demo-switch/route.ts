import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email.endsWith("@embryolens.demo")) {
      return NextResponse.json({ error: "Only demo accounts can be quick-switched." }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        experienceTier: true,
        researchConsentAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Demo account not found. Run db:seed." }, { status: 404 });
    }

    await setSessionCookie(user.id);
    return NextResponse.json({ user });
  } catch (err) {
    console.error("POST /api/auth/demo-switch error:", err);
    return NextResponse.json({ error: "Failed to switch demo user." }, { status: 500 });
  }
}
