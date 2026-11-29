import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/AiLab";

export const metadata: Metadata = { title: "AI Lab" };

export default function Page() {
  return <Lab />;
}
