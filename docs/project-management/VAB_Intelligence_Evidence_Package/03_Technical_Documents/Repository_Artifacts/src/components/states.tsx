import { FileQuestion, LoaderCircle, LockKeyhole } from "lucide-react";

export function EmptyState({
  title = "Chưa có dữ liệu",
  description = "Nội dung sẽ xuất hiện tại đây khi có cập nhật.",
  action
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card border-dashed p-8 text-center">
      <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[#2588E8]">
        <FileQuestion />
      </span>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-[#65758B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function LoadingState() {
  return (
    <div className="space-y-3" role="status" aria-label="Đang tải nội dung">
      <div className="skeleton h-5 w-2/5" />
      <div className="skeleton h-20 w-full" />
      <span className="sr-only">
        <LoaderCircle size={18} /> Đang tải…
      </span>
    </div>
  );
}
export function PermissionDenied() {
  return (
    <div className="mx-auto max-w-lg p-10 text-center">
      <LockKeyhole className="mx-auto mb-4 text-[#C62828]" size={36} />
      <h1 className="text-2xl font-semibold">Bạn không có quyền truy cập</h1>
      <p className="mt-2 text-[#65758B]">
        Yêu cầu đã được ghi nhận. Liên hệ quản trị viên nếu bạn cho rằng đây là nhầm lẫn.
      </p>
    </div>
  );
}
