"use client";

import { SkillCategory } from "./skill-category";
import { SKILLS_DATA, SKILL_RATINGS_EXPLANATION } from "@/data/resume";

export function SkillsSection() {
  const categories = Object.keys(SKILLS_DATA);

  return (
    <section id="skills" className="px-4 py-20 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1280px]">
        <h2 className="font-display text-[clamp(30px,4vw,60px)] font-semibold tracking-[-0.02em]">
          Skills.
        </h2>

        <div className="brand-body mt-8 max-w-[68ch] space-y-6 text-foreground/90">
          <p>
            Here&apos;s a list of my technical skills. As you can see, I
            specialize in Web and AI technologies, but I&apos;ve learned other
            tools and techniques in various domains.
          </p>
          <p>
            I&apos;m aware rating skills on a scale of 1 to 5 is subjective and
            skills are not really measurable that way, but since this isn&apos;t
            a CV and long explanations don&apos;t make pretty layouts like this
            one, here&apos;s the general idea of what each rating means (how I
            subjectively chose them!):
          </p>
          <ul className="space-y-2">
            {SKILL_RATINGS_EXPLANATION.map((level) => (
              <li key={level.level}>
                <strong className="font-medium text-foreground">
                  {level.level}
                </strong>{" "}
                - {level.description}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {categories.map((category) => (
            <SkillCategory
              key={category}
              title={category}
              skills={SKILLS_DATA[category]}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
