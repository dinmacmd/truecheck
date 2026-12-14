"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { draftStore } from "@/lib/check-flow/store";

export function StartCheckButton({ productId, productLabel = null, label = "Start taking photos" }: { productId: string | null; productLabel?: string | null; label?: string }) {
  const router = useRouter();
  return (
    <Button
      size="lg"
      variant="primary"
      icon={<Icon name="camera" size={20} />}
      onClick={() => {
        draftStore.reset(productId, productLabel);
        router.push("/check/photos");
      }}
    >
      {label}
    </Button>
  );
}
