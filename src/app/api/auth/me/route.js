import { NextResponse } from "next/server";
import { getCurrentDbUser } from "@/lib/auth/session";

export async function GET() {
  try {
    const user = await getCurrentDbUser();
    return NextResponse.json({
      success: true,
      data: { user },
    });
  } catch {
    return NextResponse.json({
      success: true,
      data: { user: null },
    });
  }
}
