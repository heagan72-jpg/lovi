import React from "react";
import { AbstractCubeIsometricLoader } from "@/components/ui/abstract-cube-isometric-loader";

export default function AbstractCubeIsometricLoaderDemo() {
  return (
    <div className="flex items-center justify-center w-full h-screen bg-background text-foreground">
      <AbstractCubeIsometricLoader dotSize={6} gap={4} speed={1.2} bloom />
    </div>
  );
}
