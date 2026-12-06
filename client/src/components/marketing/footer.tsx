"use client";

import Link from "next/link";
import { useRef } from "react";
import { UnderlineToBackground } from "@/components/marketing/underline-to-background";
import { VariableFontCursorProximity } from "@/components/marketing/variable-font-cursor-proximity";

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
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="section-container pb-0! mt-32 flex items-center justify-center flex-col" ref={containerRef}>
      <div className="z-2 grid w-full grid-cols-1 gap-10 md:grid-cols-2 lg:-mb-20">
        {/* left */}
        <div className="w-full sm:pl-12">
          <p className="text-muted-foreground text-sm">
            © 2026 Cliploom. All rights reserved.
          </p>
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
      </div>
      
      <VariableFontCursorProximity
        className="z-1 select-none whitespace-nowrap bg-linear-to-b from-background from-30% bg-clip-text leading-tight! tracking-tight text-transparent text-[8rem] sm:text-[16rem] md:text-[18rem] lg:text-[25rem] font-(family-name:--font-instrument-serif) to-foreground/20 to-100%"
        containerRef={containerRef}
        fromFontVariationSettings="'wght' 400"
        radius={500}
        toFontVariationSettings="'wght' 900"
      >
        Cliploom
      </VariableFontCursorProximity>
    </div>
  );
}
