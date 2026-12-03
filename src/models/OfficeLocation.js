import mongoose from "mongoose";

const OfficeLocationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: String,
      required: [true, "Organization ID is required"],
      index: true,
    },
    officeName: {
      type: String,
      default: "Headquarters Office",
      trim: true,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    radiusMeters: {
      type: Number,
      default: 200,
      min: 10,
      max: 5000,
    },
    matchThreshold: {
      type: Number,
      default: 75,
      min: 50,
      max: 100,
    },
    shiftStart: {
      type: String,
      default: "10:00",
      trim: true,
    },
    shiftEnd: {
      type: String,
      default: "19:00",
      trim: true,
    },
    gracePeriod: {
      type: Number,
      default: 15,
      min: 0,
      max: 120,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    // Company Profile & Legal NDA Details
    companyName: {
      type: String,
      default: "",
      trim: true,
    },
    companyEmail: {
      type: String,
      default: "",
      trim: true,
    },
    companyTagline: {
      type: String,
      default: "",
      trim: true,
    },
    companyAddress: {
      type: String,
      default: "",
      trim: true,
    },
    companyPhone: {
      type: String,
      default: "",
      trim: true,
    },
    companyWebsite: {
      type: String,
      default: "",
      trim: true,
    },
    taxId: {
      type: String,
      default: "",
      trim: true,
    },
    cin: {
      type: String,
      default: "",
      trim: true,
    },
    companyRepresentative: {
      type: String,
      default: "",
      trim: true,
    },
    companyDesignation: {
      type: String,
      default: "Authorized Signatory",
      trim: true,
    },
    signatoryCity: {
      type: String,
      default: "",
      trim: true,
    },
    companyLogo: {
      type: String,
      default: "",
      trim: true,
    },
    // Statutory & Tax Compliance IDs
    companyPan: {
      type: String,
      default: "",
      trim: true,
    },
    companyTan: {
      type: String,
      default: "",
      trim: true,
    },
    pfCode: {
      type: String,
      default: "",
      trim: true,
    },
    esicCode: {
      type: String,
      default: "",
      trim: true,
    },
    ptRegNumber: {
      type: String,
      default: "",
      trim: true,
    },
    msmeUdyam: {
      type: String,
      default: "",
      trim: true,
    },

    // Signatory & Seal / Stamp Details
    signatoryEmail: {
      type: String,
      default: "",
      trim: true,
    },
    signatoryPhone: {
      type: String,
      default: "",
      trim: true,
    },
    signatureImage: {
      type: String,
      default: "",
      trim: true,
    },
    companyStamp: {
      type: String,
      default: "",
      trim: true,
    },

    // Corporate Disbursing Bank Details (For Payslips & Salary Advice)
    disbursingBankName: {
      type: String,
      default: "",
      trim: true,
    },
    disbursingAccountNumber: {
      type: String,
      default: "",
      trim: true,
    },
    disbursingIfsc: {
      type: String,
      default: "",
      trim: true,
    },
    disbursingBranch: {
      type: String,
      default: "",
      trim: true,
    },

    // Policy & Document Defaults
    standardProbationMonths: {
      type: Number,
      default: 3,
    },
    standardNoticePeriodDays: {
      type: Number,
      default: 30,
    },
    standardWeeklyWorkingHours: {
      type: Number,
      default: 45,
    },
    standardPayCycle: {
      type: String,
      default: "Monthly (1st to 30th/31st)",
      trim: true,
    },
    governingLawCity: {
      type: String,
      default: "",
      trim: true,
    },
    appraisalFrequency: {
      type: String,
      default: "Annual",
      trim: true,
    },
    halfDayHours: {
      type: Number,
      default: 4.5,
      min: 1,
      max: 12,
    },
    fullDayHours: {
      type: Number,
      default: 8.0,
      min: 2,
      max: 16,
    },
    weeklyOffDays: {
      type: [String],
      default: ["Saturday", "Sunday"],
    },
    monthlyAllowedLeaves: {
      type: Number,
      default: 4,
      min: 0,
      max: 31,
    },
    payForUnusedLeaves: {
      type: Boolean,
      default: false,
    },
    requireLiveness: {
      type: Boolean,
      default: true,
    },
    salaryStructure: {
      mode: {
        type: String,
        enum: ["simple", "custom"],
        default: "custom",
      },
      earnings: {
        type: [
          {
            label: { type: String, required: true, trim: true },
            calcType: { type: String, enum: ["percent", "fixed"], default: "percent" },
            value: { type: Number, default: 0 },
            enabled: { type: Boolean, default: true },
          },
        ],
        default: [
          { label: "Basic Salary", calcType: "percent", value: 50, enabled: true },
          { label: "HRA", calcType: "percent", value: 20, enabled: true },
          { label: "Special Allowance", calcType: "percent", value: 30, enabled: true },
        ],
      },
      deductions: {
        type: [
          {
            label: { type: String, required: true, trim: true },
            calcType: { type: String, enum: ["percent", "fixed"], default: "fixed" },
            value: { type: Number, default: 0 },
            enabled: { type: Boolean, default: true },
          },
        ],
        default: [],
      },
      enablePf: { type: Boolean, default: true },
      enablePt: { type: Boolean, default: true },
      enableTds: { type: Boolean, default: false },
    },
    strictGeofence: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    calibratedAt: {
      type: Date,
      default: Date.now,
    },
    calibratedBy: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

OfficeLocationSchema.index({ organizationId: 1, isActive: 1 });

export default mongoose.models.OfficeLocation ||
  mongoose.model("OfficeLocation", OfficeLocationSchema);
