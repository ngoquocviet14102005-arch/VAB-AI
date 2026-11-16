import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
// This SVG uses the unmodified original raster as a frontend alpha stencil.
// Its original pixels are embedded verbatim; no mark or letter is redrawn.
const original = await readFile(path.join(root, 'assets/vietabank-logo.png'));
// Exact source colors: navy (27,68,134), red (236,32,39), white (255,255,255).
// Linear channel combinations recover antialiased coverage in sRGB:
// mark alpha = (R-B+107)/304; wordmark alpha = (G-68)/187.
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="100 134 404 284">
  <defs>
    <image id="original" width="600" height="600" href="data:image/png;base64,${original.toString('base64')}"/>
    <filter id="mark-alpha" x="0" y="0" width="600" height="600" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0.838815789474 0 -0.838815789474 0 0.351973684211"/>
      <feComponentTransfer><feFuncA type="linear" slope="1.111111111111" intercept="-0.111111111111"/></feComponentTransfer>
    </filter>
    <filter id="wordmark-alpha" x="0" y="0" width="600" height="600" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 1.363636363636 0 0 -0.363636363636"/>
      <feComponentTransfer><feFuncA type="linear" slope="1.111111111111" intercept="-0.111111111111"/></feComponentTransfer>
    </filter>
    <clipPath id="symbol-region"><rect width="600" height="350"/></clipPath>
    <clipPath id="wordmark-region"><rect y="350" width="600" height="100"/></clipPath>
  </defs>
  <g clip-path="url(#symbol-region)"><use href="#original" filter="url(#mark-alpha)"/></g>
  <g clip-path="url(#wordmark-region)"><use href="#original" filter="url(#wordmark-alpha)"/></g>
</svg>`;
await writeFile(path.join(root, 'assets/vietabank-logo-mask.svg'), mask);
const inlineLogo = `<svg class="bank-logo" viewBox="100 134 404 284" role="img" aria-label="VietABank" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <image id="bank-pixels" width="600" height="600" href="data:image/png;base64,${original.toString('base64')}"/>
    <filter id="bank-mark-alpha" x="0" y="0" width="600" height="600" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0.838815789474 0 -0.838815789474 0 0.351973684211"/><feComponentTransfer><feFuncA type="linear" slope="1.111111111111" intercept="-0.111111111111"/></feComponentTransfer></filter>
    <filter id="bank-type-alpha" x="0" y="0" width="600" height="600" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 1.363636363636 0 0 -0.363636363636"/><feComponentTransfer><feFuncA type="linear" slope="1.111111111111" intercept="-0.111111111111"/></feComponentTransfer></filter>
    <mask id="bank-mark" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="350" style="mask-type:alpha"><use href="#bank-pixels" filter="url(#bank-mark-alpha)"/></mask>
    <mask id="bank-type" maskUnits="userSpaceOnUse" x="0" y="350" width="600" height="100" style="mask-type:alpha"><use href="#bank-pixels" filter="url(#bank-type-alpha)"/></mask>
  </defs>
  <rect class="bank-logo-mark" width="600" height="350" fill="#ec2027" mask="url(#bank-mark)"/>
  <rect class="bank-logo-type" y="350" width="600" height="100" fill="var(--ink)" mask="url(#bank-type)"/>
</svg>`;
const previewPath = path.join(root, 'login-centered.html');
const preview = await readFile(previewPath, 'utf8');
if (!preview.includes('<!-- bank-logo:start -->')) throw new Error('Missing logo insertion markers');
const updated = preview
  .replace(/<!-- bank-logo:start -->[\s\S]*?<!-- bank-logo:end -->/, '<!-- bank-logo:start -->' + inlineLogo + '<!-- bank-logo:end -->')
  .replace(/\.bank-logo-layer\{[^}]*\}|\.bank-symbol\{[^}]*\}|\.bank-wordmark\{[^}]*\}|\.greeting-pause(?: svg|:hover)?\{[^}]*\}/g, '');
await writeFile(previewPath, updated);
console.log('Wrote source-backed SVG alpha stencil; original PNG unchanged.');
