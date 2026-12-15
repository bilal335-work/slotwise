import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { DEMO_OWNER_EMAIL, ensureDemoBusiness } from "@/lib/demo-seed";

export async function POST() {
  try {
    await ensureDemoBusiness();
    const user = await prisma.user.findUnique({
      where: { email: DEMO_OWNER_EMAIL },
      include: { business: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Demo account isn't available right now." },
        { status: 500 }
      );
    }

    await setSessionCookie(user.id, user.role);
    return NextResponse.json({
      ok: true,
      businessSlug: user.business?.slug ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not sign into the demo business." },
      { status: 500 }
    );
  }
}
