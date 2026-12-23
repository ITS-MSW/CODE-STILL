# Charts come from bklit, vendored

The library needs many chart types (trends, comparisons, parts of a whole, heatmaps) with smooth animation and theme-driven colors. Writing them is a project of its own.

We use **bklit ui** (MIT, visx-style primitives on d3 and Motion), the same library behind the catalog style we follow. Its files are installed from the shadcn registry into `components/charts/` and kept close to upstream, so updates can be merged. All colors come from `--chart-*` and `--legend-*` tokens.

Because the code is vendored, we don't hold it to every lint rule we apply to our own code. `.oxlintrc.json` relaxes a short list of React rules for `components/charts/**` only.
