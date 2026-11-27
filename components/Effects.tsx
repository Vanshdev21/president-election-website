"use client";

import { useEffect } from "react";
import { initEffects } from "./effects";

/** Mounts every animation / interaction once the page is in the browser. */
export default function Effects() {
  useEffect(() => initEffects(document), []);
  return null;
}
