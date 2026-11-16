"use client";

import React, { useEffect, useState } from "react";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
  day: "numeric",
  month: "numeric",
  year: "numeric"
});

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

const hourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "numeric",
  hourCycle: "h23"
});

const weekdayFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long"
});

export function computeVisitGreeting(date = new Date()): string {
  const hour = Number(hourFormatter.format(date));
  const period =
    hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "evening";
  const rawWeekday = weekdayFormatter.format(date).toLocaleLowerCase("vi-VN");
  const weekdayCopy =
    rawWeekday.charAt(0).toLocaleUpperCase("vi-VN") + rawWeekday.slice(1) + " vui vẻ";

  const choices: Record<"morning" | "afternoon" | "evening", string[]> = {
    morning: [
      "Chào buổi sáng",
      "Một buổi sáng nhiều ý tưởng",
      weekdayCopy,
      "Hôm nay mình bắt đầu nhé?"
    ],
    afternoon: [
      "Chào buổi chiều",
      "Một buổi chiều hiệu quả",
      weekdayCopy,
      "Tiếp tục một ngày thật tốt"
    ],
    evening: [
      "Chào buổi tối",
      "Một buổi tối nhẹ nhàng",
      weekdayCopy,
      "Chào bạn, mình bắt đầu nhé?"
    ]
  };

  // Deterministically select based on hour for consistency
  const list = choices[period];
  return list[hour % list.length];
}

export function LoginGreeting() {
  const [greeting] = useState(() => computeVisitGreeting());
  const [dateInfo, setDateInfo] = useState(() => {
    const current = new Date();
    return {
      text: dateFormatter.format(current),
      iso: isoDateFormatter.format(current)
    };
  });

  useEffect(() => {
    const updateCalendar = () => {
      const current = new Date();
      setDateInfo({
        text: dateFormatter.format(current),
        iso: isoDateFormatter.format(current)
      });
    };

    // Update check every minute
    const timer = setInterval(updateCalendar, 60000);

    const handleVisibility = () => {
      if (!document.hidden) {
        updateCalendar();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div className="text-center">
      <div className="min-h-0 overflow-visible">
        <h1
          id="login-title"
          className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[25px]"
          tabIndex={-1}
        >
          {greeting}
        </h1>
      </div>
      <div className="mt-1 flex items-center justify-center">
        {dateInfo.text ? (
          <time
            suppressHydrationWarning
            className="text-xs font-medium text-[var(--text-secondary)] sm:text-[13px]"
            id="greeting-date"
            dateTime={dateInfo.iso}
          >
            {dateInfo.text}
          </time>
        ) : (
          <span className="h-4" aria-hidden="true" />
        )}
      </div>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
        Đăng nhập để tiếp tục cùng VAB Intelligence.
      </p>
    </div>
  );
}
