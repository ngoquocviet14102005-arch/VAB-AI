import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState, ErrorState, LoadingState, PermissionDenied } from "@/components/states";

// Package 2B: ErrorState is new; the other three states are rendered to show existing consumers still get the same content.
afterEach(cleanup);

describe("ErrorState", () => {
  it("is an alert with safe default copy and no Retry button unless a handler is given", () => {
    render(<ErrorState />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải dữ liệu");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("calls onRetry once per click and exposes a named Thử lại button", () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Lỗi" description="Mô tả" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("a retrying ErrorState cannot be clicked again", () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} retrying />);
    const button = screen.getByRole("button", { name: "Thử lại" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });
});

describe("existing states stay compatible", () => {
  it("EmptyState keeps defaults, custom copy and action", () => {
    const { rerender } = render(<EmptyState />);
    expect(screen.getByRole("heading", { name: "Chưa có dữ liệu" })).toBeInTheDocument();
    rerender(<EmptyState title="T" description="D" action={<button type="button">Làm gì đó</button>} />);
    expect(screen.getByText("D")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Làm gì đó" })).toBeInTheDocument();
  });

  it("LoadingState keeps its default status name and accepts a label", () => {
    const { rerender } = render(<LoadingState />);
    expect(screen.getByRole("status", { name: "Đang tải nội dung" })).toBeInTheDocument();
    rerender(<LoadingState label="Đang tải X" />);
    expect(screen.getByRole("status", { name: "Đang tải X" })).toBeInTheDocument();
  });

  it("PermissionDenied keeps its heading, message, and safe return link", () => {
    render(<PermissionDenied />);
    expect(screen.getByRole("heading", { name: "Bạn không có quyền truy cập" })).toBeInTheDocument();
    expect(screen.getByText(/Yêu cầu đã được ghi nhận/)).toBeInTheDocument();
    const returnLink = screen.getByRole("link", { name: "Quay về trang chính" });
    expect(returnLink).toBeInTheDocument();
    expect(returnLink).toHaveAttribute("href", "/app");
  });
});
