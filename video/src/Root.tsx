import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/geist";
import "@fontsource/bungee";
import "@fontsource/vt323";
import { Composition } from "remotion";
import { Demo, TOTAL } from "./Demo";

export const Root = () => (
  <Composition id="AirDepositsDemo" component={Demo} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
);
