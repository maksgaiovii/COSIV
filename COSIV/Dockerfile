# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore dependencies first (layer cache)
COPY COSIV.csproj ./
RUN dotnet restore

# Build & publish
COPY . ./
RUN dotnet publish COSIV.csproj -c Release -o /app/publish --no-restore

# ── Stage 2: runtime ──────────────────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

EXPOSE 8080

COPY --from=build /app/publish ./

ENTRYPOINT ["dotnet", "COSIV.dll"]
