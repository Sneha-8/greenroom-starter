"use client";

import dynamic from "next/dynamic";

const ParsePlayground = dynamic(
  () =>
    import("@/components/demo/parse-playground").then((m) => m.ParsePlayground),
  {
    loading: () => (
      <div className="rounded-lg ring-1 ring-ink-200/80 bg-white p-8 text-center text-[13px] text-ink-500">
        Loading stress test…
      </div>
    ),
  },
);

export function DemoStressTest() {
  return <ParsePlayground />;
}
