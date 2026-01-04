# Changelog

All notable changes to MyLLM will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-01-05

### Added
- Multi-provider support: OpenAI, OpenRouter, Gemini, Claude, NVIDIA NIM, ElectronHub
- Real-time streaming responses via SSE
- Conversation management with local persistence
- Secure API key storage with expo-secure-store
- Model selection with smart provider grouping
- Delete/retry messages with long-press action menu
- Enhanced error handling with detailed error messages
- Premium dark theme UI
- Copy message to clipboard
- Message action menu (copy, delete, retry)

### Technical
- React Native with Expo SDK 54
- Zustand state management
- AsyncStorage for conversation persistence
- TypeScript throughout

---

[Unreleased]: https://github.com/SegFault03/MyLLM/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/SegFault03/MyLLM/releases/tag/v1.0.0
