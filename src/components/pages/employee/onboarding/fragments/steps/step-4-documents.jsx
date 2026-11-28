"use client";
import FloatingField from "../floating-field";
import { DocumentUploadCard } from "@/components/ui/document-upload-card";
import { formatAadharInput, formatPanInput } from "../../helpers/formatters";
import { Shield, CreditCard, FileText, Landmark, Building2, Wallet, GraduationCap, BookOpen } from "lucide-react";

export default function Step4Documents({ formData, handleChange, errors = {} }) {
  return (
    <div className="space-y-6 pt-1">
      {/* Aadhar Card */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <Shield className="size-4 text-primary" />
          <span>Aadhar Card</span>
        </div>

        <FloatingField
          id="aadharNumber"
          label="Aadhar Card Number *"
          icon={CreditCard}
          placeholder="e.g. 5432 1234 5678"
          value={formData.aadharNumber}
          onChange={(e) => {
            const formatted = formatAadharInput(e.target.value);
            handleChange("aadharNumber", formatted);
          }}
          error={errors.aadharNumber}
          maxLength={14}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DocumentUploadCard
            label="Aadhar Front"
            category="aadhar"
            value={formData.aadharFrontUrl}
            onChange={(url) => handleChange("aadharFrontUrl", url)}
            error={errors.aadharFrontUrl}
            required
          />
          <DocumentUploadCard
            label="Aadhar Back"
            category="aadhar"
            value={formData.aadharBackUrl}
            onChange={(url) => handleChange("aadharBackUrl", url)}
            error={errors.aadharBackUrl}
            required
          />
        </div>
      </div>

      {/* PAN Card */}
      <div className="space-y-4 pt-5 border-t border-border/50">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <FileText className="size-4 text-primary" />
          <span>PAN Card</span>
        </div>

        <FloatingField
          id="panNumber"
          label="PAN Card Number *"
          icon={CreditCard}
          placeholder="e.g. ABCDE1234F"
          value={formData.panNumber}
          onChange={(e) => {
            const formatted = formatPanInput(e.target.value);
            handleChange("panNumber", formatted);
          }}
          error={errors.panNumber}
          maxLength={10}
        />

        <DocumentUploadCard
          label="PAN Document"
          category="pan"
          value={formData.panFileUrl}
          onChange={(url) => handleChange("panFileUrl", url)}
          error={errors.panFileUrl}
          required
        />
      </div>

      {/* Education */}
      <div className="space-y-4 pt-5 border-t border-border/50">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <GraduationCap className="size-4 text-primary" />
          <span>Education</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <FloatingField
              id="tenthRollNumber"
              label="10th Roll / Registration No."
              icon={BookOpen}
              placeholder="e.g. 10293847"
              value={formData.tenthRollNumber}
              onChange={(e) => handleChange("tenthRollNumber", e.target.value)}
              error={errors.tenthRollNumber}
            />
            <DocumentUploadCard
              label="10th Marksheet"
              category="education"
              value={formData.tenthResultUrl}
              onChange={(url) => handleChange("tenthResultUrl", url)}
              error={errors.tenthResultUrl}
              required
            />
          </div>

          <div className="space-y-4">
            <FloatingField
              id="twelfthRollNumber"
              label="12th Roll / Registration No."
              icon={BookOpen}
              placeholder="e.g. 12948572"
              value={formData.twelfthRollNumber}
              onChange={(e) => handleChange("twelfthRollNumber", e.target.value)}
              error={errors.twelfthRollNumber}
            />
            <DocumentUploadCard
              label="12th Marksheet"
              category="education"
              value={formData.twelfthResultUrl}
              onChange={(url) => handleChange("twelfthResultUrl", url)}
              error={errors.twelfthResultUrl}
              required
            />
          </div>
        </div>
      </div>

      {/* Bank Details */}
      <div className="space-y-4 pt-5 border-t border-border/50">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <Landmark className="size-4 text-primary" />
          <span>Bank Details</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FloatingField
            id="accountHolderName"
            label="Account Holder Name *"
            icon={CreditCard}
            placeholder="e.g. John Doe"
            value={formData.accountHolderName}
            onChange={(e) => handleChange("accountHolderName", e.target.value)}
            error={errors.accountHolderName}
          />

          <FloatingField
            id="bankName"
            label="Bank Name *"
            icon={Building2}
            placeholder="e.g. HDFC Bank, State Bank of India"
            value={formData.bankName}
            onChange={(e) => handleChange("bankName", e.target.value)}
            error={errors.bankName}
          />

          <FloatingField
            id="accountNumber"
            label="Bank Account Number *"
            icon={CreditCard}
            placeholder="e.g. 123456789012"
            value={formData.accountNumber}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              handleChange("accountNumber", val);
            }}
            error={errors.accountNumber}
            maxLength={18}
          />

          <FloatingField
            id="ifscCode"
            label="IFSC Code *"
            icon={Landmark}
            placeholder="e.g. HDFC0001234"
            value={formData.ifscCode}
            onChange={(e) => handleChange("ifscCode", e.target.value.toUpperCase().trim())}
            error={errors.ifscCode}
            maxLength={11}
          />

          <FloatingField
            id="branchName"
            label="Branch Name (Optional)"
            icon={Building2}
            placeholder="e.g. Koramangala 5th Block"
            value={formData.branchName}
            onChange={(e) => handleChange("branchName", e.target.value)}
            error={errors.branchName}
          />

          <FloatingField
            id="upiId"
            label="UPI ID (Optional)"
            icon={Wallet}
            placeholder="e.g. username@okhdfcbank"
            value={formData.upiId}
            onChange={(e) => handleChange("upiId", e.target.value.toLowerCase().trim())}
            error={errors.upiId}
          />
        </div>
      </div>
    </div>
  );
}
