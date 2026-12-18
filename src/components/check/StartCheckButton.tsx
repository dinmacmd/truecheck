"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { draftStore } from "@/lib/check-flow/store";

/** Starts a new photo check, optionally for a known product. */
export function StartCheckButton({
  productId,
  productLabel = null,
  label = "Start taking photos",
  variant = "primary",
  size = "md",
  full = false,
}: {
  productId: string | null;
  productLabel?: string | null;
  label?: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  full?: boolean;
}) {
  const router = useRouter();
  return (
    <Button
      data-navigates
      size={size}
      variant={variant}
      full={full}
      icon={<FigmaIcon name={variant === "primary" ? "camera-18-white" : "camera-18"} size={18} tint={variant !== "primary"} />}
      onClick={() => {
        draftStore.reset(productId, productLabel);
        router.push("/check/photos");
      }}
    >
      {label}
    </Button>
  );
}
