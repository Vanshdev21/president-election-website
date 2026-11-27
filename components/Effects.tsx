"use client";

import { useEffect } from "react";
import { initEffects } from "./fx-engine";

/** Mounts every animation / interaction once the page is in the browser. */
export default function Effects() {
  useEffect(() => initEffects(document), []);
  return null;
}
