# Content Forge V2.0

One topic, three platform-specific drafts, one shared content strategy. A Python LangChain agent reads a reusable skill and reference examples, returns a Pydantic structured package, performs deterministic editorial checks, and renders an Instagram PNG locally with Pillow. This is an upgrade from LinkedIn Content Engine V1.

## Setup

```bash
cd content-forge
uv sync --python 3.12
cp .env.example .env
```

Set `GROQ_API_KEY` in `.env` for Groq, or use Ollama instead. Do not commit `.env`. On Windows, use `Copy-Item .env.example .env` in PowerShell.

```bash
uv run agent.py
uv run agent.py "Should QA engineers learn LangChain or LangGraph in 2027?" --tone bold
uv run agent.py "AI-powered Playwright failure analysis" --context "Use a hypothetical scenario with Jenkins and Jira."
uv run agent.py "My product launch" --context-file facts.md --pattern building
```

Options: `--tone bold|balanced|educational`, `--pattern auto|contrarian|building|reality-check`, `--context`, `--context-file`, `--provider groq|ollama`, `--output-dir`.

### Fully local inference

Install and start Ollama, download a tool-capable model and run:

```bash
ollama pull qwen3:8b
uv run agent.py "QA agents" --provider ollama
```

You can configure `OLLAMA_MODEL` and `OLLAMA_BASE_URL` in `.env`. A larger tool-capable model may follow the long structured output more reliably than an 8B model. With Groq, the topic and supporting material are sent to the cloud provider; with local Ollama and downloaded dependencies/model the pipeline can run offline. No source browsing, external image API, or publishing credentials are included. Model availability and live API behavior have not been tested.

## Files created per topic

```text
outputs/<timestamp>-<topic>-<id>/
  content.md
  content.json
  linkedin/
    post.txt
    image-prompt.txt
    hooks.txt
    first-comment.txt
  instagram/
    poster-1080x1920.png
    image-prompt.txt
    caption.txt
  medium/
    article.md
    metadata.json
    cover-prompt.txt
```

The Instagram image is a real 1080 × 1920 PNG rendered from the AI's poster copy with a cream background, three insight cards, safe margins and one accent. The image prompt offers a more creative generative-art alternative; the renderer does not implement arbitrary image-prompt illustrations. LinkedIn and Medium have prompts only. Medium's Markdown is a draft for review and manual publishing, with separate metadata.

## Reuse the skill in Claude Code or another skill-compatible agent

Copy `skills/content-forge/` into `.claude/skills/content-forge/` for Claude Code, or the appropriate skill directory of your chosen agent. Ask: `Use content-forge for the topic: QA agents in 2027. Tone: bold.` A generic skill-compatible agent may return only text unless it has a renderer/image tool. To generate the PNG with the bundled Python code, use the CLI above.

## Customize

- `skills/content-forge/SKILL.md`: cross-platform instructions and factual guardrails.
- `skills/content-forge/references/style-examples.md`: V1 writing examples, not evidence for new claims.
- `poster.py`: local design, palette, typography and margins.
- `agent.py`: schema, LLM providers, checks, file export.

Original three LinkedIn image attachments were not available, so visual identity remains provisional. All generated content is a draft; no automatic publishing or independent fact-checking. Formatting checks are advisory. Review factual claims, generated code, sources, and text placement before sharing. The CLI makes one agent invocation per topic, with structured-output retries managed by LangChain; it is not a multi-agent workflow.

## Offline checks

```bash
uv run python -m unittest discover -s tests -v
```

These tests use fixture content, not a live model. They verify schema, checks, export layout and actual image dimensions.
