export type DayPeriod = "morning" | "afternoon" | "evening";

export const greetingTemplates: Record<DayPeriod, readonly string[]> = {
  morning: [
    "Sáng nay mình có thể hỗ trợ gì cho bạn, {name}?",
    "Chào buổi sáng, mình có thể hỗ trợ gì cho bạn, {name}?"
  ],
  afternoon: [
    "Chiều nay mình có thể hỗ trợ gì cho bạn, {name}?",
    "Chào buổi chiều, mình có thể hỗ trợ gì cho bạn, {name}?"
  ],
  evening: [
    "Tối nay mình có thể hỗ trợ gì cho bạn, {name}?",
    "Chào buổi tối, mình có thể hỗ trợ gì cho bạn, {name}?"
  ]
};

export const secondaryGreetingCopy: Record<DayPeriod, readonly string[]> = {
  morning: [
    "Tra cứu quy trình, xử lý tình huống nghiệp vụ hoặc làm việc với tài liệu nội bộ VietABank."
  ],
  afternoon: [
    "Tra cứu quy trình, xử lý tình huống nghiệp vụ hoặc làm việc với tài liệu nội bộ VietABank."
  ],
  evening: [
    "Tra cứu quy trình, xử lý tình huống nghiệp vụ hoặc làm việc với tài liệu nội bộ VietABank."
  ]
};

export function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "evening";
}

export function getGreeting(firstName?: string, date = new Date()): string {
  if (!firstName?.trim()) return "Hôm nay mình có thể hỗ trợ bạn điều gì?";
  const choices = greetingTemplates[getDayPeriod(date.getHours())];
  const selected = choices[date.getDate() % choices.length];
  return selected.replace("{name}", firstName.trim());
}
