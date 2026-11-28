"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import {
  FileText,
  X,
  Download,
  Mail,
  Loader2,
  Plus,
  Trash2,
  Sparkles,
  Building2,
  UserCheck,
  Briefcase,
  Eye,
  Edit3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import useNotification from "@/store/hooks/useNotification";
import { AttendanceService } from "@/services/frontend/attendance";

function getDynamicRoleResponsibilities(roleName, companyName = "the company") {
  const normRole = (roleName || "").toLowerCase();

  if (normRole.includes("intern")) {
    return [
      `Contributing to the development and enhancement of ${companyName} software platforms`,
      "Building and improving modules related to core business workflows, user flows, and internal dashboards",
      "Collaborating actively with technical leads and senior engineers on assigned feature tasks",
      "Writing clean, documented, and maintainable code per team standards",
      "Participating in agile sprints, technical discussions, code reviews, and quality assurance activities",
    ];
  }
  if (normRole.includes("qa") || normRole.includes("test") || normRole.includes("quality")) {
    return [
      `Leading and executing end-to-end quality assurance and testing strategies across ${companyName} platforms`,
      "Designing, writing, and executing comprehensive automated and manual test suites",
      "Identifying, isolating, reporting, and tracking defects, regressions, and performance bottlenecks",
      "Collaborating closely with software engineering and product teams to uphold high release standards",
      "Verifying sprint releases, cross-platform compatibility, and user acceptance criteria",
    ];
  }
  if (normRole.includes("frontend") || normRole.includes("ui") || normRole.includes("web")) {
    return [
      `Architecting and developing responsive, high-performance web applications for ${companyName}`,
      "Translating wireframes and UI designs into responsive, accessible, pixel-perfect interfaces",
      "Optimizing client-side rendering, bundle size, and cross-browser performance",
      "Collaborating with backend engineers to integrate RESTful APIs and real-time state management",
      "Participating in active code reviews, system design discussions, and technical documentation",
    ];
  }
  if (normRole.includes("backend") || normRole.includes("api") || normRole.includes("database")) {
    return [
      `Architecting, designing, and maintaining robust, scalable backend services and APIs for ${companyName}`,
      "Developing efficient database schemas, query optimizations, and caching architectures",
      "Integrating third-party APIs, authentication protocols, and payment processing services",
      "Ensuring high availability, system security, compliance, and automated testing",
      "Monitoring production logs, system health, and resolving performance bottlenecks",
    ];
  }
  if (normRole.includes("design") || normRole.includes("product")) {
    return [
      `Creating intuitive wireframes, mockups, and high-fidelity interactive prototypes in Figma for ${companyName}`,
      "Conducting user research, usability testing, and gathering actionable user feedback",
      "Building and maintaining consistent design systems, color tokens, and UI components",
      "Collaborating closely with product and engineering teams during implementation handoff",
    ];
  }
  if (normRole.includes("hr") || normRole.includes("people") || normRole.includes("talent")) {
    return [
      `Managing end-to-end employee onboarding, lifecycle records, and documentation for ${companyName}`,
      "Overseeing daily attendance operations, leave regularisation, and workplace compliance",
      "Coordinating talent acquisition, interview scheduling, and candidate evaluations",
      "Driving employee engagement, cultural initiatives, and periodic performance appraisal cycles",
      "Maintaining HRMS policies, statutory compliance, and organizational communication",
    ];
  }
  if (normRole.includes("lead") || normRole.includes("manager") || normRole.includes("director")) {
    return [
      `Leading technical architecture, delivery, and roadmap execution across ${companyName} initiatives`,
      "Mentoring engineers, driving best architectural practices, and reviewing core code deliverables",
      "Collaborating with cross-functional leadership to define technical goals and delivery timelines",
      "Ensuring system scalability, code maintainability, and operational excellence",
      "Championing agile processes, sprint planning, and engineering continuous improvement",
    ];
  }

  return [
    `Executing core ${roleName} responsibilities and operational workflows for ${companyName}`,
    "Collaborating with cross-functional teams to ensure high-quality standards and timely deliverables",
    "Participating in team reviews, sprint planning, and continuous process improvements",
    "Upholding company policies, confidentiality, and professional workplace standards",
  ];
}

function getInitialCandidate(employee, companySettings) {
  const fullName = `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() || employee?.name || "Candidate";
  const designation = employee?.designation || employee?.role || "Employee";
  const isIntern = employee?.employmentType?.toLowerCase().includes("intern") || designation.toLowerCase().includes("intern");

  const today = new Date();
  const formattedIssueDate = today.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  let formattedJoining = "Immediate";
  const rawDate = employee?.dateOfJoining || employee?.joiningDate;
  if (rawDate) {
    try {
      formattedJoining = new Date(rawDate).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      formattedJoining = String(rawDate);
    }
  } else {
    formattedJoining = today.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  let formattedComp = "As per policy";
  if (employee?.salary) {
    const num = Number(employee.salary);
    if (!isNaN(num) && num > 0) {
      if (num >= 500000) {
        formattedComp = `₹${num.toLocaleString("en-IN")}/year`;
      } else {
        formattedComp = `₹${num.toLocaleString("en-IN")}/month`;
      }
    }
  } else if (isIntern) {
    formattedComp = "₹15,000/month";
  }

  const officeLoc = employee?.workLocation || companySettings?.companyAddress || companySettings?.address || companySettings?.officeName || "Headquarters";

  return {
    name: fullName,
    email: employee?.email || "",
    phone: employee?.phone || "",
    designation,
    employmentType: isIntern ? "Internship" : employee?.employmentType || "Full-Time",
    joiningDate: formattedJoining,
    duration: isIntern ? "six (6) months" : "Regular / Permanent",
    jobLocation: officeLoc,
    compensation: formattedComp,
    issueDate: formattedIssueDate,
  };
}

function OfferLetterModalInner({ onClose, employee, initialCompany }) {
  const notification = useNotification();

  const [activeTab, setActiveTab] = useState("editor"); // 'editor' | 'preview'
  const [editorSection, setEditorSection] = useState("candidate"); // 'candidate' | 'responsibilities' | 'terms' | 'company'
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Form State initialized directly from real employee & company data
  const [candidateForm, setCandidateForm] = useState(() => getInitialCandidate(employee, initialCompany));

  const [companyForm, setCompanyForm] = useState(() => ({
    name: initialCompany?.companyName || initialCompany?.name || "HrBook.in",
    address: initialCompany?.companyAddress || initialCompany?.address || "",
    phone: initialCompany?.companyPhone || initialCompany?.phone || "",
    website: initialCompany?.companyWebsite || initialCompany?.website || "",
    logo: initialCompany?.companyLogo || initialCompany?.logo || "/assets/icons/hrbook-logo.png",
    signatoryName: initialCompany?.companyRepresentative || initialCompany?.representative || "Authorized Signatory",
    signatoryDesignation: initialCompany?.companyDesignation || initialCompany?.designation || "Director",
    signatoryCompany: initialCompany?.companyName || initialCompany?.name || "HrBook.in",
    signatureImage: initialCompany?.signatureImage || "",
    stampImage: initialCompany?.companyStamp || "",
  }));

  const compName = companyForm.name || "the company";

  const [responsibilitiesIntro, setResponsibilitiesIntro] = useState(
    () => (candidateForm.employmentType?.toLowerCase().includes("intern")
      ? "During your internship, your key role will include:"
      : "In this position, your primary duties and responsibilities will include:")
  );

  const [responsibilities, setResponsibilities] = useState(() =>
    getDynamicRoleResponsibilities(candidateForm.designation, compName)
  );

  const [newResponsibility, setNewResponsibility] = useState("");

  const [ppoTitle, setPpoTitle] = useState(
    () => (candidateForm.employmentType?.toLowerCase().includes("intern") ? "Performance & PPO" : "Performance & Appraisal")
  );

  const [ppoTerms, setPpoTerms] = useState(
    () => (candidateForm.employmentType?.toLowerCase().includes("intern")
      ? `Based on your performance, dedication, and contribution during the internship period, you will be eligible for a Pre-Placement Offer (PPO) for a full-time role at ${compName}. The decision will be made after evaluating technical output, consistency, teamwork, and learning ability.`
      : `Based on your performance, consistency, and contributions at ${compName}, you will be eligible for periodic reviews and performance appraisal per company policies.`)
  );

  const [otherTerms, setOtherTerms] = useState([
    `This ${candidateForm.employmentType?.toLowerCase().includes("intern") ? "internship" : "role"} is full-time and you are expected to follow the assigned working hours.`,
    `All code, documents, or assets you create during your tenure will remain the intellectual property of ${compName}.`,
    "You must maintain confidentiality regarding all internal information, data, and systems.",
  ]);

  // Handle preset selection
  const handleApplyPreset = (role) => {
    const isIntern = role.toLowerCase().includes("intern");
    const dynamicResp = getDynamicRoleResponsibilities(role, companyForm.name || "the company");
    setResponsibilities(dynamicResp);
    setCandidateForm((prev) => ({
      ...prev,
      designation: role,
      employmentType: isIntern ? "Internship" : "Full-Time",
      duration: isIntern ? "six (6) months" : "Regular / Permanent",
    }));
    setResponsibilitiesIntro(
      isIntern
        ? "During your internship, your key role will include:"
        : "In this position, your primary duties and responsibilities will include:"
    );
    setPpoTitle(isIntern ? "Performance & PPO" : "Performance & Appraisal");
    notification?.success?.(`Applied responsibilities for ${role}`);
  };

  const handleAddResponsibility = () => {
    if (!newResponsibility.trim()) return;
    setResponsibilities((prev) => [...prev, newResponsibility.trim()]);
    setNewResponsibility("");
  };

  const handleRemoveResponsibility = (idx) => {
    setResponsibilities((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateResponsibility = (idx, text) => {
    setResponsibilities((prev) => {
      const copy = [...prev];
      copy[idx] = text;
      return copy;
    });
  };

  const handleAddOtherTerm = () => {
    setOtherTerms((prev) => [...prev, "New contractual term or policy obligation."]);
  };

  const handleRemoveOtherTerm = (idx) => {
    setOtherTerms((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateOtherTerm = (idx, text) => {
    setOtherTerms((prev) => {
      const copy = [...prev];
      copy[idx] = text;
      return copy;
    });
  };

  // Build props payload for PDF
  const pdfProps = useMemo(
    () => ({
      candidate: candidateForm,
      company: companyForm,
      content: {
        responsibilitiesIntro,
        responsibilities,
        ppoTitle,
        ppoTerms,
        otherTerms,
        closingNote: "Please let us know if you accept this offer. We are excited about the opportunity to work together.",
      },
    }),
    [candidateForm, companyForm, responsibilitiesIntro, responsibilities, ppoTitle, ppoTerms, otherTerms]
  );

  // Generate PDF Blob with dual-pipeline resilience (server-first, client fallback)
  const generatePdfBlob = useCallback(async () => {
    // 1. Try server-side generation first (cleaner, faster, direct font file access)
    try {
      const res = await axios.post("/api/admin/offer-letter/download", pdfProps, {
        responseType: "blob",
      });
      if (res.data && res.data.size > 0) {
        if (res.data.type === "application/json") {
          const text = await res.data.text();
          const json = JSON.parse(text);
          throw new Error(json.message || "Failed to generate PDF on server");
        }
        return res.data;
      }
    } catch (serverErr) {
      console.warn("Server-side PDF render failed, trying client-side render:", serverErr);
    }

    // 2. Client-side render fallback
    const { pdf } = await import("@react-pdf/renderer");
    const { default: OfferLetterPDF } = await import(
      "@/components/common/offer-letter/offer-letter-pdf"
    );
    const doc = React.createElement(OfferLetterPDF, pdfProps);
    return await pdf(doc).toBlob();
  }, [pdfProps]);

  // Download PDF Handler
  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const cleanName = (candidateForm.name || "Candidate").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.download = `${cleanName}_Offer_Letter.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      notification?.success?.("Offer Letter PDF downloaded successfully!");
    } catch (err) {
      console.error("PDF download error:", err);
      notification?.error?.("Failed to generate PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  // Send via Email Handler
  const handleSendEmail = async () => {
    if (!candidateForm.email) {
      notification?.error?.("Candidate email address is required to dispatch the offer letter.");
      return;
    }

    try {
      setIsSendingEmail(true);

      // Convert blob to base64 if available
      let base64Data = null;
      try {
        const blob = await generatePdfBlob();
        const reader = new FileReader();
        base64Data = await new Promise((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (blobErr) {
        console.warn("Pre-render base64 failed, server will generate PDF:", blobErr);
      }

      await axios.post("/api/admin/offer-letter/send", {
        to: candidateForm.email,
        candidate: candidateForm,
        company: companyForm,
        content: pdfProps.content,
        pdfBase64: base64Data,
        message: `We are pleased to extend this formal offer of employment to you. Please find your official signed Offer Letter attached to this email.`,
      });

      notification?.success?.(`Offer Letter sent to ${candidateForm.email} with PDF attached!`);
      onClose();
    } catch (err) {
      console.error("Offer letter email dispatch error:", err);
      notification?.error?.(
        err.response?.data?.message || "Failed to dispatch offer letter email. Please verify SMTP settings."
      );
    } finally {
      setIsSendingEmail(false);
    }
  };

  const rolePresets = [
    candidateForm.designation,
    "Lead Full Stack Developer",
    "Senior Frontend Engineer",
    "Backend Developer",
    "UI/UX Product Designer",
    "HR Operations Executive",
    "Full Stack Developer Intern",
    "QA Specialist",
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0 duration-200">
      <div className="bg-background border-0 sm:border sm:border-border rounded-none sm:rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col h-[100dvh] sm:h-auto sm:max-h-[90vh] pt-safe pb-safe sm:pt-0 sm:pb-0">
        {/* Header Bar */}
        <div className="px-3.5 sm:px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2 bg-muted/20 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                  Offer Letter Generator
                </h2>
                <span className="text-[10px] font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 hidden sm:inline-block">
                  Dynamic PDF & Email
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                Candidate: <span className="font-medium text-foreground">{candidateForm.name}</span> • {candidateForm.designation}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Tab Toggle */}
            <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border/50 lg:hidden">
              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                  activeTab === "editor" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Edit3 className="size-3 inline mr-1" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                  activeTab === "preview" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Eye className="size-3 inline mr-1" />
                Preview
              </button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="size-7 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Modal Main Body */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* Left Column: Form Editor */}
          <div
            className={`lg:col-span-6 flex flex-col border-r border-border/50 overflow-hidden ${
              activeTab === "preview" ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Sub-tabs for Form Sections */}
            <div className="flex items-center gap-1 px-3 py-2 border-b border-border/40 bg-muted/10 overflow-x-auto">
              {[
                { id: "candidate", label: "Candidate & Role", icon: UserCheck },
                { id: "responsibilities", label: "Responsibilities", icon: Briefcase },
                { id: "terms", label: "Terms & PPO", icon: FileText },
                { id: "company", label: "Company & Signatory", icon: Building2 },
              ].map((sec) => {
                const Icon = sec.icon;
                const isActive = editorSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setEditorSection(sec.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Form Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* SECTION 1: CANDIDATE & ROLE */}
              {editorSection === "candidate" && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-foreground">Role Presets</Label>
                    <span className="text-[10px] text-muted-foreground">Auto-fill role duties</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rolePresets.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleApplyPreset(role)}
                        className={`text-[11px] px-2.5 py-1 rounded-md border transition-all cursor-pointer ${
                          candidateForm.designation === role
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-muted/40 hover:bg-muted text-foreground border-border/60"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Candidate Full Name *</Label>
                      <Input
                        value={candidateForm.name}
                        onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                        placeholder="e.g. Candidate Name"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Candidate Email *</Label>
                      <Input
                        type="email"
                        value={candidateForm.email}
                        onChange={(e) => setCandidateForm({ ...candidateForm, email: e.target.value })}
                        placeholder="candidate@company.com"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Position / Designation *</Label>
                      <Input
                        value={candidateForm.designation}
                        onChange={(e) => setCandidateForm({ ...candidateForm, designation: e.target.value })}
                        placeholder="Designation"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Employment Type</Label>
                      <Select
                        value={candidateForm.employmentType}
                        onValueChange={(val) => setCandidateForm({ ...candidateForm, employmentType: val })}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Internship">Internship</SelectItem>
                          <SelectItem value="Full-Time">Full-Time</SelectItem>
                          <SelectItem value="Part-Time">Part-Time</SelectItem>
                          <SelectItem value="Contract">Contract</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Joining Date *</Label>
                      <Input
                        value={candidateForm.joiningDate}
                        onChange={(e) => setCandidateForm({ ...candidateForm, joiningDate: e.target.value })}
                        placeholder="e.g. 25 Nov 2026"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Duration / Tenure</Label>
                      <Input
                        value={candidateForm.duration}
                        onChange={(e) => setCandidateForm({ ...candidateForm, duration: e.target.value })}
                        placeholder="six (6) months or Regular / Permanent"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Job Location</Label>
                      <Input
                        value={candidateForm.jobLocation}
                        onChange={(e) => setCandidateForm({ ...candidateForm, jobLocation: e.target.value })}
                        placeholder="Office Location"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Compensation / Stipend *</Label>
                      <Input
                        value={candidateForm.compensation}
                        onChange={(e) => setCandidateForm({ ...candidateForm, compensation: e.target.value })}
                        placeholder="e.g. ₹65,000/month"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Letter Issue Date</Label>
                    <Input
                      value={candidateForm.issueDate}
                      onChange={(e) => setCandidateForm({ ...candidateForm, issueDate: e.target.value })}
                      placeholder="e.g. November 24, 2026"
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* SECTION 2: RESPONSIBILITIES */}
              {editorSection === "responsibilities" && (
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <Label className="text-xs">Responsibilities Intro Text</Label>
                    <Input
                      value={responsibilitiesIntro}
                      onChange={(e) => setResponsibilitiesIntro(e.target.value)}
                      placeholder="During your tenure, your key role will include:"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Key Responsibilities (Bullets)</Label>
                      <span className="text-[10px] text-muted-foreground">{responsibilities.length} items</span>
                    </div>

                    <div className="space-y-2">
                      {responsibilities.map((resp, idx) => (
                        <div key={idx} className="flex items-start gap-2 group">
                          <span className="text-primary font-bold text-xs mt-1.5 shrink-0">•</span>
                          <Textarea
                            value={resp}
                            onChange={(e) => handleUpdateResponsibility(idx, e.target.value)}
                            rows={2}
                            className="text-xs min-h-[50px] flex-1 resize-y"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveResponsibility(idx)}
                            className="size-7 p-0 text-muted-foreground hover:text-destructive shrink-0 mt-1 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Input
                        value={newResponsibility}
                        onChange={(e) => setNewResponsibility(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddResponsibility();
                          }
                        }}
                        placeholder="Type a new responsibility and press Enter..."
                        className="h-8 text-xs flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddResponsibility}
                        disabled={!newResponsibility.trim()}
                        className="h-8 text-xs gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                        Add
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: TERMS & PPO */}
              {editorSection === "terms" && (
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <Label className="text-xs">Performance Clause Heading</Label>
                    <Input
                      value={ppoTitle}
                      onChange={(e) => setPpoTitle(e.target.value)}
                      placeholder="Performance & PPO / Appraisal"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Performance & PPO / Appraisal Terms</Label>
                    <Textarea
                      value={ppoTerms}
                      onChange={(e) => setPpoTerms(e.target.value)}
                      rows={4}
                      className="text-xs resize-y"
                    />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Other Terms & Policies</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddOtherTerm}
                        className="h-6 text-[10px] gap-1 px-2"
                      >
                        <Plus className="size-3" />
                        Add Clause
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {otherTerms.map((term, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <Textarea
                            value={term}
                            onChange={(e) => handleUpdateOtherTerm(idx, e.target.value)}
                            rows={2}
                            className="text-xs min-h-[46px] flex-1 resize-y"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveOtherTerm(idx)}
                            className="size-7 p-0 text-muted-foreground hover:text-destructive shrink-0 mt-1 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 4: COMPANY & SIGNATORY */}
              {editorSection === "company" && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Company Name *</Label>
                      <Input
                        value={companyForm.name}
                        onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                        placeholder="Company Name"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Company Website</Label>
                      <Input
                        value={companyForm.website}
                        onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                        placeholder="https://..."
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Office Address</Label>
                      <Input
                        value={companyForm.address}
                        onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                        placeholder="Registered Address"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Contact Phone</Label>
                      <Input
                        value={companyForm.phone}
                        onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                        placeholder="+91 ..."
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Logo Image URL</Label>
                    <Input
                      value={companyForm.logo}
                      onChange={(e) => setCompanyForm({ ...companyForm, logo: e.target.value })}
                      placeholder="https://... or /assets/icons/logo.png"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/40">
                    <div className="space-y-1">
                      <Label className="text-xs">Authorized Signatory Name *</Label>
                      <Input
                        value={companyForm.signatoryName}
                        onChange={(e) => setCompanyForm({ ...companyForm, signatoryName: e.target.value })}
                        placeholder="Signatory Name"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Signatory Designation</Label>
                      <Input
                        value={companyForm.signatoryDesignation}
                        onChange={(e) => setCompanyForm({ ...companyForm, signatoryDesignation: e.target.value })}
                        placeholder="Director / Founder"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Digital Signature Image URL (Optional)</Label>
                    <Input
                      value={companyForm.signatureImage}
                      onChange={(e) => setCompanyForm({ ...companyForm, signatureImage: e.target.value })}
                      placeholder="Leave blank for stylized handwritten font signature"
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Document Preview (Matches media_1795509168881_9c7f6e40.jpg 1-to-1) */}
          <div
            className={`lg:col-span-6 bg-zinc-100 dark:bg-zinc-950/80 p-3 sm:p-5 overflow-y-auto flex flex-col items-center justify-start ${
              activeTab === "editor" ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* White Paper Document Card */}
            <div className="w-full max-w-[550px] bg-white text-zinc-900 rounded-sm shadow-xl border border-zinc-200 relative overflow-hidden flex flex-col text-[12px] leading-relaxed transition-all font-sans">
              {/* Top Accent Strip */}
              <div className="w-full h-2 bg-[#ec694b]" />

              <div className="p-6 sm:p-8 space-y-4">
                {/* Header Row: Logo & Brand | Slanted Line | Address & Phone */}
                <div className="flex items-center justify-between pb-2">
                  {/* Left Logo & Name */}
                  <div className="flex items-center gap-3">
                    {companyForm.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={companyForm.logo}
                        alt="Logo"
                        className="size-11 rounded-lg object-contain border border-zinc-200"
                      />
                    ) : (
                      <div className="size-11 rounded-lg bg-[#ec694b] text-white flex items-center justify-center font-bold text-base shadow-xs">
                        {companyForm.name.charAt(0) || "T"}
                      </div>
                    )}
                    <div>
                      <h1 className="font-extrabold text-sm sm:text-base tracking-wider text-zinc-900 uppercase leading-tight">
                        {companyForm.name}
                      </h1>
                    </div>
                  </div>

                  {/* Slanted Divider Line */}
                  <div className="hidden sm:flex items-center justify-center px-2">
                    <span className="text-xl text-zinc-300 font-light select-none">/</span>
                  </div>

                  {/* Right Contact Info */}
                  <div className="text-right text-[11px] sm:text-[11.5px] text-zinc-600 leading-snug">
                    {companyForm.address && <p className="max-w-[200px]">{companyForm.address}</p>}
                    {companyForm.phone && <p className="font-medium text-zinc-700">{companyForm.phone}</p>}
                    {companyForm.website && (
                      <p className="text-[#ec694b] font-semibold">{companyForm.website}</p>
                    )}
                  </div>
                </div>

                {/* Recipient & Date */}
                <div className="flex items-center justify-between pt-3 font-bold text-zinc-900 text-xs sm:text-[13px]">
                  <span>To {candidateForm.name?.toUpperCase() || "CANDIDATE"}</span>
                  <span>{candidateForm.issueDate || "Today"}</span>
                </div>

                {/* Opening Paragraph */}
                <p className="text-zinc-700 leading-normal text-[11.5px] text-justify">
                  We are pleased to offer you the position of{" "}
                  <strong className="text-[#ec694b]">{candidateForm.designation}</strong> at{" "}
                  <strong className="text-[#ec694b]">{companyForm.name}</strong>, effective from{" "}
                  <strong className="text-[#ec694b]">{candidateForm.joiningDate}</strong>. This{" "}
                  {candidateForm.employmentType?.toLowerCase().includes("intern")
                    ? "internship will be for a duration of "
                    : "employment will be for a duration of "}
                  <strong className="text-[#ec694b]">{candidateForm.duration}</strong>.
                </p>

                {/* Metadata Details Card */}
                <div className="space-y-1 text-[11.5px] text-zinc-800">
                  <div className="flex items-center">
                    <span className="font-bold w-36 text-zinc-900">Position:</span>
                    <span>{candidateForm.designation}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-bold w-36 text-zinc-900">Employment Type:</span>
                    <span>{candidateForm.employmentType} Start</span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-bold w-36 text-zinc-900">Date:</span>
                    <span>{candidateForm.joiningDate}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-bold w-36 text-zinc-900">Job Location:</span>
                    <span>{candidateForm.jobLocation}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-bold w-36 text-zinc-900">
                      {candidateForm.employmentType?.toLowerCase().includes("intern") ? "Stipend:-" : "Compensation:-"}
                    </span>
                    <span className="font-semibold text-zinc-900">{candidateForm.compensation}</span>
                  </div>
                </div>

                {/* Job Responsibilities */}
                <div className="space-y-1 pt-1">
                  <h3 className="font-bold text-zinc-900 text-[12px]">Job Responsibilities</h3>
                  <p className="text-[11px] text-zinc-600">{responsibilitiesIntro}</p>
                  <ul className="space-y-1 text-[11px] text-zinc-700 pl-1">
                    {responsibilities.map((r, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-zinc-900 font-bold">•</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Performance & PPO */}
                <div className="space-y-1 pt-1">
                  <h3 className="font-bold text-zinc-900 text-[12px]">{ppoTitle}</h3>
                  <p className="text-[11px] text-zinc-700 leading-normal text-justify">{ppoTerms}</p>
                </div>

                {/* Other Terms */}
                <div className="space-y-1 pt-1">
                  <h3 className="font-bold text-zinc-900 text-[12px]">Other Terms</h3>
                  <div className="space-y-1 text-[11px] text-zinc-700">
                    {otherTerms.map((t, i) => (
                      <p key={i} className="leading-snug">{t}</p>
                    ))}
                  </div>
                </div>

                {/* Closing Call to Action */}
                <p className="text-[11.5px] text-zinc-800 leading-normal pt-1">
                  Please let us know if you accept this offer. We are excited about the opportunity to work together.
                </p>

                {/* Signatory & Signature */}
                <div className="flex items-end justify-between pt-2">
                  <div className="text-[11.5px] text-zinc-700">
                    <p className="text-zinc-500">Sincerely,</p>
                    <p className="font-bold text-zinc-900 text-xs sm:text-[13px] mt-0.5">{companyForm.signatoryName}</p>
                    <p className="text-zinc-600">{companyForm.signatoryDesignation}</p>
                    <p className="text-zinc-600">{companyForm.signatoryCompany || companyForm.name}</p>
                  </div>

                  <div className="flex flex-col items-end">
                    {companyForm.signatureImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={companyForm.signatureImage}
                        alt="Signature"
                        className="h-10 w-28 object-contain"
                      />
                    ) : (
                      <div className="font-serif italic font-bold text-lg text-zinc-900 tracking-wider border-b border-zinc-400 px-3 pb-0.5">
                        {companyForm.signatoryName}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Accent Strip */}
              <div className="w-full h-2 bg-[#ec694b] mt-auto" />
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-4 py-3 bg-muted/20 border-t border-border/60 flex items-center justify-between gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            <span>Renders with Poppins font and official company records</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isDownloading || isSendingEmail}
              className="h-8 text-xs rounded-md cursor-pointer"
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={isDownloading || isSendingEmail}
              className="h-8 text-xs gap-1.5 rounded-md border-border/80 shadow-2xs cursor-pointer hover:bg-muted"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5 text-foreground" />
                  <span>Download PDF</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSendEmail}
              disabled={isDownloading || isSendingEmail}
              className="h-8 text-xs gap-1.5 rounded-md bg-[#ec694b] hover:bg-[#047857] text-white shadow-xs cursor-pointer"
            >
              {isSendingEmail ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Dispatching...</span>
                </>
              ) : (
                <>
                  <Mail className="size-3.5" />
                  <span>Send on Email</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OfferLetterModal({ isOpen, onClose, employee }) {
  const [initialCompany, setInitialCompany] = useState(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    AttendanceService.getOfficeLocation()
      .then((res) => {
        if (!isMounted) return;
        const data = res?.data || res || {};
        setInitialCompany(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingSettings(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen || !employee) return null;

  if (isLoadingSettings) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="bg-background border border-border rounded-xl p-6 shadow-2xl flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span className="text-sm font-medium">Loading organization & candidate details...</span>
        </div>
      </div>
    );
  }

  return (
    <OfferLetterModalInner
      key={`${employee._id || employee.email || "modal"}_${initialCompany?.companyName || "comp"}`}
      onClose={onClose}
      employee={employee}
      initialCompany={initialCompany}
    />
  );
}
