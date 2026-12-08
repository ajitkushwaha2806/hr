import { Schema, model, models, Types } from "mongoose";

const userSchema = new Schema(
  {
    clerkId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },

    passwordHash: {
      type: String,
      default: null,
      select: false,
    },

    googleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    authProviders: {
      type: [String],
      default: [],
    },

    role: {
      type: String,
      enum: [
        "thunder-admin",
        "SUPER_ADMIN",
        "HR_ADMIN",
        "HR_MANAGER",
        "FINANCE_MANAGER",
        "TEAM_LEAD",
        "EMPLOYEE",
        "ADMIN",
        "org:admin",
        "org:member",
      ],
      default: "EMPLOYEE",
      index: true,
    },

    organizationId: {
      type: String,
      default: null,
      index: true,
    },

    memberships: {
      type: [
        {
          organizationId: { type: String, required: true },
          role: {
            type: String,
            enum: ["org:admin", "org:member"],
            default: "org:member",
          },
          employeeProfile: {
            type: Types.ObjectId,
            ref: "Employee",
            default: null,
          },
          joinedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
      default: "ACTIVE",
      index: true,
    },

    isOnboarded: {
      type: Boolean,
      default: false,
    },

    employeeProfile: {
      type: Types.ObjectId,
      ref: "Employee",
      default: null,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const User = models.User || model("User", userSchema);
export default User;