# Report history preservation

User requirement: a report leaving the map must remain in that browser’s My reports under a gray Archived section, with Report again to prefill a fresh observation. Apply this to every reporter.

Never delete report ownership tokens from browser storage, or hashed ownership receipts from backend storage, when removing a report. Keep original report rows and observation times. A new report is a separate submission; do not silently reactivate old observations.

Lifetime community activity counts every submission, including unavailable and removed reports, plus each actual user removal once. Superseding or archiving the display alone does not add an event or subtract the original.

Do not infer report ownership from IP/rate-limit hashes, similar text, or a claimed identity. Old deleted ownership keys cannot be reconstructed. Recovered anonymous candidates must remain labeled unverified until the owner identifies them; do not grant edit/remove authority from a match.

Preserve the locked station display and opening zoom. Run scripts/check-station-display.mjs for frontend changes.
