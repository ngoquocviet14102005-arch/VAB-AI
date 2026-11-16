import type { Metadata } from "next";
import { headers, cookies } from "next/headers";
import { ThemeProvider, Theme } from "@/components/theme-provider";
import { getThemeInlineScript } from "@/components/theme-script";
import { SceneCoordinator } from "@/components/scene-coordinator";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VAB Intelligence", template: "%s · VAB Intelligence" },
  description: "Secure internal AI workspace",
  robots: { index: false, follow: false }
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const nonce = headerStore.get("x-nonce") ?? undefined;

  const cookieStore = await cookies();
  const themeCookie = cookieStore.get("vab_theme")?.value;
  const initialTheme: Theme =
    themeCookie === "light" || themeCookie === "dark" || themeCookie === "system"
      ? themeCookie
      : "system";

  const initialDarkClass = initialTheme === "dark" ? "dark" : undefined;
  const initialDataTheme = initialTheme !== "system" ? initialTheme : undefined;

  return (
    <html
      lang="vi"
      className={initialDarkClass}
      data-theme={initialDataTheme}
      data-color-scheme={initialTheme}
      suppressHydrationWarning
    >
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: getThemeInlineScript() }}
        />
      </head>
      <body>
        <ThemeProvider initialTheme={initialTheme}>
          <SceneCoordinator>
            {children}
          </SceneCoordinator>
        </ThemeProvider>
      </body>
    </html>
  );
}
