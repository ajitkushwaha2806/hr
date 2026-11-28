import { Schema, model, models } from "mongoose";

const organizationInviteSchema = new Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    organizationId: {
      type: String,
      required: true,
      index: true,
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    role: {
      type: String,
      enum: ["org:admin", "org:member"],
      default: "org:member",
    },
    invitedBy: {
      type: String,
      default: null,
    },
    invitedByName: {
      type: String,
      default: "Admin",
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"],
      default: "PENDING",
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

organizationInviteSchema.index({ email: 1, organizationId: 1, status: 1 });

const OrganizationInvite =
  models.OrganizationInvite || model("OrganizationInvite", organizationInviteSchema);

export default OrganizationInvite;
