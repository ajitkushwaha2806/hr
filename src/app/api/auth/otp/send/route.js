import dbConnect from "@/lib/db";
import User from "@/models/User";
import AuthOtp from "@/models/AuthOtp";
import { generateOtpCode, hashOtpCode, sendAuthOtpEmail } from "@/lib/auth/otp";
import { withErrorHandler, successResponse, BadRequestError, NotFoundError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const body = await req.json();

  const email = String(body?.email || "").toLowerCase().trim();
  const purpose = ["LOGIN", "REGISTER", "RESET_PASSWORD"].includes(body?.purpose)
    ? body.purpose
    : "LOGIN";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestError("Please enter a valid email address");
  }

  const existingUser = await User.findOne({ email }).select("+passwordHash").lean();

  if (purpose === "RESET_PASSWORD" && !existingUser) {
    throw new NotFoundError("No account found with this email address");
  }

  if (purpose === "REGISTER" && existingUser?.passwordHash) {
    throw new BadRequestError("An account with this email already exists. Please sign in.");
  }

  // Throttle resends to 30 seconds
  const recent = await AuthOtp.findOne({
    email,
    purpose,
    used: false,
    createdAt: { $gte: new Date(Date.now() - 30 * 1000) },
  }).lean();

  if (recent) {
    throw new BadRequestError("Please wait 30 seconds before requesting another code");
  }

  await AuthOtp.updateMany({ email, purpose, used: false }, { $set: { used: true } });

  const code = generateOtpCode();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await AuthOtp.create({
    email,
    codeHash,
    purpose,
    expiresAt,
  });

  await sendAuthOtpEmail({
    to: email,
    code,
    purpose,
    userName: existingUser?.name || "",
  });

  return successResponse({ email, purpose }, "Verification code sent to your email");
});
