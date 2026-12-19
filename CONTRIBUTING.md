# Contributing

## Report an error

Use the [factual error form](https://github.com/LofoWalker/policritique/issues/new?template=factual-error.yml). Add a source: a court decision, an official page, or a press article.

## Propose a change

1. Fork the repository and create a branch.
2. Run `npm run lint` and `npm run build`. Both must pass.
3. Open a pull request. Every pull request needs the maintainer's approval before merge.

## Data changes

- Never edit `data/generated/` by hand: change the input in `data/curated/` or `pipeline/overrides/`, then run the pipeline.
- A conviction moves to `final` only with a source that proves no appeal is left.
- One pull request per party or per data type keeps the review readable.
