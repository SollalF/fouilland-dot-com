import type { Metadata } from "next";
import { QuizApp } from "./quiz-app";

export const metadata: Metadata = {
  title: "Country Quiz",
  description: "Name countries from the map, the flag, or both.",
};

export default function CountryQuizPage() {
  return <QuizApp />;
}
