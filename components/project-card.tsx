"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Project } from "@/app/projects/types";
import { cn } from "@/lib/utils";

interface Props {
  project: Project;
  className?: string;
}

export function ProjectCard({ project, className }: Props) {
  const {
    title,
    description,
    tags,
    imageUrl,
    projectSlug,
    liveUrl,
    githubUrl,
  } = project;

  let cardActionHref = "#";
  let cardActionTarget: string | undefined = undefined;
  let cardAriaLabel = `View project ${title}`;

  if (projectSlug) {
    cardActionHref = `/projects/${projectSlug}`;
    cardActionTarget = undefined;
    cardAriaLabel = `View details for ${title}`;
  } else if (liveUrl) {
    cardActionHref = liveUrl;
    cardActionTarget = "_blank";
    cardAriaLabel = `View live demo for ${title}`;
  } else if (githubUrl) {
    cardActionHref = githubUrl;
    cardActionTarget = "_blank";
    cardAriaLabel = `View source code for ${title}`;
  }

  return (
    <article className={cn("group relative flex h-full flex-col", className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-card">
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col gap-3 pt-5">
        <h3 className="font-display text-[clamp(26px,2.4vw,36px)] font-semibold leading-none tracking-[-0.02em]">
          {title}
        </h3>
        <p className="brand-body text-muted-foreground">{description}</p>
        {tags && tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="rounded-none border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      <Link
        href={cardActionHref}
        target={cardActionTarget}
        data-cursor="View"
        className="absolute inset-0 z-10"
        aria-label={cardAriaLabel}
        rel={cardActionTarget === "_blank" ? "noopener noreferrer" : undefined}
      >
        <span className="sr-only">{cardAriaLabel}</span>
      </Link>
    </article>
  );
}
