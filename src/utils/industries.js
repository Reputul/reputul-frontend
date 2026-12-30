// ADDED (texting setup): the industries in our picker, and what each calls its work: job, appointment or visit.
// Anything typed in is a "job". Keep in step with the backend's IndustryWords, which matches these names in any case.
export const INDUSTRIES = [
  { value: "ROOFING", label: "Roofing", word: "job" },
  { value: "HVAC", label: "HVAC", word: "job" },
  { value: "PLUMBING", label: "Plumbing", word: "job" },
  { value: "ELECTRICAL", label: "Electrical", word: "job" },
  { value: "LANDSCAPING", label: "Landscaping", word: "job" },
  { value: "GENERAL_CONTRACTOR", label: "General Contractor", word: "job" },
  { value: "Home services", label: "Home services", word: "job" },
  { value: "Cleaning", label: "Cleaning", word: "visit" },
  { value: "Salon", label: "Salon", word: "appointment" },
  { value: "Auto repair", label: "Auto repair", word: "appointment" },
  { value: "Auto detailing", label: "Auto detailing", word: "appointment" },
  { value: "Pet services", label: "Pet services", word: "appointment" },
  { value: "OTHER", label: "Other", word: "job" },
];

const find = (industry) => {
  const name = (industry || "").trim().toLowerCase();
  return INDUSTRIES.find((i) => i.value.toLowerCase() === name);
};

export const jobWord = (industry) => find(industry)?.word || "job";
export const isListedIndustry = (industry) => INDUSTRIES.some((i) => i.value === industry);
