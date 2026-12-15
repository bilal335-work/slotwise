import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { slugify } from "@/lib/format";

const signupSchema = z.object({
  ownerName: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
  businessName: z.string().trim().min(2, "Please enter your business name.").max(100),
  category: z.string().trim().min(2).max(50).default("Barber Shop"),
  timezone: z.string().trim().min(3).max(80).default("America/Los_Angeles"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid sign up details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const baseSlug = slugify(parsed.data.businessName) || "local-shop";
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.business.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          name: parsed.data.ownerName,
          passwordHash,
          role: "OWNER",
        },
      });

      const createdBusiness = await tx.business.create({
        data: {
          ownerId: createdUser.id,
          name: parsed.data.businessName,
          slug,
          category: parsed.data.category,
          timezone: parsed.data.timezone,
          description: `Book appointments online with ${parsed.data.businessName}.`,
        },
      });

      await tx.staffMember.create({
        data: {
          businessId: createdBusiness.id,
          name: parsed.data.ownerName,
          roleTitle: "Owner",
          workingHours: {
            create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
              dayOfWeek,
              isWorking: dayOfWeek >= 1 && dayOfWeek <= 5,
              startTime: "09:00",
              endTime: "17:00",
            })),
          },
        },
      });

      await tx.service.create({
        data: {
          businessId: createdBusiness.id,
          name: "Standard Appointment",
          description: "Initial service created for your booking page.",
          durationMinutes: 45,
          priceCents: 4500,
          depositCents: 1500,
          sortOrder: 1,
        },
      });

      return createdUser;
    });

    await setSessionCookie(user.id, user.role);

    return NextResponse.json({ ok: true, slug }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong creating your account." },
      { status: 500 }
    );
  }
}
