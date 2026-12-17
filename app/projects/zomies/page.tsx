import type { Metadata } from "next";
import { GameCanvas } from "./game-canvas";
import { projectDetails } from "./project-details";

export const metadata: Metadata = {
  title: projectDetails.title,
  description: projectDetails.description,
};

export default function ZomiesPage() {
  return <GameCanvas />;
}
