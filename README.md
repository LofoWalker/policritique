# Policritique

For each French political party: the themes of its programme, the themes of its votes in the Assemblée nationale, and the final criminal convictions of its current members.

Status: beta. Votes come from the Assemblée nationale open data. Programmes and convictions are collected with AI and are still being reviewed.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # static export to out/
```

Node 24 is required.

## Data

| Folder | Content | Produced by |
| --- | --- | --- |
| `data/generated/votes/` | votes per party | `npm run pipeline` (see `pipeline/README.md`) |
| `data/generated/programs/` | programme measures per theme | `npm run programs:build` |
| `data/generated/convictions/` | published convictions | `npm run convictions` |
| `data/curated/` | reviewed inputs: programme measures, conviction proposals | humans and the `data-analyst` agent |

A GitHub Action fetches new votes every night and opens a pull request. Nothing is published before a human merges it.

## Rules the data follows

- A conviction is counted only when it is final, and backed by a court decision or two independent media sources.
- A person is counted in the party they belong to today.
- Decisions before 2002 are out of scope.

## Deploy

The `CI` workflow builds the site on every push to `main` and uploads `out/` by FTP to the host.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report a factual error with the [issue form](https://github.com/LofoWalker/policritique/issues/new?template=factual-error.yml).

## License

- Code: [AGPL-3.0](LICENSE).
- Data in `data/`: [ODbL 1.0](DATA_LICENSE.md).
