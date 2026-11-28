import React from "react";
import { pdf } from "@react-pdf/renderer";
import PayslipPDF from "@/components/common/payslip/payslip-pdf";
import { emailService } from "@/services/backend/email";
import { getAuthContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, BadRequestError } from "@/lib/api/response-handler";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * POST /api/admin/payslip/send
 * Dispatches an official Payslip PDF via email to an employee
 *
 * Payload:
 * {
 *   to: "employee@example.com",
 *   employee: { name, employeeId, designation, department, joiningDate, bankName, accountNumber, ifscCode, panNumber },
 *   company: { name, address, phone, website, logo, signatoryName, signatoryDesignation, signatureImage },
 *   payroll: { month, year, payPeriod, paymentDate, totalDays, workedDays, paidLeaves, lopDays, basicSalary, hra, specialAllowance, pf, pt, tds, lopAmount, grossEarnings, totalDeductions, netSalary, netInWords },
 *   pdfBase64: "data:application/pdf;base64,...", // Optional pre-rendered client PDF
 *   message: "Custom message",
 *   cc: []
 * }
 */
export const POST = withErrorHandler(async (req) => {
  await getAuthContext();

  const body = await req.json();
  const {
    to,
    employee = {},
    company = {},
    payroll = {},
    pdfBase64,
    message,
    cc,
  } = body || {};

  const recipientEmail = to || employee.email;
  if (!recipientEmail) {
    throw new BadRequestError("Recipient email address is required");
  }

  const monthIdx = MONTH_NAMES.indexOf(payroll.month);
  const yearNum = Number(payroll.year);
  if (monthIdx >= 0 && Number.isFinite(yearNum)) {
    const now = new Date();
    const isUnlocked = yearNum * 12 + monthIdx < now.getFullYear() * 12 + now.getMonth();
    if (!isUnlocked) {
      const unlockDate = new Date(yearNum, monthIdx + 1, 1);
      const unlockStr = unlockDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      throw new BadRequestError(`Payslip for ${payroll.month} ${yearNum} can only be sent on or after ${unlockStr}.`);
    }
  }

  const empName = employee.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim() || "Employee";
  const month = payroll.month || "Month";
  const year = payroll.year || new Date().getFullYear();
  const companyName = company.name || "KRAVY & CO";
  const netSalaryFormatted = `₹ ${Number(payroll.netSalary ?? 0).toLocaleString("en-IN")}`;

  let pdfBuffer;
  if (pdfBase64 && typeof pdfBase64 === "string") {
    const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
    pdfBuffer = Buffer.from(cleanBase64, "base64");
  } else {
    // Generate PDF on server with resilient fallback
    try {
      const element = React.createElement(PayslipPDF, {
        employee,
        company,
        payroll,
      });
      const blob = await pdf(element).toBlob();
      const arrayBuffer = await blob.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    } catch (renderErr) {
      console.warn("Primary Payslip PDF render failed, retrying with safe fallback:", renderErr);
      const safeCompany = {
        ...company,
        logo: null,
        signatureImage: null,
        stampImage: null,
        companyStamp: null,
      };
      const fallbackElement = React.createElement(PayslipPDF, {
        employee,
        company: safeCompany,
        payroll,
      });
      const blob = await pdf(fallbackElement).toBlob();
      const arrayBuffer = await blob.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    }
  }

  const sanitizedName = empName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const attachmentFilename = `${sanitizedName}_Payslip_${month}_${year}.pdf`;

  const emailResult = await emailService.sendTemplateEmail({
    to: recipientEmail,
    template: "payslip-ready",
    data: {
      name: empName,
      employeeId: employee.employeeId || "—",
      month,
      year,
      companyName,
      netSalary: netSalaryFormatted,
      payPeriod: payroll.payPeriod || `${month} ${year}`,
      message: message || "Your monthly salary slip has been generated and is attached to this email.",
    },
    cc,
    attachments: [
      {
        filename: attachmentFilename,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });

  return successResponse(
    {
      ...emailResult,
      recipient: recipientEmail,
      attachment: attachmentFilename,
    },
    `Payslip PDF successfully emailed to ${recipientEmail}`
  );
});

