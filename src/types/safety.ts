export type EntryClassification = 'Hazard' | 'Unsafe Act' | 'Good Practice';

export type ObservationStatus = 'Open' | 'Closed';

export type ReportPeriod = 'Daily' | 'Weekly' | 'Monthly' | 'Custom';

export const HAZARD_CATEGORIES = [
  'High Risk Activity',
  'Barricade & Edge Protection',
  'Floor Openings & Penetrations',
  'Cable Management & Temporary Electrical',
  'Protruding Objects & Rebar Protection',
  'Working at Height',
  'Lifting & Hoisting',
  'Scaffolding & Access',
  'Excavation & Trenching',
  'Hot Work & Fire Safety',
  'Machinery & Heavy Equipment',
  'Housekeeping & Material Storage',
  'PPE Compliance',
  'Positive Safety & Good Practice',
] as const;

export type HazardCategory = (typeof HAZARD_CATEGORIES)[number];

export const HIGH_RISK_DEFAULT_CATEGORIES: ReadonlySet<HazardCategory> = new Set([
  'High Risk Activity',
  'Barricade & Edge Protection',
  'Floor Openings & Penetrations',
  'Working at Height',
  'Lifting & Hoisting',
  'Scaffolding & Access',
  'Excavation & Trenching',
  'Hot Work & Fire Safety',
]);

export interface PhotoEvidence {
  id: string;
  dataUrl: string;
  caption: string;
  uploadedAt: string;
}

export interface SubcontractorReply {
  actionTaken: string;
  replyDate: string;
  repliedBy: string;
  afterPhotos: PhotoEvidence[];
  supervisorComment: string;
  verifiedBy: string;
  closedDate: string;
}

export interface ObservationRecord {
  id: string;
  refNo: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  classification: EntryClassification;
  isHighRisk: boolean;
  category: HazardCategory;
  location: string;
  mainContractor: string;
  subcontractorCompany: string;
  subcontractorPic: string;
  description: string;
  beforePhotos: PhotoEvidence[];
  status: ObservationStatus;
  reply: SubcontractorReply;
  createdAt: string;
  updatedAt: string;
}

export interface SubcontractorRecord {
  id: string;
  companyName: string;
  tradeScope: string;
  picName: string;
  phone: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectConfig {
  projectName: string;
  siteLocation: string;
  companySystem: string;
  mainContractor: string;
  safetyOfficer: string;
  referencePrefix: string;
  reportTitle: string;
  projectLogoDataUrl?: string;
}

export const DEFAULT_PROJECT_CONFIG: ProjectConfig = {
  projectName: 'DayOne BTP',
  siteLocation: 'Banting Technology Park',
  companySystem: 'EPG Engineering System',
  mainContractor: 'EPG Engineering System',
  safetyOfficer: 'Site Safety Supervisor',
  referencePrefix: 'UCUA',
  reportTitle: 'U SEE U ACT — Safety & Health Observation Report',
};
