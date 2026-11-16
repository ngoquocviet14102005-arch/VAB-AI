import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AssistantFeedback } from "./assistant-feedback";

describe("assistant feedback", () => {
  it("keeps detailed feedback hidden until the user selects negative feedback", () => {
    render(<AssistantFeedback sent={false} onSubmit={vi.fn()} />);

    expect(screen.getByLabelText("Câu trả lời hữu ích")).toBeInTheDocument();
    expect(screen.getByLabelText("Câu trả lời chưa hữu ích")).toBeInTheDocument();
    expect(screen.queryByText("Câu trả lời này có hữu ích không?")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Nhận xét thêm")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Câu trả lời chưa hữu ích"));
    expect(screen.getByLabelText("Nhận xét thêm")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gửi phản hồi" })).toBeInTheDocument();
  });

  it("submits positive feedback from the compact action", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AssistantFeedback sent={false} onSubmit={onSubmit} />);

    fireEvent.click(screen.getByLabelText("Câu trả lời hữu ích"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("HELPFUL", undefined));
  });

  it("exposes role=group for container and closes popup on Escape key", () => {
    render(<AssistantFeedback sent={false} onSubmit={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Phản hồi về câu trả lời" })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Câu trả lời chưa hữu ích"));
    expect(screen.getByLabelText("Nhận xét thêm")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByLabelText("Nhận xét thêm"), { key: "Escape" });
    expect(screen.queryByLabelText("Nhận xét thêm")).not.toBeInTheDocument();
  });
});
