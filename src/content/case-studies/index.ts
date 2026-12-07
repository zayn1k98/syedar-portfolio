import { alumniConnect } from "./alumni-connect";
import { driverIdentity } from "./driver-identity-verification";
import { vehicleInspection } from "./remote-vehicle-inspection";
import { studentExperience } from "./student-experience";
import type { CaseStudy } from "./types";

/** In the order they appear in Act III. To add one, see README: "Adding a case study". */
export const caseStudies: CaseStudy[] = [studentExperience, driverIdentity, alumniConnect, vehicleInspection];

export const caseIndex = (slug: string) => String(caseStudies.findIndex((c) => c.slug === slug) + 1).padStart(2, "0");
