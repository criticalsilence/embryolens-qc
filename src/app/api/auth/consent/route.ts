import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_TIERS = new Set(["<2y", "2-5y", "5-10y", "10+y"]);

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const researchConsent = Boolean(body.researchConsent);
    const experienceTier = VALID_TIERS.has(body.experienceTier)
      ? body.experienceTier
      : user.experienceTier;

    if (!researchConsent) {
      return NextResponse.json({ error: "Research consent is required." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        experienceTier,
        researchConsentAt: user.researchConsentAt ?? new Date(),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        experienceTier: true,
        researchConsentAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("POST /api/auth/consent error:", err);
    return NextResponse.json({ error: "Failed to update consent." }, { status: 500 });
  }
}
