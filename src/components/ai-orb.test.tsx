import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AIOrb } from "./ai-orb";

vi.mock("framer-motion", async () => {
  const React = await import("react");
  const MotionDiv = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    (props, ref) => <div ref={ref} {...props} />
  );
  MotionDiv.displayName = "MotionDiv";
  return {
    useReducedMotion: () => true,
    motion: { div: MotionDiv }
  };
});

describe("AIOrb reduced motion", () => {
  beforeEach(() => vi.clearAllMocks());
  it("renders an accessible static status when motion is reduced", () => {
    render(<AIOrb state="thinking" />);
    expect(screen.getByRole("img", { name: "AI status: thinking" })).toBeInTheDocument();
  });
});
