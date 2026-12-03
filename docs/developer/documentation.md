# Documentation Maintenance

Keep interface semantics in `docs/design/`, contract ownership and generation
in `docs/contracts/`, and maintainer procedures in `docs/developer/`. Accepted
decisions and requirements remain in `docs/geometer/`. Remove completed plans
after transferring durable details to the relevant interface or decision doc.
Release checks use the [operation transport benchmark baseline](../research/operation-transport-performance.md).

## Source Ownership

Edit authored Markdown for intent; edit TypeSpec for generated structure;
edit the promotion manifest for lifecycle evidence and maturity. Do not edit
generated HTML, schemas or language projections. Inventory-only contracts
remain handwritten until their reviewed migration actually lands.

Documentation styling uses the shared ALX teal palette and local Wavenumber
layout. Geometer retains OFL Cousine, not internally licensed Berkeley Mono,
and long-identifier wrapping. Refresh the vendored stylesheet hash explicitly
in the promotion manifest. Builds must not read a sibling appz checkout.

## Focused Checks

```powershell
npm run generate:docs
npm run check:docs
uv run pytest tests/python/test_contract_promotion_manifest.py -q
git diff --check
```

Run contract freshness when TypeSpec sources or schemas change. No geometry rebuild is
needed for a documentation-only edit. Browser visual checks must cover desktop
and narrow layouts; static link checks alone cannot prove readable rendering.

`check:docs` also enforces the [public-source review boundary](../contracts/public-entrypoints.md).
If it changes, inspect the public interfaces and then explicitly refresh its
lock. Generation never silently approves an API/documentation mismatch.

The link check requires source links in the [examples index](../../examples/README.md)
for top-level browser HTML,
Python `.py`, C++ `.cpp`, and Node `.ts`/`.mjs` example entrypoints. Browser
workers and support modules are not separate demos. If a new demo uses a
different directory or entrypoint convention, extend this registration check.
