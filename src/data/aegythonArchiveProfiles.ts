import { showcaseSchema } from './eventShowcase';

// Owner-confirmed public AEGYTHON archive profiles, transcribed from the approved roster.
// Keep review metadata and original portraits out of the source registry.
const approvedArchiveJudgeFields = [
  ["saiprasad-charudatta-shrikhande", "Saiprasad Charudatta Shrikhande", "Senior Manager", "Cognizant Technology Solutions"],
  ["praveen-kumar-reddy-kothur", "Praveen Kumar Reddy Kothur", "Cloud Architect", "Mphasis Corp"],
  ["mahim-hingorani", "Mahim Hingorani", "Customer Success Specialist - Technical Leader", "Cisco Systems"],
  ["aditya-ranjan", "Aditya Ranjan", "Senior Data Engineer", "H-E-B"],
  ["rohit-kumar", "Rohit Kumar", "Staff engineer", "Cisco"],
  ["zarjish-bashar", "Zarjish Bashar", "Senior Technical Program Manager", "Amazon AWS"],
  ["sayak-de", "Sayak De", "Senior Business Analyst", "FINTECH client Fidelity Investments"],
  ["sundeep-dayalan", "Sundeep Dayalan", "Software Development Engineer", "AWS, Amazon Web Services"],
  ["simhadri-podala-narasimha", "Simhadri Podala Narasimha", "Staff AWS Engineer", "Echostar (Dish newtork LLC)"],
  ["srikanth-dandyala", "Srikanth Dandyala", "Sr Application Analyst/Architect", "Zillow"],
  ["devenyadav", "DevenYadav", "Database Development Supervisor", "Kern Health Systems"],
];
const archiveJudgeApprovals = { content: true, organizer: true, publicDisplayConsent: true, branding: true };
export const archiveJudgeShowcase = showcaseSchema.parse({
  events: [{ id: 'aegython-2026', title: 'AEGYTHON 2026', timezone: null }],
  people: approvedArchiveJudgeFields.map(([id, name, designation, organization]) => ({
    id, name, designation, organization,
    image: { path: `/images/aegython-2026-judges/${id}.webp`, alt: `Portrait of ${name}` },
    affiliationVerified: true, confirmed: true, approvals: archiveJudgeApprovals,
  })),
  records: approvedArchiveJudgeFields.map(([personId]) => ({
    id: `aegython-judge-${personId}`, personId, eventId: 'aegython-2026', category: 'Judge',
    approvedCopy: 'AEGYTHON 2026 judge.', status: 'Published', approvals: archiveJudgeApprovals,
    visibility: { public: true, suppressed: false },
  })),
});
