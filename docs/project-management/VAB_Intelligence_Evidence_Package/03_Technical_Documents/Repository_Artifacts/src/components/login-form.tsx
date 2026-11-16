"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";

export function LoginForm({ returnTo = "/app" }: { returnTo?: string }) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), password: data.get("password") })
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? "Không thể đăng nhập.");
        return;
      }
      router.replace(returnTo.startsWith("/app") ? returnTo : "/app");
      router.refresh();
    } catch {
      setError("Không thể kết nối đến dịch vụ xác thực.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      {/* Email input */}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#14213D]">
          Email
        </label>
        <div className="relative flex items-center">
          <Mail
            className="pointer-events-none absolute left-3.5 text-[#94A3B8]"
            size={17}
            aria-hidden
          />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            aria-label="Email nội bộ"
            placeholder="an.nguyen@vab.com.vn"
            className="form-input min-h-11 !pl-10 pr-3 text-sm placeholder:text-[#94A3B8]"
          />
        </div>
      </div>

      {/* Password input */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="text-xs font-semibold text-[#14213D]">
            Mật khẩu
          </label>
        </div>
        <div className="relative flex items-center">
          <LockKeyhole
            className="pointer-events-none absolute left-3.5 text-[#94A3B8]"
            size={17}
            aria-hidden
          />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            minLength={8}
            aria-label="Mật khẩu"
            placeholder="••••••••"
            className="form-input min-h-11 !pl-10 pr-10 text-sm placeholder:text-[#94A3B8]"
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            className="absolute right-2.5 rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#F0F4FA] hover:text-[#14213D]"
            aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <p className="pt-0.5 text-right text-xs text-[#667085]">
        Cần cấp lại mật khẩu? Liên hệ quản trị viên IT.
      </p>

      {/* Error alert */}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-[#EC2938]"
        >
          {error}
        </p>
      )}

      {/* Submit button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={pending}
          aria-label="Đăng nhập an toàn"
          className="btn-primary min-h-11 w-full justify-center text-sm font-semibold shadow-sm"
        >
          {pending && <LoaderCircle className="animate-spin" size={16} />}
          {pending ? "Đang xác thực…" : "Đăng nhập"}
        </button>
      </div>
    </form>
  );
}
