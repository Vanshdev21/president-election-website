import type { Metadata } from "next";
import Lab from "../../../../components/hq/labs/BlockchainLab";

export const metadata: Metadata = { title: "Blockchain Lab" };

export default function Page() {
  return <Lab />;
}
