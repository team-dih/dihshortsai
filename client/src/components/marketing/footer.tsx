import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { legalPages } from "@/lib/legal";
import { FooterWordmark } from "./footer-wordmark";
import { UnderlineToBackground } from "@/components/marketing/underline-to-background";

type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

const socialLinks: FooterLink[] = [
  { label: 'Discord', href: 'https://discord.com/users/1467510683649310750', external: true },
  { label: 'Instagram', href: 'https://www.instagram.com/originodigital/', external: true },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61586960546155', external: true },
  { label: 'Telegram', href: 'https://telegram.org', external: true },
];

const pageLinks: FooterLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Templates', href: '/#templates' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Sign up', href: '/signup' },
  { label: 'Log in', href: '/login' },
  { label: 'Dashboard', href: '/dashboard' },
];

const personalLinks: FooterLink[] = [
  { label: 'Github', href: 'https://github.com/ItzFalco08', external: true },
  { label: 'Leetcode', href: 'https://leetcode.com/u/melody_fr/', external: true },
  { label: 'My Portfolio', href: 'https://rupamdas-delta.vercel.app/', external: true },
];

function FooterLinkList({ links }: { links: FooterLink[] }) {
  return (
    <div className="flex w-fit flex-col gap-2">
      {links.map(({ label, href, external }) => {
        const text = (
          <UnderlineToBackground
            targetTextColor="var(--background)"
            underlineColor="color-mix(in srgb, var(--foreground) 80%, transparent)"
            className="w-fit cursor-pointer text-foreground/60 dark:text-foreground/40"
          >
            {label}
          </UnderlineToBackground>
        );
        return external ? (
          <a className="block w-fit" href={href} key={label} rel="noreferrer" target="_blank">
            {text}
          </a>
        ) : (
          <Link className="block w-fit" href={href} key={label}>
            {text}
          </Link>
        );
      })}
    </div>
  );
}

export function Footer() {
  return (
    <FooterWordmark>
      <footer className="z-2 grid w-full grid-cols-1 gap-10 md:grid-cols-2 lg:-mb-20">
        {/* left */}
        <div className="w-full sm:pl-12">
          <Link href="/" aria-label="Cliploom home" className="mb-4 inline-flex rounded-sm">
            <BrandLogo alt="" className="h-8" />
          </Link>
          <p className="text-muted-foreground text-sm">
            © 2026 Cliploom. All rights reserved.
          </p>
          <nav aria-label="Legal" className="mt-4 flex w-fit flex-wrap items-center gap-y-2 border-t pt-4 text-sm text-muted-foreground">
            {Object.values(legalPages).map(({ href, label }) => (
              <Link key={href} href={href} className="px-2.5 leading-tight not-first:border-s first:ps-0 hover:text-foreground hover:underline">
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* right */}
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 sm:gap-3">
          <div className="">
            <p className="pb-2">Socials</p>
            <FooterLinkList links={socialLinks} />
          </div>

          <div className="">
            <p className="pb-2">Pages</p>
            <FooterLinkList links={pageLinks} />
          </div>
          

          <div className="">
            <p className="pb-2">Personal</p>
            <FooterLinkList links={personalLinks} />
          </div>
        </div>
      </footer>
    </FooterWordmark>
  );
}
