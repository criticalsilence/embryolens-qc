import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const demoUsers = await prisma.user.findMany({
      where: {
        email: {
          in: [
            "dr.ayse@embryolens.demo",
            "admin@embryolens.demo",
            "selin@embryolens.demo",
          ],
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        experienceTier: true,
        researchConsentAt: true,
      },
      orderBy: { email: "asc" },
    });

    return NextResponse.json({ user, demoUsers });
  } catch (err) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json({ error: "Failed to load session" }, { status: 500 });
  }
}
