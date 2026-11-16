import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { ThemeProvider, useTheme, getThemeInlineScript } from "./theme-provider";

function TestConsumer() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button data-testid="btn-dark" onClick={() => setTheme("dark")}>Set Dark</button>
      <button data-testid="btn-light" onClick={() => setTheme("light")}>Set Light</button>
      <button data-testid="btn-system" onClick={() => setTheme("system")}>Set System</button>
    </div>
  );
}

describe("ThemeProvider and useTheme", () => {
  let originalMatchMedia: typeof window.matchMedia;
  let matchMediaListeners: Array<() => void> = [];
  let isSystemDark = false;

  beforeEach(() => {
    matchMediaListeners = [];
    isSystemDark = false;
    originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return isSystemDark;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_, cb) => matchMediaListeners.push(cb)),
      removeEventListener: vi.fn((_, cb) => {
        matchMediaListeners = matchMediaListeners.filter(l => l !== cb);
      }),
      dispatchEvent: vi.fn(),
    }));

    // Clear document attributes and cookies
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-color-scheme");
    document.cookie = "vab_theme=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (typeof window !== "undefined") {
      window.matchMedia = originalMatchMedia;
    }
    vi.restoreAllMocks();
  });

  it("throws error when useTheme is called outside ThemeProvider", () => {
    // Suppress console.error for expected thrown error
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow("useTheme must be used within a ThemeProvider");
    spy.mockRestore();
  });

  it("renders with default initialTheme system and resolves according to matchMedia", () => {
    render(
      <ThemeProvider>
        <TestConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("system");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("switches theme to dark and persists to cookie and localStorage", () => {
    render(
      <ThemeProvider initialTheme="light">
        <TestConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => {
      screen.getByTestId("btn-dark").click();
    });

    expect(screen.getByTestId("theme").textContent).toBe("dark");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("dark");
    expect(localStorage.getItem("vab_theme")).toBe("dark");
    expect(document.cookie).toContain("vab_theme=dark");
  });

  it("switches theme back to light", () => {
    render(
      <ThemeProvider initialTheme="dark">
        <TestConsumer />
      </ThemeProvider>
    );

    act(() => {
      screen.getByTestId("btn-light").click();
    });

    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(screen.getByTestId("resolved").textContent).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("light");
    expect(localStorage.getItem("vab_theme")).toBe("light");
    expect(document.cookie).toContain("vab_theme=light");
  });

  it("gracefully handles localStorage being blocked or throwing SecurityError", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError: Access is denied for this document");
    });

    render(
      <ThemeProvider initialTheme="light">
        <TestConsumer />
      </ThemeProvider>
    );

    // Should not throw when setItem fails
    expect(() => {
      act(() => {
        screen.getByTestId("btn-dark").click();
      });
    }).not.toThrow();

    expect(screen.getByTestId("theme").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("reacts to OS system theme changes when theme is system", () => {
    render(
      <ThemeProvider initialTheme="system">
        <TestConsumer />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("light");

    // Simulate OS switching to dark
    act(() => {
      isSystemDark = true;
      matchMediaListeners.forEach(listener => listener());
    });

    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("system");

    // Simulate OS switching back to light
    act(() => {
      isSystemDark = false;
      matchMediaListeners.forEach(listener => listener());
    });

    expect(screen.getByTestId("resolved").textContent).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("generates a valid inline script that executes without error", () => {
    const script = getThemeInlineScript();
    expect(script).toContain("vab_theme");
    expect(script).toContain("prefers-color-scheme: dark");

    // Execute script in a sandbox-like function
    expect(() => {
      new Function(script)();
    }).not.toThrow();
  });

  it("keeps SSR and hydration consumer markup consistent when prepaint recovers a saved dark preference", async () => {
    function SimpleConsumer() {
      const { theme, resolvedTheme } = useTheme();
      return <p>{theme}:{resolvedTheme}</p>;
    }
    const originalWindow = window;
    vi.stubGlobal("window", undefined);
    const markup = renderToString(<ThemeProvider initialTheme="system"><SimpleConsumer /></ThemeProvider>);
    vi.stubGlobal("window", originalWindow);
    localStorage.setItem("vab_theme", "dark");
    new Function(getThemeInlineScript())();
    const host = document.createElement("div");
    host.innerHTML = markup;
    document.body.append(host);
    const recoveries: string[] = [];
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(host, <ThemeProvider initialTheme="system"><SimpleConsumer /></ThemeProvider>, {
        onRecoverableError: error => recoveries.push(String(error))
      });
      await new Promise(resolve => setTimeout(resolve, 30));
    });
    expect(recoveries).toEqual([]);
    expect(host.textContent).toBe("dark:dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("vab_theme")).toBe("dark");
    await act(async () => root!.unmount());
  });

  it("does not apply light DOM during hydration of system-dark preference", async () => {
    function SimpleConsumer() {
      const { theme, resolvedTheme } = useTheme();
      return <p>{theme}:{resolvedTheme}</p>;
    }
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })));
    const markup = renderToString(<ThemeProvider initialTheme="system"><SimpleConsumer /></ThemeProvider>);
    new Function(getThemeInlineScript())();
    const host = document.createElement("div");
    host.innerHTML = markup;
    document.body.append(host);
    const states: string[] = [];
    const original = document.documentElement.setAttribute.bind(document.documentElement);
    vi.spyOn(document.documentElement, "setAttribute").mockImplementation((name, value) => {
      if (name === "data-theme") states.push(value);
      original(name, value);
    });
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(host, <ThemeProvider initialTheme="system"><SimpleConsumer /></ThemeProvider>);
      await new Promise(r => setTimeout(r, 25));
    });
    await act(async () => root!.unmount());
    expect(states).not.toContain("light");
  });

  it("does not regress storage-only dark during StrictMode hydration effect replay", async () => {
    function SimpleConsumer() {
      const { theme, resolvedTheme } = useTheme();
      return <p>{theme}:{resolvedTheme}</p>;
    }
    const renderTree = () => (
      <React.StrictMode>
        <ThemeProvider initialTheme="system">
          <SimpleConsumer />
        </ThemeProvider>
      </React.StrictMode>
    );
    const markup = renderToString(renderTree());
    localStorage.setItem("vab_theme", "dark");
    new Function(getThemeInlineScript())();
    const host = document.createElement("div");
    host.innerHTML = markup;
    document.body.append(host);
    const states: string[] = [];
    const original = document.documentElement.setAttribute.bind(document.documentElement);
    vi.spyOn(document.documentElement, "setAttribute").mockImplementation((name, value) => {
      if (name === "data-theme") states.push(value);
      original(name, value);
    });
    let root: ReturnType<typeof hydrateRoot>;
    const recoveries: string[] = [];
    await act(async () => {
      root = hydrateRoot(host, renderTree(), {
        onRecoverableError: e => recoveries.push(String(e))
      });
      await new Promise(r => setTimeout(r, 25));
    });
    const final = host.textContent;
    await act(async () => root!.unmount());
    expect(states).not.toContain("light");
    expect(final).toBe("dark:dark");
  });

  it("applies a manual choice even when an old cookie remains readable but writing it is denied", async () => {
    function ChoiceConsumer() {
      const { theme, resolvedTheme, setTheme } = useTheme();
      return (
        <>
          <p data-testid="choice">{theme}:{resolvedTheme}</p>
          <button onClick={() => setTheme("dark")}>Dark choice</button>
        </>
      );
    }
    document.cookie = "vab_theme=light; path=/";
    localStorage.setItem("vab_theme", "light");
    render(<ThemeProvider initialTheme="light"><ChoiceConsumer /></ThemeProvider>);
    vi.spyOn(document, "cookie", "set").mockImplementation(() => {
      throw new DOMException("Cookie writing denied", "SecurityError");
    });
    await act(async () => {
      screen.getByRole("button", { name: "Dark choice" }).click();
    });
    expect(screen.getByTestId("choice").textContent).toBe("dark:dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("vab_theme")).toBe("dark");
  });

  it("keeps the successful storage write for a new manual choice when cookie writing fails", async () => {
    function ChoiceConsumer() {
      const { theme, resolvedTheme, setTheme } = useTheme();
      return (
        <>
          <p data-testid="choice">{theme}:{resolvedTheme}</p>
          <button onClick={() => setTheme("dark")}>Choose dark persist</button>
        </>
      );
    }
    document.cookie = "vab_theme=light; path=/";
    localStorage.clear();
    localStorage.setItem("vab_theme", "light");
    render(<ThemeProvider initialTheme="light"><ChoiceConsumer /></ThemeProvider>);
    vi.spyOn(document, "cookie", "set").mockImplementation(() => {
      throw new DOMException("Cookie write denied", "SecurityError");
    });
    await act(async () => {
      screen.getByRole("button", { name: "Choose dark persist" }).click();
    });
    expect(screen.getByTestId("choice").textContent).toBe("dark:dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("vab_theme")).toBe("dark");
  });
});
