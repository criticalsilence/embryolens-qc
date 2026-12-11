import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const VALID_TIERS = new Set(["<2y", "2-5y", "5-10y", "10+y"]);
const VALID_ROLES = new Set(["Embryologist", "LabAdmin"]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const password = String(body.password || "");
    const experienceTier = VALID_TIERS.has(body.experienceTier) ? body.experienceTier : "2-5y";
    const role = VALID_ROLES.has(body.role) ? body.role : "Embryologist";
    const researchConsent = Boolean(body.researchConsent);

    if (!email || !name || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    if (!researchConsent) {
      return NextResponse.json(
        { error: "Research Data Consent is required for EmbryoLens QC participation." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        role,
        experienceTier,
        researchConsentAt: new Date(),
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

    await setSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
