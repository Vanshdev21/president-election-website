import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/GameDevLab";

export const metadata: Metadata = { title: "Game Dev Lab" };

export default function Page() {
  return <Lab />;
}
