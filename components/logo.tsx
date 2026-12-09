import { Recycle } from "lucide-react";
import { cn } from "@/lib/utils";

/** The RePair wordmark: a green-to-blue mark plus "RePair". */
export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "brand-gradient flex items-center justify-center text-white shadow-md shadow-primary/25",
          size === "lg" ? "size-14 rounded-2xl" : "size-9 rounded-xl",
        )}
        aria-hidden
      >
        <Recycle className={size === "lg" ? "size-7" : "size-[18px]"} strokeWidth={2.25} />
      </span>
      <span className={cn("font-semibold tracking-tight", size === "lg" ? "text-3xl" : "text-lg")}>
        Re<span className="text-primary">Pair</span>
      </span>
    </span>
  );
}
