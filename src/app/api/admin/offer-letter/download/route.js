import React from "react";
import { pdf } from "@react-pdf/renderer";
import OfferLetterPDF from "@/components/common/offer-letter/offer-letter-pdf";
import { getAuthContext } from "@/lib/api/helpers/auth";
import { withErrorHandler } from "@/lib/api/response-handler";

/**
 * POST /api/admin/offer-letter/download
 * Generates and streams the Offer Letter PDF binary directly for download
 */
export const POST = withErrorHandler(async (req) => {
  await getAuthContext();

  const body = await req.json();
  const { candidate = {}, company = {}, content = {} } = body || {};

  const candidateName = candidate.name || "Candidate";
  const cleanName = candidateName.replace(/[^a-zA-Z0-9_-]/g, "_");

  let arrayBuffer;
  try {
    const element = React.createElement(OfferLetterPDF, {
      candidate,
      company,
      content,
    });
    const blob = await pdf(element).toBlob();
    arrayBuffer = await blob.arrayBuffer();
  } catch (renderErr) {
    console.warn("Primary Offer Letter PDF render failed, retrying with safe fallback:", renderErr);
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
    arrayBuffer = await blob.arrayBuffer();
  }

  return new Response(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cleanName}_Offer_Letter.pdf"`,
      "Content-Length": String(arrayBuffer.byteLength),
    },
  });
});
