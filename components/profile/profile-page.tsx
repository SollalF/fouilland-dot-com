"use client";

import { projects } from "@/app/projects";
import { ProjectCard } from "@/components/project-card";
import { SkillsSection } from "@/components/skills-section";
import { CursorDot } from "@/components/profile/cursor-dot";
import {
  ExperienceList,
  type ExperienceGroup,
} from "@/components/profile/experience-list";
import { LogoMarquee } from "@/components/profile/logo-marquee";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ProfileNav } from "@/components/profile/profile-nav";
import { DATA } from "@/data/resume";
import { siteConfig } from "@/data/site";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

const focus = [
  {
    index: "01",
    title: "Building",
    body: "Web and Gen AI applications, from Flask and Node.js through to OpenAI, Azure, and Vertex.",
    href: "#projects",
    link: "See projects",
  },
  {
    index: "02",
    title: "Leading",
    body: "Cross-functional teams, from a product group of 7 at Solomon to 20+ people running PolyHack.",
    href: "#work",
    link: "See experience",
  },
  {
    index: "03",
    title: "Systems",
    body: "Databases and high-availability hosting: Cosmos DB, MongoDB, Redis, Azure, and DigitalOcean.",
    href: "#skills",
    link: "See skills",
  },
] as const;

const figures = [
  { value: "20+", label: "Languages shipped on goodclass.ai" },
  { value: "1,000+", label: "Participants at PolyHack" },
  { value: "7", label: "People on the Solomon team" },
  { value: "5", label: "Projects on this site" },
] as const;

function period(start: string, end?: string) {
  return `${start} - ${end ?? "Present"}`;
}

function experienceGroups(): ExperienceGroup[] {
  return [
    {
      label: "Work",
      items: DATA.work.map((work) => ({
        id: work.company,
        title: work.title,
        description: work.description,
        meta: `${work.company}, ${work.location}`,
        period: period(work.start, work.end),
        href: work.href,
        image: work.logoUrl,
      })),
    },
    {
      label: "Internships",
      items: DATA.internships.map((role) => ({
        id: role.company,
        title: role.title,
        description: role.description,
        meta: `${role.company}, ${role.location}`,
        period: period(role.start, role.end),
        href: role.href,
      })),
    },
    {
      label: "Activities",
      items: DATA.activities.map((activity) => ({
        id: activity.organization,
        title: activity.role,
        description: activity.description,
        meta: activity.organization,
        period: period(activity.start, activity.end),
      })),
    },
  ];
}

function SectionHeading({ children }: { children: string }) {
  return (
    <h2 className="font-display text-[clamp(30px,4vw,60px)] font-semibold tracking-[-0.02em]">
      {children}
    </h2>
  );
}

function Numbers() {
  const reduce = useReducedMotion();

  return (
    <section
      aria-label="Selected figures"
      className="px-4 py-20 md:px-10 md:py-32"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
        {figures.map((figure, index) => (
          <motion.div
            key={figure.label}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, delay: index * 0.06, ease }}
          >
            <p className="font-display text-[clamp(44px,6vw,84px)] font-semibold leading-none tracking-[-0.03em] text-primary">
              {figure.value}
            </p>
            <p className="brand-body mt-3 text-muted-foreground">
              {figure.label}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function ProfilePage() {
  const email = siteConfig.defaultUser.email;
  const education = DATA.education[0];
  const linkedIn = DATA.contact.social.LinkedIn.url;
  const github = DATA.contact.social.GitHub.url;

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    html.style.backgroundColor = "#0f0f0f";
    body.style.backgroundColor = "#0f0f0f";
    return () => {
      html.style.backgroundColor = previousHtml;
      body.style.backgroundColor = previousBody;
    };
  }, []);

  return (
    <div className="brand-page min-h-[100dvh]">
      <CursorDot />
      <ProfileNav email={email} />
      <main id="main-content">
        <ProfileHero />
        <LogoMarquee />

        <section className="px-4 py-20 md:px-10 md:py-32">
          <div className="mx-auto max-w-[1280px]">
            <SectionHeading>What I do.</SectionHeading>
            <div className="mt-14 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-10">
              {focus.map((item) => (
                <div key={item.index}>
                  <p className="font-display text-sm font-semibold text-primary">
                    {item.index}
                  </p>
                  <h3 className="font-display mt-4 text-3xl font-semibold tracking-[-0.02em]">
                    {item.title}
                  </h3>
                  <p className="brand-body mt-4 text-foreground/90">
                    {item.body}
                  </p>
                  <a
                    href={item.href}
                    className="mt-6 inline-flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    {item.link}
                    <ArrowUpRight className="size-4" strokeWidth={1.5} />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="work" className="px-4 py-20 md:px-10 md:py-32">
          <div className="mx-auto max-w-[1280px]">
            <SectionHeading>Experience.</SectionHeading>
            <div className="mt-14">
              <ExperienceList groups={experienceGroups()} />
            </div>
          </div>
        </section>

        <section id="projects" className="px-4 py-20 md:px-10 md:py-32">
          <div className="mx-auto max-w-[1280px]">
            <SectionHeading>Selected work.</SectionHeading>
            <Link
              href="/projects"
              className="mt-4 inline-block text-sm text-primary hover:underline"
            >
              All projects
            </Link>
            <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2">
              {projects.map((project) => (
                <ProjectCard key={project.projectSlug} project={project} />
              ))}
            </div>
          </div>
        </section>

        <Numbers />
        <SkillsSection />

        <section id="about" className="px-4 py-20 md:px-10 md:py-32">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
            <div>
              <div className="overflow-hidden rounded-[12px] border border-white/10">
                <Image
                  src={DATA.avatarUrl}
                  alt="Portrait of Sollal Fouilland"
                  width={960}
                  height={1200}
                  className="aspect-[4/5] w-full object-cover object-[72%_20%]"
                />
              </div>
              {education ? (
                <div className="mt-8">
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.02em]">
                    Education
                  </h3>
                  <a
                    href={education.href}
                    target="_blank"
                    rel="noreferrer"
                    className="brand-body mt-4 block text-foreground hover:text-primary"
                  >
                    {education.school}
                  </a>
                  <p className="mt-1 text-muted-foreground">
                    {education.degree}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                    {education.start} - {education.end}
                  </p>
                </div>
              ) : null}
            </div>
            <div>
              <SectionHeading>About.</SectionHeading>
              <div className="brand-body mt-8 space-y-6 text-foreground/90">
                <p>{DATA.summary}</p>
                <p>
                  {`${DATA.languages
                    .map(
                      (language) =>
                        `${language.language}: ${language.proficiency}`,
                    )
                    .join(". ")}.`}
                </p>
                <p>
                  Based in{" "}
                  <a
                    href={DATA.locationLink}
                    className="text-primary hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {DATA.location}
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-[1280px] px-4 py-20 md:px-10 md:py-32">
            <h2 className="font-display text-[clamp(30px,4vw,60px)] font-semibold tracking-[-0.02em]">
              Get in touch.
            </h2>
            <p className="brand-body mt-8 max-w-[62ch]">
              Want to chat? Just shoot me a dm{" "}
              <Link href={linkedIn} className="underline underline-offset-4">
                LinkedIn
              </Link>{" "}
              and I&apos;ll respond whenever I can. I will ignore all
              soliciting.
            </p>
            <a
              href={`mailto:${email}`}
              className="mt-10 inline-flex rounded-full bg-[#0f0f0f] px-6 py-3 text-sm font-medium text-[#f2f0ee] transition-transform hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0f0f0f] active:scale-[0.98]"
            >
              {email}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-8 md:px-10">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 text-sm md:flex-row md:items-center md:justify-between">
          <p className="font-display text-base font-semibold tracking-[-0.02em] uppercase">
            {DATA.name}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
            <a href={`mailto:${email}`} className="hover:text-foreground">
              {email}
            </a>
            <a href={linkedIn} className="hover:text-foreground">
              LinkedIn
            </a>
            <a href={github} className="hover:text-foreground">
              GitHub
            </a>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
