import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/FullstackLab";

export const metadata: Metadata = { title: "Full-Stack Lab" };

export default function Page() {
  return <Lab />;
}
