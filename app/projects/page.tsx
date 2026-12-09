"use client";

import { projects } from "./index";
import { ProjectCard } from "@/components/project-card";

export default function Projects() {
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="font-display mb-8 text-4xl font-semibold tracking-[-0.02em] md:text-5xl">
        My Projects
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <ProjectCard key={project.projectSlug} project={project} />
        ))}
      </div>
    </main>
  );
}
