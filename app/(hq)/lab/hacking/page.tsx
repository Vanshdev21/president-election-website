import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/HackingLab";

export const metadata: Metadata = { title: "Cybersecurity Lab" };

export default function Page() {
  return <Lab />;
}
