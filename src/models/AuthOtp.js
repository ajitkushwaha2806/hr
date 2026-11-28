import mongoose from "mongoose";

const AuthOtpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    codeHash: {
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
    used: {
      type: Boolean,
      default: false,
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

AuthOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
AuthOtpSchema.index({ email: 1, purpose: 1, used: 1 });

const AuthOtp = mongoose.models.AuthOtp || mongoose.model("AuthOtp", AuthOtpSchema);

export default AuthOtp;
