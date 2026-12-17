import { DoorIntro } from "../components/sections/DoorIntro";
import { ProductTurntable } from "../components/sections/ProductTurntable";
import { IndustriesIndex } from "../components/sections/IndustriesIndex";
import { WhyUs } from "../components/sections/WhyUs";
import { Projects } from "../components/sections/Projects";
import { TechFilm } from "../components/sections/TechFilm";
import { ClosingCta } from "../components/sections/ClosingCta";
import { useTitle } from "../hooks/useTitle";

export default function Home() {
  useTitle();
  return (
    <>
      <DoorIntro />
      {/* The nav turns solid once this passes under it. */}
      <div data-nav-sentinel aria-hidden="true" />
      <ProductTurntable />
      <IndustriesIndex />
      <WhyUs />
      <Projects />
      <TechFilm />
      <ClosingCta />
    </>
  );
}
