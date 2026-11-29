import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/RoboticsLab";

export const metadata: Metadata = { title: "Robotics Lab" };

export default function Page() {
  return <Lab />;
}
