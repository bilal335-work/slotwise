import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import {
  SlotwiseLanding,
  type DemoShopSnapshot,
} from "@/components/landing/SlotwiseLanding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDemoBusiness();
  const demoBusiness = await prisma.business.findUnique({
    where: { slug: DEMO_BUSINESS_SLUG },
    include: {
      services: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      staff: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
    },
  });

  const shop: DemoShopSnapshot = {
    name: demoBusiness?.name ?? "Bramwell Barber Shop",
    slug: demoBusiness?.slug ?? DEMO_BUSINESS_SLUG,
    address: demoBusiness?.address ?? "Portland, OR",
    timezone: demoBusiness?.timezone ?? "America/Los_Angeles",
    bufferMinutes: demoBusiness?.bufferMinutes ?? 10,
    cancellationWindowHours: demoBusiness?.cancellationWindowHours ?? 24,
    services: (demoBusiness?.services ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      durationMinutes: s.durationMinutes,
      priceCents: s.priceCents,
      depositCents: s.depositCents,
    })),
    staff: (demoBusiness?.staff ?? []).map((st) => ({
      id: st.id,
      name: st.name,
      roleTitle: st.roleTitle,
    })),
  };

  return <SlotwiseLanding shop={shop} />;
}
