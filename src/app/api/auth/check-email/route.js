import dbConnect from "@/lib/db";
import User from "@/models/User";
import { withErrorHandler, successResponse, BadRequestError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const body = await req.json();

  const email = String(body?.email || "").toLowerCase().trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestError("Please enter a valid email address");
  }

  const user = await User.findOne({ email }).select("+passwordHash name").lean();

  return successResponse({
    email,
    exists: Boolean(user),
    hasPassword: Boolean(user?.passwordHash),
  });
});
