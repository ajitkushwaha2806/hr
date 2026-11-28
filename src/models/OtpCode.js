import mongoose from "mongoose";

const OtpCodeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ["LOGIN", "REGISTER", "RESET_PASSWORD"],
      default: "LOGIN",
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

OtpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
OtpCodeSchema.index({ email: 1, purpose: 1 });

const OtpCode = mongoose.models.OtpCode || mongoose.model("OtpCode", OtpCodeSchema);

export default OtpCode;
