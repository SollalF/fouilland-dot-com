import { projectDetails as countryQuiz } from "./country-quiz/project-details";
import { projectDetails as boidsBattleground } from "./boids-battleground/project-details";
import { projectDetails as aiNewsletter } from "./ai-newsletter/project-details";
import { projectDetails as crtSubpixel } from "./crt-subpixel/project-details";
import { projectDetails as culturalAtlas } from "./cultural-atlas/project-details";
import { projectDetails as zomies } from "./zomies/project-details";
import { Project } from "./types";

// Centralized projects list - import all project details here
export const projects: Project[] = [
  countryQuiz,
  boidsBattleground,
  aiNewsletter,
  crtSubpixel,
  culturalAtlas,
  zomies,
];
