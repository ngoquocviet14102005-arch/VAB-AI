import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { VabLogo } from "./vab-logo";
import {
  AssistantIcon,
  CaseAnalysisIcon,
  CompareIcon,
  ProcedureIcon,
  SummaryIcon,
  AdminNavIcon,
  SettingsIcon,
  LogoutIcon
} from "../icons/v-line-icons";

describe("VabLogo Component", () => {
  it("renders with default props and accessibility attributes", () => {
    const { container } = render(<VabLogo className="w-16 h-16" />);
    const svg = container.querySelector("svg");
    expect(svg).toBeDefined();
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("VietABank");
    expect(svg?.getAttribute("viewBox")).toBe("100 134 404 284");

    const image = container.querySelector("image");
    expect(image).toBeDefined();
    expect(image?.getAttribute("href")).toContain("data:image/png;base64,");

    const markRect = container.querySelector(".bank-logo-mark");
    expect(markRect).toBeDefined();
    expect(markRect?.getAttribute("fill")).toBe("var(--brand-red, #ec2027)");

    const typeRect = container.querySelector(".bank-logo-type");
    expect(typeRect).toBeDefined();
    expect(typeRect?.getAttribute("fill")).toBe("var(--ink, #142b4d)");
  });

  it("generates isolated mask and filter IDs across multiple instances", () => {
    const { container } = render(
      <div>
        <VabLogo data-testid="logo-1" />
        <VabLogo data-testid="logo-2" />
      </div>
    );

    const masks = container.querySelectorAll("mask");
    expect(masks.length).toBe(4); // 2 per logo (mark + type)
    const maskIds = Array.from(masks).map(m => m.getAttribute("id"));
    const uniqueIds = new Set(maskIds);
    expect(uniqueIds.size).toBe(4); // All IDs are unique
  });
});

describe("V-Line Icons", () => {
  it("renders AssistantIcon with accent path and square linecap", () => {
    const { container } = render(<AssistantIcon size={32} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 32 34");
    expect(svg?.getAttribute("stroke-linecap")).toBe("square");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("Trợ lý VAB");
  });

  it("renders all four action tile icons with correct labels", () => {
    const icons = [
      { Comp: CaseAnalysisIcon, label: "Phân tích tình huống" },
      { Comp: CompareIcon, label: "So sánh văn bản" },
      { Comp: ProcedureIcon, label: "Tra cứu quy trình" },
      { Comp: SummaryIcon, label: "Tóm tắt tài liệu" }
    ];

    for (const { Comp, label } of icons) {
      const { container } = render(<Comp />);
      const svg = container.querySelector("svg");
      expect(svg?.getAttribute("aria-label")).toBe(label);
      expect(svg?.getAttribute("viewBox")).toBe("0 0 32 34");
    }
  });

  it("renders utility navigation icons (Admin, Settings, Logout)", () => {
    const { container: c1 } = render(<AdminNavIcon />);
    expect(c1.querySelector("svg")?.getAttribute("aria-label")).toBe("Quản trị");

    const { container: c2 } = render(<SettingsIcon />);
    expect(c2.querySelector("svg")?.getAttribute("aria-label")).toBe("Cài đặt");

    const { container: c3 } = render(<LogoutIcon />);
    expect(c3.querySelector("svg")?.getAttribute("aria-label")).toBe("Đăng xuất");
  });
});
