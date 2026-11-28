import React from "react";
import { pdf } from "@react-pdf/renderer";
import PayslipPDF from "@/components/common/payslip/payslip-pdf";
import { getAuthContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, BadRequestError } from "@/lib/api/response-handler";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * POST /api/admin/payslip/download
 * Generates and streams the official Payslip PDF binary directly for download
 */
export const POST = withErrorHandler(async (req) => {
  await getAuthContext();

  const body = await req.json();
  const { employee = {}, company = {}, payroll = {} } = body || {};

  const monthIdx = MONTH_NAMES.indexOf(payroll.month);
  const yearNum = Number(payroll.year);
  if (monthIdx >= 0 && Number.isFinite(yearNum)) {
    const now = new Date();
    const isUnlocked = yearNum * 12 + monthIdx < now.getFullYear() * 12 + now.getMonth();
    if (!isUnlocked) {
      const unlockDate = new Date(yearNum, monthIdx + 1, 1);
      const unlockStr = unlockDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      throw new BadRequestError(`Payslip for ${payroll.month} ${yearNum} can only be downloaded on or after ${unlockStr}.`);
    }
  }

  const empName = employee.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim() || "Employee";
  const month = payroll.month || "Month";
  const year = payroll.year || new Date().getFullYear();
  const cleanName = empName.replace(/[^a-zA-Z0-9_-]/g, "_");

  // Render PDF on server with resilient fallback
  let arrayBuffer;
  try {
    const element = React.createElement(PayslipPDF, {
      employee,
      company,
      payroll,
    });
    const blob = await pdf(element).toBlob();
    arrayBuffer = await blob.arrayBuffer();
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
    arrayBuffer = await blob.arrayBuffer();
  }

  return new Response(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cleanName}_Payslip_${month}_${year}.pdf"`,
      "Content-Length": String(arrayBuffer.byteLength),
    },
  });
});

