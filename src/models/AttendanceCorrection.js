import mongoose from "mongoose";

const AttendanceCorrectionSchema = new mongoose.Schema(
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
    avatar: {
      type: String,
      default: "",
    },
    date: {
      type: String, // YYYY-MM-DD
      required: [true, "Attendance date is required"],
      index: true,
    },
    currentStatus: {
      type: String,
      default: "",
    },
    requestedStatus: {
      type: String,
      enum: ["PRESENT", "HALF_DAY", "CHECK_OUT_FIX"],
      default: "PRESENT",
    },
    reason: {
      type: String,
      required: [true, "Reason for correction is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    adminRemarks: {
      type: String,
      default: "",
      trim: true,
    },
    reviewedBy: {
      type: String,
      default: null,
    },
    reviewedAt: {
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

AttendanceCorrectionSchema.index({ organizationId: 1, employeeId: 1, date: 1 });
AttendanceCorrectionSchema.index({ organizationId: 1, status: 1 });

export default mongoose.models.AttendanceCorrection ||
  mongoose.model("AttendanceCorrection", AttendanceCorrectionSchema);
