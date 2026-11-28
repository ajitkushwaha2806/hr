import mongoose from "mongoose";

const OrganizationSchema = new mongoose.Schema(
  {
    orgId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: "default_org",
      index: true,
    },
    name: {
      type: String,
      required: [true, "Organization name is required"],
      trim: true,
      default: "HrBook.in Organization",
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      default: "default-org",
    },
    logo: {
      type: String,
      default: "/assets/icons/logo.png",
    },
    email: {
      type: String,
      default: "",
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    website: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Organization ||
  mongoose.model("Organization", OrganizationSchema);

