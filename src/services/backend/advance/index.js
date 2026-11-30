import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import SalaryAdvance from "@/models/SalaryAdvance";
import { BadRequestError, NotFoundError, ForbiddenError } from "@/lib/api/response-handler";

function getNextMonthKey() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

export class AdvanceService {
  static async resolveEmployee(clerkUser, organizationId) {
    await dbConnect();
    const email = clerkUser?.emailAddresses?.[0]?.emailAddress || "";

    const employee = await Employee.findOne({
      organizationId,
      $or: [{ clerkId: clerkUser.id }, ...(email ? [{ email: email.toLowerCase() }] : [])],
    }).lean();

    if (!employee) {
      throw new NotFoundError("Employee profile not found for your account");
    }

    return employee;
  }

  static async getMyAdvances(clerkUser, organizationId) {
    const employee = await this.resolveEmployee(clerkUser, organizationId);

    const advances = await SalaryAdvance.find({
      organizationId,
      employeeId: employee._id,
      status: { $ne: "CANCELLED" },
    })
      .sort({ createdAt: -1 })
      .lean();

    const pendingAmount = advances
      .filter((a) => a.status === "PENDING")
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const approvedAmount = advances
      .filter((a) => a.status === "APPROVED")
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const disbursedAmount = advances
      .filter((a) => a.status === "DISBURSED")
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    const monthlySalary = Number(employee.salary) || 0;
    const maxRecommended = monthlySalary > 0 ? Math.round(monthlySalary * 0.5) : 0;

    return {
      employee: {
        id: String(employee._id),
        name: employee.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim(),
        email: employee.email || "",
        department: employee.department || "General",
        designation: employee.designation || "",
        salary: monthlySalary,
      },
      summary: {
        pendingAmount,
        approvedAmount,
        disbursedAmount,
        totalActiveAmount: pendingAmount + approvedAmount + disbursedAmount,
        pendingCount: advances.filter((a) => a.status === "PENDING").length,
        maxRecommended,
      },
      advances: advances.map((a) => ({
        ...a,
        _id: String(a._id),
        employeeId: String(a.employeeId),
      })),
    };
  }

  static async requestAdvance(clerkUser, organizationId, payload = {}) {
    const employee = await this.resolveEmployee(clerkUser, organizationId);

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < 1) {
      throw new BadRequestError("Please enter a valid whole-number advance amount of at least ₹1");
    }

    const reason = String(payload.reason || "").trim();
    if (reason.length < 3) {
      throw new BadRequestError("Please provide a brief reason for the advance request");
    }

    const repaymentMonths = Math.min(6, Math.max(1, Math.round(Number(payload.repaymentMonths) || 1)));
    const urgency = payload.urgency === "URGENT" ? "URGENT" : "NORMAL";
    const repaymentStartMonth = String(payload.repaymentStartMonth || "").trim() || getNextMonthKey();

    const empName =
      employee.name ||
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
      employee.email ||
      "Employee";

    const record = await SalaryAdvance.create({
      organizationId,
      employeeId: employee._id,
      clerkId: clerkUser.id,
      employeeName: empName,
      employeeEmail: employee.email || "",
      department: employee.department || "General",
      designation: employee.designation || "",
      avatar: employee.avatar || "",
      monthlyGrossSalary: Number(employee.salary) || 0,
      amount,
      repaymentMonths,
      repaymentStartMonth,
      urgency,
      reason,
      status: "PENDING",
      appliedAt: new Date(),
    });

    return {
      ...record.toObject(),
      _id: String(record._id),
      employeeId: String(record.employeeId),
    };
  }

  static async cancelAdvance(clerkUser, organizationId, advanceId) {
    const employee = await this.resolveEmployee(clerkUser, organizationId);

    const record = await SalaryAdvance.findOne({
      _id: advanceId,
      organizationId,
    });

    if (!record) {
      throw new NotFoundError("Advance request not found");
    }

    if (String(record.employeeId) !== String(employee._id)) {
      throw new ForbiddenError("You can only cancel your own advance requests");
    }

    if (record.status !== "PENDING") {
      throw new BadRequestError("Only pending advance requests can be cancelled");
    }

    record.status = "CANCELLED";
    await record.save();

    return { _id: String(record._id), status: record.status };
  }

  static async adminGetAdvances(organizationId, { status = "all", search = "" } = {}) {
    await dbConnect();

    const baseQuery = {
      organizationId,
      status: { $ne: "CANCELLED" },
    };

    const allRecords = await SalaryAdvance.find(baseQuery).sort({ createdAt: -1 }).lean();

    const stats = {
      total: allRecords.length,
      pending: 0,
      approved: 0,
      disbursed: 0,
      rejected: 0,
      pendingAmount: 0,
      approvedAmount: 0,
      disbursedAmount: 0,
    };

    for (const r of allRecords) {
      const amt = Number(r.amount) || 0;
      if (r.status === "PENDING") {
        stats.pending += 1;
        stats.pendingAmount += amt;
      } else if (r.status === "APPROVED") {
        stats.approved += 1;
        stats.approvedAmount += amt;
      } else if (r.status === "DISBURSED") {
        stats.disbursed += 1;
        stats.disbursedAmount += amt;
      } else if (r.status === "REJECTED") {
        stats.rejected += 1;
      }
    }

    let filtered = allRecords;
    if (status && status !== "all") {
      const upper = status.toUpperCase();
      filtered = filtered.filter((r) => r.status === upper);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.employeeName || "").toLowerCase().includes(q) ||
          (r.department || "").toLowerCase().includes(q) ||
          (r.reason || "").toLowerCase().includes(q) ||
          (r.disbursementRef || "").toLowerCase().includes(q)
      );
    }

    return {
      stats,
      advances: filtered.map((a) => ({
        ...a,
        _id: String(a._id),
        employeeId: String(a.employeeId),
      })),
    };
  }

  static async adminReviewAdvance(
    clerkUser,
    organizationId,
    advanceId,
    { action, adminRemarks = "", disbursementRef = "" } = {}
  ) {
    await dbConnect();

    if (!advanceId) {
      throw new BadRequestError("Advance request ID is required");
    }

    const record = await SalaryAdvance.findOne({ _id: advanceId, organizationId });
    if (!record) {
      throw new NotFoundError("Advance request not found");
    }

    const normalizedAction = String(action || "").toUpperCase();
    const reviewerName =
      clerkUser?.name ||
      clerkUser?.fullName ||
      `${clerkUser?.firstName || ""} ${clerkUser?.lastName || ""}`.trim() ||
      clerkUser?.username ||
      clerkUser?.emailAddresses?.[0]?.emailAddress ||
      "Admin";

    if (normalizedAction === "APPROVE") {
      if (record.status !== "PENDING") {
        throw new BadRequestError("Only pending requests can be approved");
      }
      record.status = "APPROVED";
      record.adminRemarks = String(adminRemarks || "").trim();
      record.reviewedBy = reviewerName;
      record.reviewedAt = new Date();
    } else if (normalizedAction === "DISBURSE") {
      if (record.status !== "PENDING" && record.status !== "APPROVED") {
        throw new BadRequestError("Only pending or approved requests can be marked as disbursed");
      }
      record.status = "DISBURSED";
      record.adminRemarks = String(adminRemarks || record.adminRemarks || "").trim();
      record.disbursementRef = String(disbursementRef || "").trim();
      record.reviewedBy = reviewerName;
      record.reviewedAt = record.reviewedAt || new Date();
      record.disbursedAt = new Date();
    } else if (normalizedAction === "REJECT") {
      if (record.status !== "PENDING" && record.status !== "APPROVED") {
        throw new BadRequestError("Only pending or approved requests can be rejected");
      }
      const trimmedRemarks = String(adminRemarks || "").trim();
      if (!trimmedRemarks) {
        throw new BadRequestError("Please provide a reason for rejecting this advance request");
      }
      record.status = "REJECTED";
      record.adminRemarks = trimmedRemarks;
      record.reviewedBy = reviewerName;
      record.reviewedAt = new Date();
    } else {
      throw new BadRequestError("Invalid action. Use APPROVE, DISBURSE, or REJECT");
    }

    await record.save();

    return {
      ...record.toObject(),
      _id: String(record._id),
      employeeId: String(record.employeeId),
    };
  }

  static async adminCreateAdvance(clerkUser, organizationId, payload = {}) {
    await dbConnect();

    const { employeeId } = payload;
    if (!employeeId) {
      throw new BadRequestError("Please select an employee");
    }

    const employee = await Employee.findOne({ _id: employeeId, organizationId }).lean();
    if (!employee) {
      throw new NotFoundError("Selected employee not found");
    }

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < 1) {
      throw new BadRequestError("Please enter a valid whole-number advance amount of at least ₹1");
    }

    const adminName =
      clerkUser?.name ||
      clerkUser?.fullName ||
      `${clerkUser?.firstName || ""} ${clerkUser?.lastName || ""}`.trim() ||
      clerkUser?.username ||
      clerkUser?.emailAddresses?.[0]?.emailAddress ||
      "Admin";

    const repaymentMonths = Math.min(6, Math.max(1, Math.round(Number(payload.repaymentMonths) || 1)));
    const status = payload.status === "APPROVED" ? "APPROVED" : "DISBURSED";
    const reason = String(payload.reason || "").trim() || `Direct advance recorded by ${adminName}`;
    const disbursementRef = String(payload.disbursementRef || "").trim();
    const adminRemarks = String(payload.adminRemarks || "").trim();

    const empName =
      employee.name ||
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
      employee.email ||
      "Employee";

    const record = await SalaryAdvance.create({
      organizationId,
      employeeId: employee._id,
      clerkId: employee.clerkId || null,
      employeeName: empName,
      employeeEmail: employee.email || "",
      department: employee.department || "General",
      designation: employee.designation || "",
      avatar: employee.avatar || "",
      monthlyGrossSalary: Number(employee.salary) || 0,
      amount,
      repaymentMonths,
      repaymentStartMonth: getNextMonthKey(),
      urgency: "NORMAL",
      reason,
      status,
      disbursementRef,
      adminRemarks,
      reviewedBy: adminName,
      reviewedAt: new Date(),
      disbursedAt: status === "DISBURSED" ? new Date() : null,
      appliedAt: new Date(),
    });

    return {
      ...record.toObject(),
      _id: String(record._id),
      employeeId: String(record.employeeId),
    };
  }
}

