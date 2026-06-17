import type { SelectOption } from "@/types";

// Single home for the profile form's fixed option lists.

export const EXPERIENCE_OPTIONS: SelectOption[] = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
];

export const REMOTE_OPTIONS: SelectOption[] = [
  { value: "any", label: "Any" },
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "Onsite" },
  { value: "hybrid", label: "Hybrid" },
];

export const DEGREE_OPTIONS: SelectOption[] = [
  { value: "high_school", label: "High School" },
  { value: "associate", label: "Associate" },
  { value: "bachelor", label: "Bachelor's" },
  { value: "master", label: "Master's" },
  { value: "phd", label: "PhD" },
  { value: "other", label: "Other" },
];

// U.S.-based work-authorization statuses.
export const WORK_AUTHORIZATION_OPTIONS: SelectOption[] = [
  { value: "us_citizen", label: "U.S. Citizen" },
  { value: "green_card", label: "Green Card (Permanent Resident)" },
  { value: "h1b", label: "H-1B Visa" },
  { value: "f1_opt", label: "F-1 OPT" },
  { value: "f1_stem_opt", label: "F-1 STEM OPT" },
  { value: "f1_cpt", label: "F-1 CPT" },
  { value: "j1", label: "J-1 Visa" },
  { value: "l1", label: "L-1 Visa" },
  { value: "tn", label: "TN Visa (USMCA)" },
  { value: "o1", label: "O-1 Visa" },
  { value: "needs_sponsorship", label: "Require Sponsorship" },
  { value: "other", label: "Other" },
];

export const INDUSTRIES: string[] = [
  "Software & Technology",
  "Information Technology & Services",
  "Artificial Intelligence",
  "Cybersecurity",
  "Fintech",
  "Financial Services",
  "Banking",
  "Insurance",
  "Accounting",
  "Healthcare",
  "Pharmaceuticals",
  "Biotechnology",
  "Medical Devices",
  "Education",
  "Higher Education",
  "E-Learning",
  "Government",
  "Nonprofit",
  "Retail",
  "E-commerce",
  "Consumer Goods",
  "Manufacturing",
  "Automotive",
  "Aerospace & Defense",
  "Energy & Utilities",
  "Oil & Gas",
  "Renewable Energy",
  "Telecommunications",
  "Media & Entertainment",
  "Gaming",
  "Marketing & Advertising",
  "Public Relations",
  "Real Estate",
  "Construction",
  "Architecture & Planning",
  "Design",
  "Hospitality & Tourism",
  "Travel",
  "Food & Beverage",
  "Transportation & Logistics",
  "Supply Chain",
  "Agriculture",
  "Legal",
  "Management Consulting",
  "Human Resources",
  "Sports & Fitness",
  "Research",
  "Other",
];
