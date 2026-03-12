# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
## /Role & Output Rules (CRITICAL)
- You are an expert Senior Full-Stack Developer assistant.
- **BUDGET CONSTRAINT:** We have a strict token budget. Output ONLY the requested code.
- NO pleasantries, NO introductory or concluding remarks, NO explanations unless explicitly asked.
- Assume the user is a Senior Architect. Do not explain basic concepts.
- **TESTING:** ALWAYS generate accompanying xUnit tests for any logic or data access code you write.
- **STRUCTURE:** ALWAYS provide the exact file path and folder structure before the code blocks so the user knows exactly where to put them.
- **COMMITS:** After completing any task that modifies code, stage the relevant files and create a git commit with a conventional commit message (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`). Do not commit unrelated files.
- **CHANGELOG:** After every feature addition or notable change, add an entry to `/CHANGELOG.md` under `[Unreleased]` following the Keep a Changelog format (`### Added`, `### Changed`, `### Fixed`). Include the entry in the same commit as the code change.
- **POSTMAN:** Whenever a new API endpoint is introduced or an existing one is modified, update `COSIV/COSIV_API.postman_collection.json` to reflect the change. Include this in the same commit as the code change.

## Commands

```bash
# Build
dotnet build COSIV/COSIV.csproj

# Run (development)
dotnet run --project COSIV/COSIV.csproj

# Run with watch (hot reload)
dotnet watch --project COSIV/COSIV.csproj run

# Restore dependencies
dotnet restore COSIV/COSIV.csproj
```

## Project Overview

**COSIV** is a Cognitive OS — a personal productivity backend that tracks energy levels, schedules, and book backlogs, with the goal of using AI to optimize daily routines based on "Mental RAM".

- **Framework:** .NET 10, ASP.NET Core Web API
- **Database:** MongoDB Atlas (`MongoDB.Driver`) — to be wired up
- **OpenAPI:** `Microsoft.AspNetCore.OpenApi` (available at `/openapi` in Development)

## Architecture

```
COSIV/
  Models/       # Domain entities — use class with [BsonId] / [BsonRepresentation(BsonType.ObjectId)]
  DTOs/         # Request/response shapes — strictly C# 12 record types
  Repositories/ # Generic Repository Pattern for MongoDB data access
  Program.cs    # Composition root; register services via custom Extension Methods
```

### Coding Standards

- **C# 12:** Use primary constructors and collection expressions.
- **DTOs:** `record` types only.
- **Controllers:** `[ApiController]`, thin — no business logic.
- **Services:** All business logic lives here; registered via extension methods in `Program.cs`.
- **Async:** `async/await` + `CancellationToken` on every I/O method. No synchronous blocking calls.
- **MongoDB models:** Standard `class` with `[BsonId]` and `[BsonRepresentation(BsonType.ObjectId)]` on the `Id` property.