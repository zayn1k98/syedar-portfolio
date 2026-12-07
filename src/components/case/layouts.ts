import type { ComponentType } from "react";
import type { CaseStudy } from "@/content/case-studies/types";
import { AlumniLayout } from "./AlumniLayout";
import { DriverLayout } from "./DriverLayout";
import { InspectionLayout } from "./InspectionLayout";
import { StudentLayout } from "./StudentLayout";

/** Each case study has its own layout. Keyed by slug. */
export const layouts: Record<string, ComponentType<{ study: CaseStudy }>> = {
  "student-experience": StudentLayout,
  "driver-identity-verification": DriverLayout,
  "alumni-connect": AlumniLayout,
  "remote-vehicle-inspection": InspectionLayout,
};
