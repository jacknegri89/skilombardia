import type { Skipass } from "@/data/skipass";
import type { Resort, ResortContent, ResortModel, ResortPhoto } from "@/data/types";
import type { RunFacts } from "../shared/runFacts";
import type { Palette } from "./assign";

/** Quello che ogni impaginato riceve: stessi contenuti, disposti in modo diverso. */
export interface LayoutProps {
  resort: Resort;
  content: ResortContent;
  photos: ResortPhoto[];
  model: ResortModel;
  run: RunFacts;
  skipass: Skipass;
  palette: Palette;
  ridgeCount: number;
}
