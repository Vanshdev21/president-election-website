import type { Metadata } from "next";
import QrSheet from "../../../components/hq/QrSheet";

export const metadata: Metadata = { title: "QR codes" };

export default function Page() {
  return <QrSheet />;
}
