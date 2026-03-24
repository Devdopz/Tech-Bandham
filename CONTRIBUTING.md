# Contributing to TechBandham

Thanks for your interest in contributing.

## Before You Start

- Read the [Code of Conduct](CODE_OF_CONDUCT.md)
- Search existing issues and pull requests first
- Open a discussion or issue for large changes before implementation

## Local Setup

1. Fork the repository
2. Clone your fork
3. Install dependencies:
   - `npm install`
   - `npm install --prefix backend`
   - `npm install --prefix frontend`
4. Copy environment examples:
   - `backend/.env.example` -> `backend/.env`
   - `frontend/.env.example` -> `frontend/.env.local`
5. Start locally:
   - `npm run dev`

## Development Guidelines

- Keep changes focused and small when possible
- Prefer clear naming over clever abstractions
- Update documentation for behavior or setup changes
- Do not commit secrets, tokens, or private keys
- Keep UI accessible and mobile-friendly

## Pull Request Checklist

- Run `npm run lint`
- Run `npm run build`
- Confirm Docker still starts if your changes affect runtime or config
- Add or update docs when needed
- Describe the problem and solution clearly in the PR

## Commit Style

You do not need a strict commit convention, but concise and descriptive commit
messages are preferred. Example:

- `feat: add profile detail improvements`
- `fix: prevent duplicate likes`
- `docs: expand docker setup guide`

## Reporting Security Issues

Please do not open public issues for vulnerabilities. Follow
[SECURITY.md](SECURITY.md) instead.
