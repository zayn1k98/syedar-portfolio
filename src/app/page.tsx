import { ActClose } from "@/components/acts/ActClose";
import { ActFour } from "@/components/acts/ActFour";
import { ActOne } from "@/components/acts/ActOne";
import { ActThree } from "@/components/acts/ActThree";
import { ActTwo } from "@/components/acts/ActTwo";
import { Intro } from "@/components/Intro";
import { SystemStory } from "@/components/SystemStory";

// The home page is the whole story, in order. To restore the career timeline, add a
// "journey" act to src/content/site.ts and render it between ActFour and ActClose.
export default function Home() {
  return (
    <>
      <Intro />
      <ActOne />
      <ActTwo />
      <ActThree />
      <SystemStory>
        <ActFour />
        <ActClose />
      </SystemStory>
    </>
  );
}
