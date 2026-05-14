# Contributing to TruthProbe MCP

Thanks for your interest! Here's how to help.

## Reporting Issues

- **Bug?** Use the [Bug Report](https://github.com/LuisHF1998/truthprobe-mcp/issues/new?template=bug_report.md) template
- **False positive?** Use the [False Positive](https://github.com/LuisHF1998/truthprobe-mcp/issues/new?template=false_positive.md) template
- **Idea?** Use the [Feature Request](https://github.com/LuisHF1998/truthprobe-mcp/issues/new?template=feature_request.md) template

## Development

```bash
git clone https://github.com/LuisHF1998/truthprobe-mcp.git
cd truthprobe-mcp
npm install
npm run dev
```

### Project structure

```
src/
├── index.ts      # MCP server entry, tool handlers, background loops
├── audit.ts      # Multi-signal model detection engine
├── storage.ts    # Local data persistence (~/.truthprobe/)
└── config.ts     # Environment detection, provider config
```

### Running locally

```bash
npm run dev
```

This starts the MCP server via `tsx`. You can test it with any MCP client or by piping stdio.

### Building

```bash
npm run build    # tsc → dist/
```

## Pull Requests

1. Fork the repo
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Make your changes
4. Run `npm run build` to verify
5. Commit with a clear message
6. Open a PR

Keep PRs focused — one feature or fix per PR.

## Code Style

- TypeScript strict mode
- No comments unless the "why" is non-obvious
- Prefer simple over clever

## Community

- [Discussions](https://github.com/LuisHF1998/truthprobe-mcp/discussions) for questions and ideas
- [Issues](https://github.com/LuisHF1998/truthprobe-mcp/issues) for bugs and feature requests

## License

By contributing, you agree that your contributions will be licensed under MIT.
