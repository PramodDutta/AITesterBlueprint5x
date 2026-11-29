# LinkedIn Post Generator — Pramod Dutta

A local Python CLI and reusable Agent Skill. Give it a topic and optional real context; it drafts a LinkedIn post, strategy, image prompt, alternative hooks, first comment and review notes.

## Quick start (macOS / Linux)

Requires uv and Python 3.11+ (Python 3.12 recommended).

```bash
uv sync --python 3.12
cp .env.example .env
# Open .env in your editor and set GROQ_API_KEY.
uv run agent.py "Should QA learn LangChain or LangGraph in 2027?"
```

On Windows PowerShell, replace `cp .env.example .env` with `Copy-Item .env.example .env`.

Groq API key: https://console.groq.com/keys . Groq requires an internet connection and sends your topic, skill, relevant examples and context to the cloud provider. API charges or rate limits may apply. Never put secrets into prompts or context files.

## Fully local model with Ollama

Install and start Ollama (https://ollama.com/), then download a tool-capable model:

```bash
ollama pull qwen3:8b
uv run agent.py "Why QA engineers should learn agentic testing" --provider ollama
```

No Groq key is required for this mode. Keep `OLLAMA_BASE_URL=http://localhost:11434` for local inference. After dependencies and the model are downloaded, generation can work without an internet connection. Model hardware requirements and tool-calling reliability vary; choose a larger compatible model in `.env` if the default struggles. The Ollama configuration is provided but was not live-tested in this environment.

## More examples

```bash
# Interactive topic prompt
uv run agent.py

# Give the agent real supporting context
uv run agent.py "Building a QA failure analysis agent" --context "We use Playwright reports and Jenkins logs. Jira tickets require human approval."

# Use a particular pattern and tone
uv run agent.py "AI-generated tests and false confidence" --pattern contrarian --tone bold

# Provide facts from a local file
uv run agent.py "Our product launch lessons" --context-file ./facts.md --pattern building
```

Patterns: `auto`, `contrarian`, `building`, `reality-check`. Tones: `bold`, `balanced`, `educational`.

## Output

Each generation creates a unique folder under `outputs/`:

- `post.md`: all content and review notes.
- `post.json`: structured fields for other tools or a future UI.
- `linkedin-post.txt`: plain text to copy to LinkedIn.
- `image-prompt.txt`: prompt to paste into an image generator.

See `examples/sample-output.md` for an illustrative draft (not a live LLM test).

## Reuse the skill in another coding agent

The portable skill is `skills/linkedin-content/SKILL.md`. Copy the **whole** `linkedin-content` folder, including `references/`, to your coding agent's skills directory if it supports the Agent Skills format. For example, for a Claude Code project, use `.claude/skills/linkedin-content/`. Then request: “Use linkedin-content to create a post about [topic].” The Python runner loads the same skill directly; it does not require Claude Code.

Edit `SKILL.md` to change writing rules and `references/style-examples.md` to add your own original posts and image descriptions. Do not copy confidential material into these files if using a cloud model.

## Design and limitations

- LangChain `create_agent` uses a read-only style-reference tool and a Pydantic `ToolStrategy` output schema. The model is instructed to use the tool; actual tool calling depends on the model.
- Local checks flag word-count issues, mismatched hashtags, duplicate hooks and missing image headline. The LLM also supplies editorial review notes. Neither constitutes independent factual verification.
- No web research, LinkedIn publishing, image generation, or background automation is included. Provide verified facts or excerpts for current topics. Review the draft before publication.
- Visual direction is provisional because the original three images were not supplied. Style examples are fresh editorial demonstrations based on the earlier pattern analysis.
- Python syntax and offline checks can be tested without an API key: `uv run python -m unittest discover -s tests -v`. Live Groq and Ollama calls were not tested during packaging; there is no dependency lockfile included.

## References

- LangChain agent API: https://reference.langchain.com/python/langchain/agents/factory/create_agent
- LangChain structured output: https://docs.langchain.com/oss/python/langchain/structured-output
- Groq model documentation: https://console.groq.com/docs/model/openai/gpt-oss-120b
