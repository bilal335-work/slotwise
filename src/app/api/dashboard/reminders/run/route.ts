import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { processDueReminders } from "@/lib/reminders/service";

export async function POST() {
  const user = await getSessionUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const result = await processDueReminders();
  return NextResponse.json(result);
}
