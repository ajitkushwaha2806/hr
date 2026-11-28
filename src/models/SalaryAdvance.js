import mongoose from "mongoose";

const SalaryAdvanceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: String,
      required: [true, "Organization ID is required"],
      index: true,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "Employee ID is required"],
      index: true,
    },
    clerkId: {
      type: String,
      index: true,
      default: null,
    },
    employeeName: {
      type: String,
      default: "",
    },
    employeeEmail: {
      type: String,
      default: "",
    },
    department: {
      type: String,
      default: "General",
    },
    designation: {
      type: String,
      default: "",
    },
    avatar: {
      type: String,
      default: "",
    },
    monthlyGrossSalary: {
      type: Number,
      default: 0,
    },
    amount: {
      type: Number,
      required: [true, "Advance amount is required"],
      min: [100, "Minimum advance amount is ₹100"],
    },
    repaymentMonths: {
      type: Number,
      default: 1,
      min: 1,
      max: 6,
    },
    repaymentStartMonth: {
      type: String,
      default: "",
    },
    urgency: {
      type: String,
      enum: ["NORMAL", "URGENT"],
      default: "NORMAL",
    },
    reason: {
      type: String,
      required: [true, "Reason for salary advance is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "DISBURSED", "REJECTED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    adminRemarks: {
      type: String,
      default: "",
    },
    disbursementRef: {
      type: String,
      default: "",
    },
    reviewedBy: {
      type: String,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    disbursedAt: {
      type: Date,
      default: null,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

SalaryAdvanceSchema.index({ organizationId: 1, employeeId: 1, createdAt: -1 });
SalaryAdvanceSchema.index({ organizationId: 1, status: 1, createdAt: -1 });

const SalaryAdvance =
  mongoose.models.SalaryAdvance || mongoose.model("SalaryAdvance", SalaryAdvanceSchema);

export default SalaryAdvance;

