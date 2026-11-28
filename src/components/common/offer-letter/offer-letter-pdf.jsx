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
    fontSize: 9.5,
    lineHeight: 1.48,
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
    paddingHorizontal: 42,
    paddingTop: 26,
    paddingBottom: 30,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    maxWidth: "50%",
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
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  headerDivider: {
    width: 24,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  headerDividerText: {
    fontSize: 24,
    color: "#cbd5e1",
    textAlign: "center",
    fontFamily: "Poppins",
    fontWeight: 400,
  },
  headerRight: {
    maxWidth: "46%",
    textAlign: "right",
    alignItems: "flex-end",
  },
  headerContactText: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 8.8,
    color: "#334155",
    lineHeight: 1.35,
    textAlign: "right",
  },
  headerWebsite: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 8.8,
    color: PRIMARY,
    marginTop: 2,
    textAlign: "right",
  },

  recipientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 22,
    marginBottom: 10,
  },
  toCandidate: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 10.5,
    color: "#0f172a",
  },
  issueDate: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: 10,
    color: "#0f172a",
  },

  openingParagraph: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9.5,
    lineHeight: 1.48,
    color: "#1e293b",
    marginBottom: 9,
    textAlign: "justify",
  },
  boldBlue: {
    fontFamily: "Poppins",
    fontWeight: 600,
    color: PRIMARY,
  },
  boldBlack: {
    fontFamily: "Poppins",
    fontWeight: 600,
    color: "#0f172a",
  },

  detailsCard: {
    marginBottom: 9,
    gap: 2.5,
  },
  detailItem: {
    flexDirection: "row",
    fontSize: 9.5,
    lineHeight: 1.35,
  },
  detailLabel: {
    fontFamily: "Poppins",
    fontWeight: 600,
    color: "#0f172a",
    width: 135,
  },
  detailValue: {
    fontFamily: "Poppins",
    fontWeight: 400,
    color: "#334155",
    flex: 1,
  },

  section: {
    marginTop: 7,
    marginBottom: 7,
  },
  sectionTitle: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 10,
    color: "#0f172a",
    marginBottom: 3,
  },
  sectionIntro: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9.2,
    color: "#334155",
    marginBottom: 3,
  },
  bulletList: {
    marginLeft: 6,
    gap: 2,
  },
  bulletItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    fontSize: 9.2,
    lineHeight: 1.35,
    color: "#334155",
  },
  bulletDot: {
    width: 10,
    fontSize: 9.5,
    color: "#0f172a",
    fontFamily: "Poppins",
    fontWeight: 700,
  },
  bulletText: {
    flex: 1,
    color: "#334155",
    fontFamily: "Poppins",
    fontWeight: 400,
  },

  bodyParagraph: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9.2,
    lineHeight: 1.38,
    color: "#334155",
    textAlign: "justify",
    marginBottom: 2.5,
  },

  closingText: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9.5,
    color: "#1e293b",
    marginTop: 7,
    marginBottom: 12,
    lineHeight: 1.35,
  },

  signRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 6,
    paddingTop: 3,
  },
  signLeft: {
    flexDirection: "column",
  },
  sincerely: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9.5,
    color: "#334155",
    marginBottom: 2,
  },
  signatoryName: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 10.5,
    color: "#0f172a",
  },
  signatoryRole: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9,
    color: "#475569",
    marginTop: 1,
  },
  signatoryCompany: {
    fontFamily: "Poppins",
    fontWeight: 400,
    fontSize: 9,
    color: "#475569",
    marginTop: 1,
  },
  signRight: {
    alignItems: "flex-end",
    justifyContent: "flex-end",
    minWidth: 120,
    minHeight: 45,
  },
  signatureImage: {
    width: 110,
    height: 48,
    objectFit: "contain",
  },
  signatureHandwrittenText: {
    fontFamily: "Poppins",
    fontWeight: 600,
    fontStyle: "italic",
    fontSize: 18,
    color: "#0f172a",
    letterSpacing: 1.2,
    borderBottomWidth: 1,
    borderBottomColor: "#94a3b8",
    paddingBottom: 2,
  },
});

function resolveImageSrc(src) {
  if (!src || typeof src !== "string") return null;
  const trimmed = src.trim();
  if (!trimmed) return null;

  // Direct web URL or base64 data
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed;
  }

  // Browser client
  if (typeof window !== "undefined") {
    const origin = window.location?.origin || "";
    const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${origin}${cleanPath}`;
  }

  // Node.js server
  try {
    const cwd = process?.cwd?.() || "";
    // Remove query params like ?v=2 for disk paths
    const pathWithoutQuery = trimmed.split("?")[0];
    const cleanPath = pathWithoutQuery.startsWith("/") ? pathWithoutQuery.slice(1) : pathWithoutQuery;
    return `${cwd}/public/${cleanPath}`;
  } catch {
    return trimmed;
  }
}

export default function OfferLetterPDF({
  candidate = {},
  company = {},
  content = {},
}) {
  const candidateName = candidate.name || "Candidate";
  const position = candidate.designation || candidate.position || "Employee";
  const employmentType = candidate.employmentType || "Full-Time";
  const joiningDate = candidate.joiningDate || candidate.startDate || new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const duration = candidate.duration || (employmentType.toLowerCase().includes("intern") ? "six (6) months" : "Regular / Permanent");
  const jobLocation = candidate.jobLocation || candidate.location || "Office Headquarters";
  const compensation = candidate.compensation || candidate.stipend || candidate.salary || "As per policy";
  const isStipend = employmentType.toLowerCase().includes("intern");
  const issueDate = candidate.issueDate || new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  const companyName = company.name || "HrBook.in";
  const companyAddress = company.address || "";
  const companyPhone = company.phone || "";
  const companyWebsite = company.website || "";
  const companyLogo = resolveImageSrc(company.logo);

  const signatoryName = company.signatoryName || company.representative || "Authorized Signatory";
  const signatoryDesignation = company.signatoryDesignation || company.designation || "Director";
  const signatoryCompany = company.signatoryCompany || companyName;
  const signatureImage = resolveImageSrc(company.signatureImage);
  const stampImage = resolveImageSrc(company.stampImage || company.companyStamp);

  const responsibilitiesIntro = content.responsibilitiesIntro || `In this position, your primary duties and responsibilities will include:`;
  const responsibilities = Array.isArray(content.responsibilities) && content.responsibilities.length > 0
    ? content.responsibilities
    : [
        `Executing core ${position} deliverables and operational workflows`,
        "Collaborating across teams to ensure high-quality standards and timely project delivery",
        "Participating in strategic planning, reviews, documentation, and continuous optimisation",
      ];

  const ppoTitle = content.ppoTitle || (employmentType.toLowerCase().includes("intern") ? "Performance & PPO" : "Performance & Appraisal");
  const ppoTerms = content.ppoTerms || (employmentType.toLowerCase().includes("intern")
    ? `Based on your performance, dedication, and contribution during the internship period, you will be eligible for a Pre-Placement Offer (PPO) for a full-time role at ${companyName}. The decision will be made after evaluating technical output, consistency, teamwork, and learning ability.`
    : `Based on your performance, consistency, and contributions at ${companyName}, you will be eligible for periodic reviews and performance appraisal per company policies.`);

  const otherTerms = Array.isArray(content.otherTerms) && content.otherTerms.length > 0
    ? content.otherTerms
    : [
        `This ${employmentType.toLowerCase().includes("intern") ? "internship" : "role"} is full-time and you are expected to follow the assigned working hours.`,
        `All code, documents, or assets you create during your tenure will remain the intellectual property of ${companyName}.`,
        "You must maintain confidentiality regarding all internal information, data, and systems.",
      ];

  const closingNote = content.closingNote || "Please let us know if you accept this offer. We are excited about the opportunity to work together.";

  return (
    <Document title={`Offer_Letter_${candidateName.replace(/\s+/g, "_")}`} author={companyName} creator="HrBook.in HRMS">
      <Page size="A4" style={styles.page}>
        {/* Top Vibrant Blue Strip */}
        <View style={styles.stripTop} />

        <View style={styles.container}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            {/* Left: Logo & Company Name */}
            <View style={styles.headerLeft}>
              {companyLogo ? (
                <Image src={companyLogo} style={styles.logo} alt="Company Logo" />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Text style={styles.logoPlaceholderText}>{companyName.charAt(0) || "T"}</Text>
                </View>
              )}
              <View style={styles.companyNameBlock}>
                <Text style={styles.companyName}>{companyName}</Text>
              </View>
            </View>

            {/* Middle Slanted Line */}
            <View style={styles.headerDivider}>
              <Text style={styles.headerDividerText}>/</Text>
            </View>

            {/* Right: Contact Details */}
            <View style={styles.headerRight}>
              {companyAddress ? <Text style={styles.headerContactText}>{companyAddress}</Text> : null}
              {companyPhone ? <Text style={styles.headerContactText}>{companyPhone}</Text> : null}
              {companyWebsite ? <Text style={styles.headerWebsite}>{companyWebsite}</Text> : null}
            </View>
          </View>

          {/* Recipient & Date */}
          <View style={styles.recipientRow}>
            <Text style={styles.toCandidate}>To {candidateName.toUpperCase()}</Text>
            <Text style={styles.issueDate}>{issueDate}</Text>
          </View>

          {/* Opening Paragraph */}
          <Text style={styles.openingParagraph}>
            We are pleased to offer you the position of <Text style={styles.boldBlue}>{position}</Text> at <Text style={styles.boldBlue}>{companyName}</Text>, effective from <Text style={styles.boldBlue}>{joiningDate}</Text>. {employmentType.toLowerCase().includes("intern") ? "This internship will be for a duration of " : "This employment will be for a duration of "}<Text style={styles.boldBlue}>{duration}</Text>.
          </Text>

          {/* Position Key-Value Details */}
          <View style={styles.detailsCard}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Position:</Text>
              <Text style={styles.detailValue}>{position}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Employment Type:</Text>
              <Text style={styles.detailValue}>{employmentType} Start</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Date:</Text>
              <Text style={styles.detailValue}>{joiningDate}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Job Location:</Text>
              <Text style={styles.detailValue}>{jobLocation}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>{isStipend ? "Stipend:" : "Compensation:"}</Text>
              <Text style={styles.detailValue}>{compensation}</Text>
            </View>
          </View>

          {/* Job Responsibilities */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Responsibilities</Text>
            {responsibilitiesIntro && <Text style={styles.sectionIntro}>{responsibilitiesIntro}</Text>}
            <View style={styles.bulletList}>
              {responsibilities.map((resp, idx) => (
                <View key={idx} style={styles.bulletItem}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Text style={styles.bulletText}>{resp}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Performance & PPO */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{ppoTitle}</Text>
            <Text style={styles.bodyParagraph}>{ppoTerms}</Text>
          </View>

          {/* Other Terms */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Other Terms</Text>
            {otherTerms.map((term, idx) => (
              <Text key={idx} style={styles.bodyParagraph}>{term}</Text>
            ))}
          </View>

          {/* Closing text */}
          <Text style={styles.closingText}>{closingNote}</Text>

          {/* Signatory & Signature Block */}
          <View style={styles.signRow}>
            <View style={styles.signLeft}>
              <Text style={styles.sincerely}>Sincerely,</Text>
              <Text style={styles.signatoryName}>{signatoryName}</Text>
              <Text style={styles.signatoryRole}>{signatoryDesignation}</Text>
              <Text style={styles.signatoryCompany}>{signatoryCompany}</Text>
            </View>

            <View style={[styles.signRight, { flexDirection: "row", alignItems: "flex-end", gap: 10 }]}>
              {stampImage ? (
                // eslint-disable-next-line jsx-a11y/alt-text
                <Image src={stampImage} style={{ width: 44, height: 44, objectFit: "contain" }} />
              ) : null}
              {signatureImage ? (
                <Image src={signatureImage} style={styles.signatureImage} alt="Signature" />
              ) : (
                <Text style={styles.signatureHandwrittenText}>{signatoryName}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Bottom Vibrant Blue Strip */}
        <View style={styles.stripBottom} />
      </Page>
    </Document>
  );
}
