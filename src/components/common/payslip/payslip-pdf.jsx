"use client";

import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, Font } from "@react-pdf/renderer";

const PRIMARY = "#ec694b";

// Helper to resolve font file path in browser vs Node.js
const getFontSrc = (filename) => {
  if (typeof window !== "undefined") {
    const origin = window.location?.origin || "";
    return `${origin}/fonts/${filename}`;
  }
  const cwd = process?.cwd?.() || "";
  return `${cwd}/public/fonts/${filename}`;
};

// Register Poppins font family
Font.register({
  family: "Poppins",
  fonts: [
    { src: getFontSrc("Poppins-Regular.ttf"), fontWeight: 400 },
    { src: getFontSrc("Poppins-Medium.ttf"), fontWeight: 500 },
    { src: getFontSrc("Poppins-SemiBold.ttf"), fontWeight: 600 },
    { src: getFontSrc("Poppins-Bold.ttf"), fontWeight: 700 },
    { src: getFontSrc("Poppins-Italic.ttf"), fontStyle: "italic" },
  ],
});

export const styles = StyleSheet.create({
  page: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9,
    lineHeight: 1.4,
    color: "#1e293b",
    backgroundColor: "#ffffff",
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 0,
    position: "relative",
  },
  stripTop: {
    width: "100%",
    height: 8,
    backgroundColor: PRIMARY,
  },
  stripBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: PRIMARY,
  },
  container: {
    paddingHorizontal: 36,
    paddingTop: 22,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    maxWidth: "52%",
  },
  logo: {
    width: 44,
    height: 44,
    objectFit: "contain",
  },
  logoPlaceholder: {
    width: 44,
    height: 44,
    backgroundColor: PRIMARY,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
  },
  logoPlaceholderText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Poppins",
    fontWeight: 700,
  },
  companyNameBlock: {
    justifyContent: "center",
  },
  companyName: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 14,
    color: "#0f172a",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  payslipBadge: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 9.5,
    color: PRIMARY,
    marginTop: 2,
    letterSpacing: 0.4,
  },
  headerRight: {
    alignItems: "flex-end",
    maxWidth: "46%",
  },
  companyInfoText: {
    fontSize: 8.5,
    color: "#64748b",
    textAlign: "right",
    lineHeight: 1.35,
  },
  periodPill: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  periodPillText: {
    color: PRIMARY,
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8.5,
    textTransform: "uppercase",
  },
  divider: {
    height: 1,
    backgroundColor: "#e2e8f0",
    marginBottom: 14,
  },

  // Employee details section
  sectionTitle: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 9.5,
    color: "#0f172a",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  metaGrid: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 4,
    marginBottom: 14,
    backgroundColor: "#f8fafc",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  metaRowLast: {
    flexDirection: "row",
  },
  metaCell: {
    width: "50%",
    flexDirection: "row",
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  metaCellBorder: {
    borderRightWidth: 1,
    borderRightColor: "#e2e8f0",
  },
  metaLabel: {
    width: "42%",
    color: "#64748b",
    fontSize: 8,
    fontFamily: "Poppins",
    fontWeight: 500,
  },
  metaValue: {
    width: "58%",
    color: "#0f172a",
    fontSize: 8.5,
    fontFamily: "Poppins",
    fontWeight: 600,
  },

  // Tables side by side
  tablesContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  tableCol: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 4,
  },
  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f1f5f9",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  tableHeaderText: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8.5,
    color: "#0f172a",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4.5,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  tableRowLabel: {
    fontSize: 8.5,
    color: "#334155",
  },
  tableRowValue: {
    fontSize: 8.5,
    fontFamily: "Poppins",
    fontWeight: 500,
    color: "#0f172a",
  },
  tableTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: "#cbd5e1",
  },
  tableTotalLabel: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8.5,
    color: "#0f172a",
  },
  tableTotalValue: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 9,
    color: "#0f172a",
  },

  // Net salary block
  netBlock: {
    flexDirection: "row",
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 6,
    padding: 10,
    marginBottom: 14,
    justifyContent: "space-between",
    alignItems: "center",
  },
  netLeft: {
    flex: 1,
  },
  netTitle: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 10,
    color: PRIMARY,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  netWords: {
    fontSize: 8,
    color: "#475569",
    marginTop: 2,
    fontStyle: "italic",
  },
  netRight: {
    alignItems: "flex-end",
  },
  netAmount: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 16,
    color: PRIMARY,
  },

  // Signatory & Notes
  footerSection: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  footerNotes: {
    maxWidth: "60%",
  },
  noteTitle: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8,
    color: "#64748b",
    marginBottom: 2,
  },
  noteText: {
    fontSize: 7.5,
    color: "#94a3b8",
    lineHeight: 1.35,
  },
  signatoryBlock: {
    alignItems: "center",
    minWidth: 120,
  },
  signatureImage: {
    width: 80,
    height: 32,
    objectFit: "contain",
    marginBottom: 4,
  },
  signatureLine: {
    width: 130,
    height: 1,
    backgroundColor: "#cbd5e1",
    marginBottom: 4,
  },
  signatoryName: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8.5,
    color: "#0f172a",
  },
  signatoryDesignation: {
    fontSize: 7.5,
    color: "#64748b",
  },
});

export function numberToWords(num) {
  const n = Math.round(Number(num) || 0);
  if (n <= 0) return "Zero Rupees Only";

  const units = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  function convertLessThanOneThousand(val) {
    let result = "";
    if (val >= 100) {
      result += units[Math.floor(val / 100)] + " Hundred ";
      val %= 100;
    }
    if (val >= 20) {
      result += tens[Math.floor(val / 10)] + (val % 10 !== 0 ? "-" + units[val % 10] : "") + " ";
    } else if (val > 0) {
      result += units[val] + " ";
    }
    return result;
  }

  let words = "";
  let remainder = n;

  // Crores (1,00,00,000)
  if (remainder >= 10000000) {
    words += convertLessThanOneThousand(Math.floor(remainder / 10000000)) + "Crore ";
    remainder %= 10000000;
  }
  // Lakhs (1,00,000)
  if (remainder >= 100000) {
    words += convertLessThanOneThousand(Math.floor(remainder / 100000)) + "Lakh ";
    remainder %= 100000;
  }
  // Thousands (1,000)
  if (remainder >= 1000) {
    words += convertLessThanOneThousand(Math.floor(remainder / 1000)) + "Thousand ";
    remainder %= 1000;
  }
  // Hundreds and remainder
  if (remainder > 0) {
    words += convertLessThanOneThousand(remainder);
  }

  return `Rupees ${words.trim()} Only`;
}

const resolveImageSrc = (src) => {
  if (!src || typeof src !== "string") return null;
  const trimmed = src.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("data:") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (typeof window !== "undefined") {
    const origin = window.location?.origin || "";
    const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${origin}${cleanPath}`;
  }

  try {
    const cwd = process?.cwd?.() || "";
    const pathWithoutQuery = trimmed.split("?")[0];
    const cleanPath = pathWithoutQuery.startsWith("/") ? pathWithoutQuery.slice(1) : pathWithoutQuery;
    return `${cwd}/public/${cleanPath}`;
  } catch {
    return trimmed;
  }
};

export default function PayslipPDF({
  employee = {},
  company = {},
  payroll = {},
}) {
  const companyName = company.name || company.companyName || "HrBook.in";
  const logoSrc = resolveImageSrc(company.logo);
  const signatureSrc = resolveImageSrc(company.signatureImage);
  const stampSrc = resolveImageSrc(company.stampImage || company.companyStamp);

  const empName = employee.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim() || "Employee";
  const empId = employee.employeeId || "—";
  const designation = employee.designation || "Employee";
  const department = employee.department || "General";
  const joiningDate = employee.joiningDate || employee.dateOfJoining || "—";
  const bankName = employee.bankName || "—";
  const accountNumber = employee.accountNumber || "—";
  const ifscCode = employee.ifscCode || "—";
  const panNumber = employee.panNumber || "—";
  const uanNumber = employee.uanNumber || "—";

  const month = payroll.month || "November";
  const year = payroll.year || 2026;
  const payPeriod = payroll.payPeriod || `${month} ${year}`;
  const paymentDate = payroll.paymentDate || `30 ${month.slice(0, 3)} ${year}`;
  const totalDays = Number(payroll.totalDays ?? 30);
  const workedDays = Number(payroll.workedDays ?? 30);
  const paidLeaves = Number(payroll.paidLeaves ?? 0);
  const lopDays = Number(payroll.lopDays ?? 0);

  // Earnings
  const basicSalary = Number(payroll.basicSalary || 0);
  const hra = Number(payroll.hra || 0);
  const specialAllowance = Number(payroll.specialAllowance || 0);
  const otherAllowance = Number(payroll.otherAllowance || 0);
  const bonus = Number(payroll.bonus || 0);
  const grossEarnings = Number(
    payroll.grossEarnings ?? (basicSalary + hra + specialAllowance + otherAllowance + bonus)
  );

  // Deductions
  const pf = Number(payroll.pf || 0);
  const pt = Number(payroll.pt || 0);
  const tds = Number(payroll.tds || 0);
  const lopAmount = Number(payroll.lopAmount || 0);
  const otherDeductions = Number(payroll.otherDeductions || 0);
  const totalDeductions = Number(
    payroll.totalDeductions ?? (pf + pt + tds + lopAmount + otherDeductions)
  );

  const earningsItems = Array.isArray(payroll.earningsItems) && payroll.earningsItems.length > 0
    ? payroll.earningsItems
    : [
        { label: "Basic Salary", amount: basicSalary },
        { label: "House Rent Allowance (HRA)", amount: hra },
        { label: "Special Allowance", amount: specialAllowance },
        ...(otherAllowance > 0 ? [{ label: "Other Allowance", amount: otherAllowance }] : []),
        ...(bonus > 0 ? [{ label: "Performance Bonus", amount: bonus }] : []),
      ];

  const deductionItems = Array.isArray(payroll.deductionItems)
    ? payroll.deductionItems
    : [
        { label: "Provident Fund (PF)", amount: pf },
        { label: "Professional Tax (PT)", amount: pt },
        { label: "Income Tax / TDS", amount: tds },
        ...(lopAmount > 0 ? [{ label: `Loss of Pay (${lopDays} days)`, amount: lopAmount, isLop: true }] : []),
        ...(otherDeductions > 0 ? [{ label: "Other Deductions", amount: otherDeductions }] : []),
      ];

  const netSalary = Math.max(0, grossEarnings - totalDeductions);
  const netInWords = payroll.netInWords || numberToWords(netSalary);

  const signatoryName = company.signatoryName || "Akash Verma";
  const signatoryDesignation = company.signatoryDesignation || "Director / Founder";

  const formatCurrency = (val) => `₹ ${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <Document title={`${empName}_Payslip_${month}_${year}`}>
      <Page size="A4" style={styles.page}>
        {/* Top Accent Strip */}
        <View style={styles.stripTop} />

        <View style={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              {logoSrc ? (
                // eslint-disable-next-line jsx-a11y/alt-text
                <Image src={logoSrc} style={styles.logo} />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Text style={styles.logoPlaceholderText}>{companyName.charAt(0)}</Text>
                </View>
              )}
              <View style={styles.companyNameBlock}>
                <Text style={styles.companyName}>{companyName}</Text>
                <Text style={styles.payslipBadge}>SALARY SLIP</Text>
              </View>
            </View>

            <View style={styles.headerRight}>
              {company.address ? <Text style={styles.companyInfoText}>{company.address}</Text> : null}
              {company.phone ? <Text style={styles.companyInfoText}>{company.phone}</Text> : null}
              {company.website ? <Text style={styles.companyInfoText}>{company.website}</Text> : null}
              {(company.companyPan || company.taxId) ? (
                <Text style={styles.companyInfoText}>
                  {company.companyPan ? `PAN: ${company.companyPan}` : ""}{company.companyPan && company.taxId ? " · " : ""}{company.taxId ? `GST: ${company.taxId}` : ""}
                </Text>
              ) : null}
              {(company.pfCode || company.esicCode) ? (
                <Text style={styles.companyInfoText}>
                  {company.pfCode ? `PF Est: ${company.pfCode}` : ""}{company.pfCode && company.esicCode ? " · " : ""}{company.esicCode ? `ESIC: ${company.esicCode}` : ""}
                </Text>
              ) : null}
              <View style={styles.periodPill}>
                <Text style={styles.periodPillText}>{payPeriod}</Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Employee & Pay Details */}
          <View style={styles.metaGrid}>
            <View style={styles.metaRow}>
              <View style={[styles.metaCell, styles.metaCellBorder]}>
                <Text style={styles.metaLabel}>Employee Name:</Text>
                <Text style={styles.metaValue}>{empName}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Employee ID:</Text>
                <Text style={styles.metaValue}>{empId}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={[styles.metaCell, styles.metaCellBorder]}>
                <Text style={styles.metaLabel}>Designation:</Text>
                <Text style={styles.metaValue}>{designation}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Department:</Text>
                <Text style={styles.metaValue}>{department}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={[styles.metaCell, styles.metaCellBorder]}>
                <Text style={styles.metaLabel}>Date of Joining:</Text>
                <Text style={styles.metaValue}>{joiningDate}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Disbursement Date:</Text>
                <Text style={styles.metaValue}>{paymentDate}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={[styles.metaCell, styles.metaCellBorder]}>
                <Text style={styles.metaLabel}>Bank Name:</Text>
                <Text style={styles.metaValue}>{bankName}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>A/C Number:</Text>
                <Text style={styles.metaValue}>{accountNumber}</Text>
              </View>
            </View>

            <View style={styles.metaRowLast}>
              <View style={[styles.metaCell, styles.metaCellBorder]}>
                <Text style={styles.metaLabel}>IFSC / PAN / UAN:</Text>
                <Text style={styles.metaValue}>
                  {ifscCode !== "—" ? ifscCode : ""}{panNumber !== "—" ? ` · ${panNumber}` : ""}{uanNumber !== "—" ? ` · UAN: ${uanNumber}` : ""}
                  {ifscCode === "—" && panNumber === "—" && uanNumber === "—" ? "—" : ""}
                </Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Days (Total/Pay):</Text>
                <Text style={styles.metaValue}>
                  {totalDays} Total / {workedDays + paidLeaves} Paid ({lopDays} LOP)
                </Text>
              </View>
            </View>
          </View>

          {/* Earnings & Deductions Tables Side-by-Side */}
          <View style={styles.tablesContainer}>
            {/* Earnings Table */}
            <View style={styles.tableCol}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Earnings</Text>
                <Text style={styles.tableHeaderText}>Amount (₹)</Text>
              </View>
              {earningsItems.map((item, idx) => (
                <View key={`${item.label}-${idx}`} style={styles.tableRow}>
                  <Text style={styles.tableRowLabel}>{item.label}</Text>
                  <Text style={styles.tableRowValue}>{formatCurrency(item.amount)}</Text>
                </View>
              ))}
              <View style={styles.tableTotalRow}>
                <Text style={styles.tableTotalLabel}>Gross Earnings</Text>
                <Text style={styles.tableTotalValue}>{formatCurrency(grossEarnings)}</Text>
              </View>
            </View>

            {/* Deductions Table */}
            <View style={styles.tableCol}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Deductions</Text>
                <Text style={styles.tableHeaderText}>Amount (₹)</Text>
              </View>
              {deductionItems.length === 0 ? (
                <View style={styles.tableRow}>
                  <Text style={styles.tableRowLabel}>No Deductions</Text>
                  <Text style={styles.tableRowValue}>{formatCurrency(0)}</Text>
                </View>
              ) : (
                deductionItems.map((item, idx) => (
                  <View key={`${item.label}-${idx}`} style={styles.tableRow}>
                    <Text style={styles.tableRowLabel}>{item.label}</Text>
                    <Text style={styles.tableRowValue}>{formatCurrency(item.amount)}</Text>
                  </View>
                ))
              )}
              <View style={styles.tableTotalRow}>
                <Text style={styles.tableTotalLabel}>Total Deductions</Text>
                <Text style={styles.tableTotalValue}>{formatCurrency(totalDeductions)}</Text>
              </View>
            </View>
          </View>

          {/* Net Salary Summary Block */}
          <View style={styles.netBlock}>
            <View style={styles.netLeft}>
              <Text style={styles.netTitle}>Net Salary Payable</Text>
              <Text style={styles.netWords}>{netInWords}</Text>
            </View>
            <View style={styles.netRight}>
              <Text style={styles.netAmount}>{formatCurrency(netSalary)}</Text>
            </View>
          </View>

          {/* Signatory & Disclaimer */}
          <View style={styles.footerSection}>
            <View style={styles.footerNotes}>
              <Text style={styles.noteTitle}>Note & Disclaimers:</Text>
              <Text style={styles.noteText}>
                • This payslip is confidential and intended solely for the recipient employee.
              </Text>
              <Text style={styles.noteText}>
                • This is a computer-generated salary slip and does not require an ink signature.
              </Text>
              <Text style={styles.noteText}>
                • For any discrepancies in hours, deductions, or allowances, please contact HR/Payroll within 5 working days.
              </Text>
            </View>

            <View style={[styles.signatoryBlock, { flexDirection: "row", alignItems: "flex-end", gap: 8 }]}>
              {stampSrc ? (
                // eslint-disable-next-line jsx-a11y/alt-text
                <Image src={stampSrc} style={{ width: 38, height: 38, objectFit: "contain" }} />
              ) : null}
              <View style={{ alignItems: "center" }}>
                {signatureSrc ? (
                  // eslint-disable-next-line jsx-a11y/alt-text
                  <Image src={signatureSrc} style={styles.signatureImage} />
                ) : (
                  <View style={styles.signatureLine} />
                )}
                <Text style={styles.signatoryName}>{signatoryName}</Text>
                <Text style={styles.signatoryDesignation}>
                  {signatoryDesignation}, {companyName}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom Accent Strip */}
        <View style={styles.stripBottom} />
      </Page>
    </Document>
  );
}
