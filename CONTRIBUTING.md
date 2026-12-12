# Contributing to Dear ImReact

Thanks for helping build Dear ImReact. Bug reports, ideas, docs fixes and code are all welcome.

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug:** [open an issue](https://github.com/Patrick-W-McMahon/dear-imreact/issues/new) with the steps to reproduce it, what you expected, and your React and browser versions. A small code sample or a screen recording helps a lot.
- **Suggest a feature or widget:** open an issue that describes the problem it solves and how you'd like the API to look.
- **Send a pull request:** for anything bigger than a small fix, open an issue first so we can agree on the approach.

## Getting set up

You need Node.js 20 or newer and npm.

```sh
git clone https://github.com/Patrick-W-McMahon/dear-imreact.git
cd dear-imreact
npm install
npm run demo        # live demo with hot reload
npm test            # unit tests
npm run typecheck   # TypeScript checks
npm run build       # build the package into dist/
```

## Pull request checklist

- [ ] `npm test`, `npm run typecheck` and `npm run build` pass.
- [ ] New behavior has tests. Bug fixes include a test that fails without the fix.
- [ ] Public API changes are reflected in the README and the demo.
- [ ] The change works with pointer, touch and keyboard, and keeps the ARIA roles correct.
- [ ] The change is SSR safe: nothing touches `window` or `document` during render.
- [ ] The PR description says what changed for users (before and after) and why.

## Naming conventions

We follow the usual React and JavaScript conventions so the library feels familiar.

| Thing | Convention | Example |
| ----- | ---------- | ------- |
| React components | PascalCase | `DockArea`, `TreeMenu` |
| Component files | PascalCase, named after the component | `DockArea.tsx` |
| Hooks | camelCase starting with `use` | `useDockLayout`, `usePanel` |
| Functions and variables | camelCase, verbs for functions | `movePanel`, `parseLayout` |
| Constants | UPPER_SNAKE_CASE for true constants | `DEFAULT_DOCK_RATIO` |
| Types and interfaces | PascalCase, no `I` prefix | `DockLayout`, `PanelDefinition` |
| Props types | component name + `Props` | `DockAreaProps` |
| Event props | `on` + event, in the present tense | `onLayoutChange` |
| Boolean props and fields | `is`, `has`, `can` or a plain adjective | `closable`, `isFloating` |
| Other source files | camelCase | `hitTest.ts`, `serialize.ts` |
| CSS classes | kebab-case with the `imr-` prefix | `imr-tabbar`, `imr-window` |
| CSS variables | kebab-case with the `--imr-` prefix | `--imr-tab-active-accent` |
| Data attributes | kebab-case with the `data-imr-` prefix | `data-imr-group` |
| Test files | source name + `.test.ts(x)` | `model.test.ts` |

## Code style

- Write TypeScript with `strict` on. Avoid `any`; prefer precise types.
- Keep layout logic pure. Functions in `model.ts` never mutate their input and always return a normalized layout.
- Keep the layout serializable. Layouts are plain JSON, so no functions, elements or class instances in them.
- Prefer small, focused components and hooks. Put browser-only work in effects, not in render.
- Use CSS variables for colors and sizes so themes can override them.
- Comment the why, not the what.

## Commit messages

Write short, imperative commit subjects, for example `Fix tab drop index when dragging right`. Add a body when the reason for a change isn't obvious.

## License

Dear ImReact is licensed under the [Apache License 2.0](LICENSE). By contributing, you agree that your contributions are licensed under the same license.
