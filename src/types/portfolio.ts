export type CategoryId =
  | 'coding-engineering'
  | 'neuroimaging-research'
  | 'hardware-physiological'
  | 'leadership-soft-skills';

export type ViewMode = 'constellation' | 'project' | 'matrix';

export interface ProfileLink {
  label: string;
  url: string;
  type: 'github' | 'email' | 'website' | 'scholar' | 'linkedin';
}

export interface ProfileData {
  name: string;
  bio: string;
  affiliation: string;
  researchFocus: string;
  location: string;
  email: string;
  github: string;
  cvPdfUrl?: string;
  links: ProfileLink[];
}

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  shortLabel: string;
  color: string;
  tint: string;
  description: string;
}

export interface Publication {
  title: string;
  venue: string;
  role: string;
  status: string;
  year: string;
  url?: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  shortTitle: string;
  dates: string;
  organization: string;
  role: string;
  summary: string;
  outcomes: string[];
  publications?: Publication[];
  links?: ProjectLink[];
}

export interface SkillProjectApplication {
  projectId: string;
  context: string;
}

export interface Skill {
  id: string;
  name: string;
  categoryId: CategoryId;
  summary: string;
  applications: SkillProjectApplication[];
}

export interface PortfolioData {
  profile: ProfileData;
  categories: CategoryDefinition[];
  projects: Project[];
  skills: Skill[];
}

export type SelectedEntity =
  | { type: 'skill'; id: string }
  | { type: 'project'; id: string }
  | null;

export interface HoverPreview {
  type: 'skill' | 'project';
  id: string;
  x: number;
  y: number;
}
