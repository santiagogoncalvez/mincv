import { RESUME_DATA } from "@/data/resume-data";
import { SITE_URL } from "@/lib/site";
import type { ResumeData } from "@/lib/types";

export function generatePersonStructuredData(data: ResumeData = RESUME_DATA) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.name,
    alternateName: data.initials,
    description: data.about,
    url: data.personalWebsiteUrl?.url ?? SITE_URL,
    image: data.avatarUrl,
    sameAs: data.contact.social.map((social) => social.url),
    address: {
      "@type": "Place",
      name: data.location,
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: data.contact.email,
      telephone: data.contact.tel,
      contactType: "personal",
    },
    jobTitle: "Full Stack Developer",
    worksFor:
      data.work.length > 0
        ? {
            "@type": "Organization",
            name: data.work[0].company,
            url: data.work[0].link,
          }
        : undefined,
    alumniOf: data.education.map((edu) => ({
      "@type": "EducationalOrganization",
      name: edu.school,
    })),
    hasOccupation: data.work.map((job) => ({
      "@type": "Occupation",
      name: job.title,
      occupationLocation: {
        "@type": "Place",
        name: data.location,
      },
      occupationalCategory: "Software Engineering",
      estimatedSalary: {
        "@type": "MonetaryAmountDistribution",
        name: "Professional software engineer",
      },
    })),
    knowsAbout: data.skills,
  };
}

export function generateWebPageStructuredData(data: ResumeData = RESUME_DATA) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${data.name} — CV`,
    description: data.about,
    url: SITE_URL,
    inLanguage: "es-AR",
    isPartOf: {
      "@type": "WebSite",
      name: `${data.name} — CV`,
      url: SITE_URL,
    },
    about: {
      "@type": "Person",
      name: data.name,
    },
    mainEntity: generatePersonStructuredData(data),
  };
}

export function generateResumeStructuredData(data: ResumeData = RESUME_DATA) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateCreated: new Date().toISOString(),
    dateModified: new Date().toISOString(),
    mainEntity: generatePersonStructuredData(data),
    about: generatePersonStructuredData(data),
    name: `${data.name} — Currículum`,
    description: `Currículum y portfolio de ${data.name}, ${data.about}`,
    url: SITE_URL,
  };
}
