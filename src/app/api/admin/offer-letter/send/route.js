import React from "react";
import { pdf } from "@react-pdf/renderer";
import OfferLetterPDF from "@/components/common/offer-letter/offer-letter-pdf";
import { emailService } from "@/services/backend/email";
import { getAuthContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, BadRequestError } from "@/lib/api/response-handler";

/**
 * POST /api/admin/offer-letter/send
 * Dispatches an official offer letter PDF via email to a candidate/employee
 *
 * Payload:
 * {
 *   to: "candidate@example.com",
 *   candidate: { name, designation, employmentType, joiningDate, duration, jobLocation, compensation, issueDate },
 *   company: { name, address, phone, website, logo, signatoryName, signatoryDesignation, signatoryCompany, signatureImage },
 *   content: { responsibilitiesIntro, responsibilities, ppoTitle, ppoTerms, otherTerms, closingNote },
 *   pdfBase64: "data:application/pdf;base64,...", // Optional pre-rendered client PDF
 *   message: "Custom message included in email",
 *   cc: []
 * }
 */
export const POST = withErrorHandler(async (req) => {
  await getAuthContext();

  const body = await req.json();
  const {
    to,
    candidate = {},
    company = {},
    content = {},
    pdfBase64,
    message,
    cc,
  } = body || {};

  const recipientEmail = to || candidate.email;
  if (!recipientEmail) {
    throw new BadRequestError("Recipient email address is required");
  }

  const candidateName = candidate.name || "Candidate";
  const position = candidate.designation || candidate.position || "Full Stack Developer Intern";
  const companyName = company.name || "KRAVY & CO";

  let pdfBuffer;
  if (pdfBase64 && typeof pdfBase64 === "string") {
    const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
    pdfBuffer = Buffer.from(cleanBase64, "base64");
  } else {
    // Generate PDF on server with resilient fallback
    try {
      const element = React.createElement(OfferLetterPDF, {
        candidate,
        company,
        content,
      });
      const blob = await pdf(element).toBlob();
      const arrayBuffer = await blob.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    } catch (renderErr) {
      console.warn("Primary Offer Letter render failed, trying safe fallback:", renderErr);
      const safeCompany = {
        ...company,
        logo: null,
        signatureImage: null,
        stampImage: null,
      };
      const fallbackElement = React.createElement(OfferLetterPDF, {
        candidate,
        company: safeCompany,
        content,
      });
      const blob = await pdf(fallbackElement).toBlob();
      const arrayBuffer = await blob.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    }
  }

  const sanitizedName = candidateName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const attachmentFilename = `${sanitizedName}_Offer_Letter.pdf`;

  const emailResult = await emailService.sendTemplateEmail({
    to: recipientEmail,
    template: "offer-letter",
    data: {
      name: candidateName,
      position,
      companyName,
      employmentType: candidate.employmentType || "Internship",
      joiningDate: candidate.joiningDate || candidate.startDate || "Immediate",
      jobLocation: candidate.jobLocation || "In-Office",
      compensation: candidate.compensation || candidate.stipend || "15000/month",
      signatoryName: company.signatoryName || company.representative || "Akash Verma",
      signatoryDesignation: company.signatoryDesignation || company.designation || "Founder",
      message: message || "We are pleased to extend this formal offer of employment to you. Please find your official signed Offer Letter attached to this email.",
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
    `Offer letter PDF successfully emailed to ${recipientEmail}`
  );
});

