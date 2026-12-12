# Hako Workspace

Static portfolio, served from the main branch's /docs folder with GitHub Pages.

- No build step, API keys, analytics scripts or server costs.
- Three persistent color skins, responsive CSS, reduced-motion support.
- Public GitHub REST API (browser requests, session cache, graceful failure).
- Contribution image uses the existing daily GitHub Actions generator.
- Primary-language distribution counts public non-fork repositories, not bytes.
- The profile README remains unchanged until the public Pages URL is enabled.

Local preview: from the repository root, run python3 -m http.server 8000 --directory docs, then open http://localhost:8000.

To deploy: Settings > Pages > Deploy from a branch > main > /docs > Save.
