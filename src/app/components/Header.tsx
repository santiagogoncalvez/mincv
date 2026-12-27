import { GlobeIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { GitHubIcon, LinkedInIcon } from "@/components/icons";
import { XIcon } from "@/components/icons/x-icon";
import { Button } from "@/components/ui/button";
import type { IconType, ResumeData } from "@/lib/types";

const ICON_MAP: Record<
  IconType,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  x: XIcon,
  globe: GlobeIcon,
  mail: MailIcon,
  phone: PhoneIcon,
};

interface LocationLinkProps {
  location: string;
  locationLink: string;
}

function LocationLink({ location, locationLink }: LocationLinkProps) {
  if (!location) return null;

  return (
    <p className="max-w-md items-center text-pretty text-xs text-foreground/80">
      {locationLink ? (
        <a
          className="inline-flex gap-x-1.5 align-baseline leading-none hover:underline"
          href={locationLink}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ubicación: ${location}`}
        >
          <MapPinIcon className="size-3" aria-hidden="true" />
          {location}
        </a>
      ) : (
        <span className="inline-flex gap-x-1.5 align-baseline leading-none">
          <MapPinIcon className="size-3" aria-hidden="true" />
          {location}
        </span>
      )}
    </p>
  );
}

interface SocialButtonProps {
  href: string;
  iconType: IconType;
  label: string;
}

function SocialButton({ href, iconType, label }: SocialButtonProps) {
  const IconComponent = ICON_MAP[iconType];

  return (
    <Button
      className="flex w-fit gap-2"
      variant="link"
      asChild={true}
      size="link"
    >
      <a
        href={href}
        aria-label={label}
        target="_blank"
        rel="noopener noreferrer"
      >
        <IconComponent className="size-4 text-foreground" aria-hidden="true" />
        <span className="text-foreground/80">{label}</span>
      </a>
    </Button>
  );
}

interface ContactLink {
  href: string;
  iconType: IconType;
  label: string;
}

function buildContactLinks(
  contact: ResumeData["contact"],
  personalWebsiteUrl: ResumeData["personalWebsiteUrl"]
): ContactLink[] {
  const links: ContactLink[] = [];

  if (contact.tel) {
    links.push({
      href: `tel:${contact.tel}`,
      iconType: "phone",
      label: contact.tel,
    });
  }

  if (contact.email) {
    links.push({
      href: `mailto:${contact.email}`,
      iconType: "mail",
      label: contact.email,
    });
  }

  for (const social of contact.social) {
    links.push({
      href: social.url,
      iconType: social.icon ?? "globe",
      label: social.label,
    });
  }

  if (personalWebsiteUrl) {
    links.push({
      href: personalWebsiteUrl.url,
      iconType: "globe",
      label: personalWebsiteUrl.label,
    });
  }

  return links;
}

interface ContactLinksProps {
  contact: ResumeData["contact"];
  personalWebsiteUrl: ResumeData["personalWebsiteUrl"];
}

function ContactLinks({ contact, personalWebsiteUrl }: ContactLinksProps) {
  const links = buildContactLinks(contact, personalWebsiteUrl);

  if (links.length === 0) return null;

  return (
    <ul
      className="flex list-none flex-wrap gap-x-4 gap-y-2 text-sm print:gap-x-3 print:gap-y-1 print:text-[12px]"
      aria-label="Enlaces de contacto"
    >
      {links.map((link) => (
        <li key={link.href}>
          <SocialButton
            href={link.href}
            iconType={link.iconType}
            label={link.label}
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Header con datos personales y contacto. La misma lista se usa en pantalla y PDF.
 */
/** Iniciales derivadas del nombre para la vista previa (antes de guardar). */
function deriveInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function Header({ data }: { data: ResumeData }) {
  const initials = data.initials.trim() || deriveInitials(data.name);

  return (
    <header className="flex justify-between gap-4">
      <div className="min-w-0 flex-1 space-y-2">
        <h1 className="text-2xl font-bold" id="resume-name">
          {data.name}
        </h1>
        {data.about && (
          <p className="max-w-lg text-pretty text-sm text-foreground/80 print:text-[12px]">
            {data.about}
          </p>
        )}

        <LocationLink
          location={data.location}
          locationLink={data.locationLink}
        />

        <ContactLinks
          contact={data.contact}
          personalWebsiteUrl={data.personalWebsiteUrl}
        />
      </div>

      {(data.avatarUrl || initials) && (
        <Avatar
          className="size-28"
          src={data.avatarUrl}
          alt={`Foto de perfil de ${data.name}`}
          fallback={initials}
        />
      )}
    </header>
  );
}
