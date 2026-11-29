"""Generate LinkedIn content using a reusable skill and a LangChain agent."""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4

from dotenv import load_dotenv
from pydantic import BaseModel, Field, field_validator

ROOT = Path(__file__).resolve().parent
SKILL = ROOT / "skills" / "linkedin-content" / "SKILL.md"
REFERENCE = SKILL.parent / "references" / "style-examples.md"


class ContentStrategy(BaseModel):
    pattern: Literal["Contrarian practitioner", "Building in public", "Industry reality check"]
    audience: str
    central_argument: str
    primary_emotion: str


class PostOutput(BaseModel):
    strategy: ContentStrategy
    linkedin_post: str = Field(min_length=80, description="Full plain-text post, including hashtags at the end.")
    image_headline: str = Field(min_length=3)
    image_prompt: str = Field(min_length=80, description="Standalone image generation prompt; include exact headline.")
    alternative_hooks: list[str] = Field(min_length=2, max_length=2)
    first_comment: str = Field(min_length=10)
    hashtags: list[str] = Field(max_length=7)
    needs_review: list[str] = Field(description="Any factual uncertainties or assumptions. Empty only if no specific issues were identified.")

    @field_validator("hashtags")
    @classmethod
    def validate_hashtags(cls, values: list[str]) -> list[str]:
        if any(not re.fullmatch(r"#[\w]+", tag) for tag in values):
            raise ValueError("Hashtags must start with # and contain no spaces or punctuation")
        return values


def read_reference() -> str:
    return REFERENCE.read_text(encoding="utf-8")


def build_agent(provider: str):
    # Import AI libraries only when generating; offline self-tests need no LLM.
    from langchain.agents import create_agent
    from langchain.agents.structured_output import ToolStrategy
    from langchain_core.tools import tool

    @tool
    def read_style_reference() -> str:
        """Read the author's local storytelling and visual style examples."""
        return read_reference()

    if provider == "groq":
        from langchain_groq import ChatGroq
        if not os.getenv("GROQ_API_KEY", "").strip():
            raise ValueError("Set GROQ_API_KEY in .env or use --provider ollama.")
        model = ChatGroq(model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"), temperature=0.5)
    elif provider == "ollama":
        from langchain_ollama import ChatOllama
        model = ChatOllama(
            model=os.getenv("OLLAMA_MODEL", "qwen3:8b"),
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
            temperature=0.5,
        )
    else:
        raise ValueError(f"Unsupported provider: {provider}")

    return create_agent(
        model=model,
        tools=[read_style_reference],
        system_prompt=SKILL.read_text(encoding="utf-8"),
        response_format=ToolStrategy(PostOutput),
    )


def editorial_checks(result: PostOutput) -> list[str]:
    """Deterministic formatting checks, not factual verification."""
    issues = list(result.needs_review)
    words = [w for w in result.linkedin_post.split() if not w.startswith("#")]
    if not 150 <= len(words) <= 300:
        issues.append(f"Post has {len(words)} words; target is 150–300 (editorial guidance).")
    if result.image_headline.casefold() not in result.image_prompt.casefold():
        issues.append("Image prompt does not contain the exact headline; review before generation.")
    if len({h.strip().casefold() for h in result.alternative_hooks}) != 2:
        issues.append("Alternative hooks are too similar or duplicated.")
    post_tags = set(re.findall(r"(?<!\w)#[\w]+", result.linkedin_post))
    if post_tags != set(result.hashtags):
        issues.append("Hashtags in the post and structured list differ.")
    if len(result.hashtags) != len(set(result.hashtags)):
        issues.append("Duplicate hashtags found.")
    return list(dict.fromkeys(issues))


def to_markdown(topic: str, result: PostOutput) -> str:
    s = result.strategy
    notes = "\n".join(f"- {note}" for note in editorial_checks(result)) or "- No specific issues identified by the editorial checks. External facts still require human review."
    hooks = "\n".join(f"{i}. {hook}" for i, hook in enumerate(result.alternative_hooks, 1))
    return f"""# {topic}

## Content strategy
- Pattern: {s.pattern}
- Audience: {s.audience}
- Central argument: {s.central_argument}
- Primary emotion: {s.primary_emotion}

## LinkedIn post

{result.linkedin_post}

## Image headline

{result.image_headline}

## Image generation prompt

{result.image_prompt}

## Alternative hooks

{hooks}

## First comment

{result.first_comment}

## Hashtags

{' '.join(result.hashtags)}

## Review notes

{notes}

Draft only. No automatic publishing or external fact-checking.
"""


def save_output(topic: str, result: PostOutput, output_dir: Path) -> Path:
    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")[:65] or "post"
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    folder = output_dir / f"{stamp}-{slug}-{uuid4().hex[:6]}"
    folder.mkdir(parents=True, exist_ok=False)
    (folder / "post.md").write_text(to_markdown(topic, result), encoding="utf-8")
    (folder / "linkedin-post.txt").write_text(result.linkedin_post + "\n", encoding="utf-8")
    (folder / "image-prompt.txt").write_text(result.image_prompt + "\n", encoding="utf-8")
    (folder / "post.json").write_text(json.dumps({"topic": topic, **result.model_dump(), "review_notes": editorial_checks(result)}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return folder


def main() -> int:
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("topic", nargs="?", help="LinkedIn post topic; prompted if omitted")
    parser.add_argument("--context", default="", help="Real observations, opinions, facts or source excerpts")
    parser.add_argument("--context-file", type=Path, help="Optional text/Markdown supporting material")
    parser.add_argument("--tone", default="bold", choices=["bold", "balanced", "educational"])
    parser.add_argument("--pattern", default="auto", choices=["auto", "contrarian", "building", "reality-check"])
    parser.add_argument("--provider", choices=["groq", "ollama"], default=os.getenv("LLM_PROVIDER", "groq"))
    parser.add_argument("--output-dir", type=Path, default=ROOT / "outputs")
    args = parser.parse_args()
    try:
        topic = (args.topic if args.topic is not None else input("Enter LinkedIn topic: ")).strip()
        if not topic:
            parser.error("Topic cannot be empty.")
        context = args.context
        if args.context_file:
            context += "\n" + args.context_file.read_text(encoding="utf-8")
        if len(context) > 30000:
            raise ValueError("Supporting context exceeds 30,000 characters. Please shorten it.")
        payload = {"topic": topic, "tone": args.tone, "pattern_preference": args.pattern, "supporting_context": context}
        agent = build_agent(args.provider)
        response = agent.invoke({"messages": [{"role": "user", "content": json.dumps(payload, ensure_ascii=False)}]}, config={"recursion_limit": 16})
        result = response.get("structured_response")
        if not isinstance(result, PostOutput):
            raise RuntimeError("The model did not return the required structured content.")
        folder = save_output(topic, result, args.output_dir)
        print(to_markdown(topic, result))
        print(f"\nSaved to: {folder.resolve()}")
        return 0
    except (EOFError, KeyboardInterrupt):
        print("\nCancelled.", file=sys.stderr)
        return 1
    except Exception as exc:
        # Avoid printing raw provider errors, which may contain request details.
        print(f"Generation failed ({type(exc).__name__}). Check configuration, model tool support, dependencies and provider availability.", file=sys.stderr)
        if isinstance(exc, (ValueError, FileNotFoundError)):
            # Keep messages generic for provider-side exceptions; useful setup hints are below.
            print("Check .env, your input files and context length.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
