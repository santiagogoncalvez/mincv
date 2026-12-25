export type IconType = "github" | "linkedin" | "x" | "globe" | "mail" | "phone";

export type LinkGeneral = {
  url: string;
  name: string;
  label: string;
};

export interface LinkGeneralWithIcon extends LinkGeneral {
  icon?: IconType;
}

export interface ResumeData {
  name: string;
  initials: string;
  location: string;
  locationLink: string;
  about: string;
  summary: string;
  avatarUrl: string;
  personalWebsiteUrl: LinkGeneral | null;
  contact: {
    email: string;
    tel: string;
    social: Array<LinkGeneralWithIcon>;
  };
  education: Array<{
    school: string;
    degree: string;
    start: string;
    end: string;
  }>;
  courses: Array<{
    name: string;
    start: string;
    end: string;
  }>;
  languages: Array<{
    name: string;
    level: string;
  }>;
  work: Array<{
    company: string;
    link: string;
    badges: string[];
    title: string;
    start: string;
    end: string | null;
    description: string;
    highlights?: readonly string[];
  }>;
  skills: string[];
  projects: Array<{
    title: string;
    techStack: string[];
    description: string;
    link?: {
      label: string;
      href: string;
    };
  }>;
}

export interface SavedResume {
  id: string;
  title: string;
  data: ResumeData;
  isActive: boolean;
  updatedAt: string;
}
