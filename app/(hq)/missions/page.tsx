import type { Metadata } from "next";
import MissionControl from "../../../components/hq/MissionControl";

export const metadata: Metadata = { title: "Mission Control" };

export default function Page() {
  return <MissionControl />;
}
