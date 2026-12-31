# VerifyScript contracts

The JSDoc comments of some functions in `archify/renderers/shared` contain contracts: `@requires`
states what a function needs, and `@ensures` states what it guarantees. VerifyScript proves them for
all inputs.

Install the dependencies without lifecycle scripts, then run the check:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm verify
```

Expected result: `128 verified, 0 diagnostics`.

The contracts cover the geometry of connectors, labels and ports, route quality and crossings, the
style of connectors and change marks, the size of readable text, the scanning of SVG and HTML tags
and style sheets, escaping, Windows names, file identities and repository addresses. A `@requires` or
a clause that is narrower than the documentation names a known limit of the function.

`verifyscript.test.mjs` states properties of more functions and checks them with inputs that
VerifyScript generates:

```sh
node --test verifyscript.test.mjs
```

This branch is a modified copy of Archify. Each changed source file says so in its first line. The
`package.json`, the lockfile and `pnpm-workspace.yaml` are changed too: they add VerifyScript.
