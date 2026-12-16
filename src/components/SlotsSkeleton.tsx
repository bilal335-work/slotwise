"use client";

export function SlotsSkeleton({
  variant = "default",
}: {
  variant?: "default" | "compact";
}) {
  if (variant === "compact") {
    return (
      <div aria-hidden="true" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, idx) => (
          <div
            key={idx}
            className="slotwise-skeleton h-[30px] rounded-[2px] border border-[#e2d7cf]"
          />
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="space-y-5">
      {[5, 5].map((count, groupIdx) => (
        <div key={groupIdx}>
          <div className="slotwise-skeleton mb-2 h-3.5 w-20 rounded-[2px] border border-[#e2d7cf]/70" />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {Array.from({ length: count }, (_, idx) => (
              <div
                key={idx}
                className="slotwise-skeleton min-h-[44px] rounded-[2px] border border-[#e2d7cf]"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
