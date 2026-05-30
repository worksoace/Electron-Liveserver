# Publishing to the Visual Studio Marketplace

## Prerequisites

1. **Microsoft account** — sign in at [Visual Studio Marketplace Publisher Management](https://marketplace.visualstudio.com/manage)
2. **Create a publisher** — use ID `electron-live-server` (must match `publisher` in `package.json`)
3. **Azure DevOps PAT** — create at [Azure DevOps Tokens](https://dev.azure.com/) with **Marketplace > Publish** scope

## One-time setup

```powershell
# Set your Personal Access Token (do not commit this)
$env:VSCE_PAT = "your-azure-devops-pat-here"
```

Optional — store publisher login locally:

```powershell
npx vsce login electron-live-server
```

## Publish

From the extension root:

```powershell
npm run compile
npm run lint
npm test
npm run publish
```

This runs `vsce publish --no-dependencies`, which:

1. Executes `vscode:prepublish` (compile)
2. Packages the extension
3. Uploads to the Visual Studio Marketplace

## Package only (no upload)

```powershell
npm run package
```

Output: `electron-live-server-0.1.0.vsix`

Install locally via **Extensions → ... → Install from VSIX**.

## After publishing

- Extension URL: `https://marketplace.visualstudio.com/items?itemName=electron-live-server.electron-live-server`
- Update `CHANGELOG.md` and bump `version` in `package.json` for each release

## Troubleshooting

| Error | Fix |
|-------|-----|
| `Personal Access Token verification has failed` | Create a new PAT with Marketplace Publish scope and set `VSCE_PAT` |
| `Publisher 'X' not found` | Create the publisher ID in Marketplace management |
| `SVGs can't be used as icons` | Use `resources/icon.png` (128×128) |
| `Extension name already exists` | Change `name` or use your own publisher ID |
