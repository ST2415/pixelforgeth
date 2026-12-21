# Security Policy

## Reporting a vulnerability

Please do **not** open a public issue for security problems.

Report them privately through GitHub Security Advisories ("Report a vulnerability" on the
repository's Security tab) with:

- a short description of the issue and its impact,
- steps to reproduce (browser, OS, sample file if relevant),
- any suggested fix.

You can expect an initial acknowledgement within a few days. Please allow time for a fix
and coordinated disclosure before publishing details.

## Scope

PixelForgeth runs entirely in the browser. The main areas of interest are:

- cross-site scripting or code injection through file names, metadata, or processed content,
- unexpected network requests or data leaving the device,
- dependency vulnerabilities in bundled engines (`@ffmpeg/core`, `pdfjs-dist`, `mediabunny`,
  `pdf-lib`, `jszip`, Next.js),
- security headers and build/deployment configuration.

Issues that only affect the reporter's own tab (for example, intentionally huge files
crashing the page) are considered low severity, but reports with clear reproduction steps
are still welcome.
