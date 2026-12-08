import type { Metadata, Viewport } from "next";
import { QuizApp } from "./quiz-app";

export const metadata: Metadata = {
  title: "Country Quiz",
  description: "Name countries from the map, the flag, or both.",
};

export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default function CountryQuizPage() {
  return <QuizApp />;
}
