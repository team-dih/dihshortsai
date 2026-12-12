export const legalPages = {
  terms: { label: "Terms of Service", href: "/terms" },
  privacy: { label: "Privacy Policy", href: "/privacy-policy" },
  refund: { label: "Refund Policy", href: "/refund-policy" },
};

// Set the effective date after reviewing the policies and completing the fields below.
export const legalDetails = {
  version: "1.0",
  effectiveDate: "",
  operator: "Cliploom",
  address: "",
  email: "",
  refundEligibility: "",
  refundWindow: "",
  refundTiming: "",
};

export function legalMetadata(page: keyof typeof legalPages) {
  return {
    title: `${legalPages[page].label} | Cliploom`,
    robots: { index: Boolean(legalDetails.effectiveDate) },
  };
}
