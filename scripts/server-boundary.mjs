// CLI-only resolver for Next.js' compile-time server marker; never imported by the app.
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only")
      return {
        url: new URL("./server-boundary-empty.mjs", import.meta.url).href,
        shortCircuit: true
      };
    return nextResolve(specifier, context);
  }
});
