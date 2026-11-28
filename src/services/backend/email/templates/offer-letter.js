import { baseEmailLayout, escapeHtml } from "./base-layout.js";

/**
 * Offer Letter Email Template for extending job/internship offers with PDF attachment
 */
export const offerLetterTemplate = {
  name: "offer-letter",
  description: "Official job or internship offer letter sent to selected candidates with PDF attachment",

  subject: (data) =>
    `Official Offer Letter - ${data.position || "Position"} | ${data.companyName || "HrBook.in"}`,

  html: (data) => {
    const {
      name = "Candidate",
      position = "Full Stack Developer Intern",
      companyName = "KRAVY & CO",
      employmentType = "Internship",
      joiningDate = "25 Nov 2025",
      jobLocation = "Delhi (In-Office)",
      compensation = "15000/month",
      signatoryName = "Akash Verma",
      signatoryDesignation = "Founder",
      message = "We are pleased to extend this formal offer of employment to you. Please find your official signed Offer Letter attached to this email.",
    } = data;

    const contentHtml = `
      <p style="margin: 0 0 16px 0; font-size: 16px; color: #1e293b;">
        Dear <strong>${escapeHtml(name)}</strong>,
      </p>
      <p style="margin: 0 0 20px 0; color: #475569; line-height: 1.6;">
        We are thrilled to extend an official offer for the position of <strong>${escapeHtml(position)}</strong> at <strong>${escapeHtml(companyName)}</strong>.
      </p>

      <!-- Key Offer Highlights Box -->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 24px;">
        <tr>
          <td style="padding: 20px 24px;">
            <h3 style="margin: 0 0 14px 0; font-size: 14px; font-weight: 700; color: #1b1cfe; text-transform: uppercase; letter-spacing: 0.5px;">
              Offer Summary
            </h3>
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; width: 140px;">Position:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${escapeHtml(position)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Employment Type:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${escapeHtml(employmentType)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Start Date:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${escapeHtml(joiningDate)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Job Location:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${escapeHtml(jobLocation)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b;">Compensation:</td>
                <td style="padding: 6px 0; font-weight: 700; color: #1b1cfe;">${escapeHtml(compensation)}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- Attachment Notification -->
      <div style="background-color: #eff6ff; border-left: 4px solid #1b1cfe; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px;">
        <p style="margin: 0; font-size: 13.5px; color: #1e40af; line-height: 1.5;">
          📎 <strong>Official Document Attached:</strong> Your formal Offer Letter (PDF) containing detailed job responsibilities, terms, and conditions has been attached to this email. Please download, review, and retain a copy for your records.
        </p>
      </div>

      <p style="margin: 0 0 16px 0; color: #475569; line-height: 1.6;">
        ${escapeHtml(message)}
      </p>

      <p style="margin: 0 0 24px 0; color: #475569; line-height: 1.6;">
        Please reply to this email with your written acceptance to confirm your start date. We look forward to having you on board!
      </p>

      <div style="margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 13.5px; color: #334155;">
        <p style="margin: 0 0 4px 0;">Warm regards,</p>
        <p style="margin: 0 0 2px 0; font-weight: 700; color: #0f172a;">${escapeHtml(signatoryName)}</p>
        <p style="margin: 0; color: #64748b;">${escapeHtml(signatoryDesignation)} • ${escapeHtml(companyName)}</p>
      </div>
    `;

    return baseEmailLayout({
      title: `Offer Letter - ${escapeHtml(position)}`,
      preheader: `Official offer of employment for ${escapeHtml(position)} at ${escapeHtml(companyName)}`,
      contentHtml,
    });
  },

  text: (data) => {
    const {
      name = "Candidate",
      position = "Full Stack Developer Intern",
      companyName = "KRAVY & CO",
      employmentType = "Internship",
      joiningDate = "25 Nov 2025",
      jobLocation = "Delhi (In-Office)",
      compensation = "15000/month",
      signatoryName = "Akash Verma",
      signatoryDesignation = "Founder",
    } = data;

    return `
Dear ${name},

We are thrilled to extend an official offer for the position of ${position} at ${companyName}.

OFFER SUMMARY:
- Position: ${position}
- Employment Type: ${employmentType}
- Start Date: ${joiningDate}
- Job Location: ${jobLocation}
- Compensation: ${compensation}

Your official signed Offer Letter (PDF) containing comprehensive terms and responsibilities is attached to this email.

Please reply to this email to confirm your acceptance.

Warm regards,
${signatoryName}
${signatoryDesignation} • ${companyName}
    `.trim();
  },
};

