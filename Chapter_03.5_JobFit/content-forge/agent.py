"""Content Forge: create LinkedIn, Instagram and Medium content with a LangChain agent."""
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
from poster import render_poster

ROOT = Path(__file__).resolve().parent
SKILL = ROOT / "skills" / "content-forge" / "SKILL.md"
REFERENCE = SKILL.parent / "references" / "style-examples.md"


class ContentStrategy(BaseModel):
    pattern: Literal["Contrarian practitioner", "Building in public", "Industry reality check"]
    audience: str
    central_argument: str
    primary_emotion: str
    shared_insights: list[str] = Field(min_length=3, max_length=5)


def valid_tags(values):
    if any(not re.fullmatch(r"#[\w]+", tag) for tag in values):
        raise ValueError("Invalid hashtag")
    return values


class LinkedInOutput(BaseModel):
    linkedin_post: str = Field(min_length=80)
    image_headline: str = Field(min_length=3)
    image_prompt: str = Field(min_length=80, description="1080 × 1080 square image prompt with exact headline")
    alternative_hooks: list[str] = Field(min_length=2, max_length=2)
    first_comment: str = Field(min_length=10)
    hashtags: list[str] = Field(max_length=7)

    @field_validator("hashtags")
    @classmethod
    def validate_tags(cls, values):
        return valid_tags(values)


class VisualPoint(BaseModel):
    label: str = Field(min_length=1, max_length=38)
    detail: str = Field(min_length=1, max_length=105)


class InstagramOutput(BaseModel):
    headline: str = Field(min_length=3, max_length=72)
    subtitle: str = Field(min_length=3, max_length=110)
    points: list[VisualPoint] = Field(min_length=3, max_length=3)
    takeaway: str = Field(min_length=3, max_length=110)
    accent: Literal["green", "red"]
    image_prompt: str = Field(min_length=80, description="1080 × 1920, 9:16 prompt containing exact poster text")
    caption: str = Field(min_length=30)
    hashtags: list[str] = Field(max_length=5)

    @field_validator("hashtags")
    @classmethod
    def validate_tags(cls, values):
        return valid_tags(values)


class MediumOutput(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    subtitle: str = Field(min_length=3, max_length=160)
    article_markdown: str = Field(min_length=500, description="Complete 650–1000 word article body, H2/H3 sections, no duplicate title")
    seo_title: str = Field(min_length=3, max_length=70)
    seo_description: str = Field(min_length=3, max_length=160)
    tags: list[str] = Field(min_length=3, max_length=5)
    cover_prompt: str = Field(min_length=80, description="Standalone 16:9 article cover image prompt")


class ForgeOutput(BaseModel):
    strategy: ContentStrategy
    linkedin: LinkedInOutput
    instagram: InstagramOutput
    medium: MediumOutput
    needs_review: list[str]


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
        response_format=ToolStrategy(ForgeOutput),
    )


def editorial_checks(result: ForgeOutput) -> list[str]:
    """Formatting checks only; not external fact verification."""
    issues = list(result.needs_review)
    li, ig, md = result.linkedin, result.instagram, result.medium
    for name, body, low, high in [("LinkedIn", li.linkedin_post, 150, 300), ("Instagram", ig.caption, 60, 150), ("Medium", md.article_markdown, 650, 1000)]:
        count = len([w for w in body.split() if not w.startswith("#")])
        if not low <= count <= high:
            issues.append(f"{name}: {count} words; target {low}–{high}.")
    if li.image_headline.casefold() not in li.image_prompt.casefold():
        issues.append("LinkedIn image prompt is missing its exact headline.")
    for value in [ig.headline, ig.subtitle, ig.takeaway, *[v for p in ig.points for v in (p.label, p.detail)]]:
        if value.casefold() not in ig.image_prompt.casefold():
            issues.append("Instagram prompt is missing exact poster text: " + value)
    for name, body, tags in [("LinkedIn", li.linkedin_post, li.hashtags), ("Instagram", ig.caption, ig.hashtags)]:
        if set(re.findall(r"(?<!\w)#[\w]+", body)) != set(tags):
            issues.append(f"{name} hashtags differ from structured tags.")
        if len(set(tags)) != len(tags):
            issues.append(f"{name} duplicate hashtags.")
    if len({h.strip().casefold() for h in li.alternative_hooks}) != 2:
        issues.append("LinkedIn alternative hooks duplicated.")
    if not re.search(r"^##\s+", md.article_markdown, re.M):
        issues.append("Medium article missing H2 headings.")
    if any(tag.startswith("#") for tag in md.tags):
        issues.append("Medium tags should omit #.")
    return list(dict.fromkeys(issues))


def medium_markdown(result: ForgeOutput) -> str:
    m = result.medium
    return f"# {m.title}\n\n*{m.subtitle}*\n\n{m.article_markdown}\n"


def to_markdown(topic: str, result: ForgeOutput) -> str:
    s, li, ig, m = result.strategy, result.linkedin, result.instagram, result.medium
    notes = "\n".join(f"- {n}" for n in editorial_checks(result)) or "- No specific formatting issues found; human factual review remains necessary."
    insights = "\n".join(f"- {v}" for v in s.shared_insights)
    points = "\n".join(f"- **{p.label}:** {p.detail}" for p in ig.points)
    hooks = "\n".join(f"{i}. {h}" for i, h in enumerate(li.alternative_hooks, 1))
    return f"""# Content Forge: {topic}

## Shared strategy
- Pattern: {s.pattern}
- Audience: {s.audience}
- Argument: {s.central_argument}
- Emotion: {s.primary_emotion}

{insights}

## LinkedIn

{li.linkedin_post}

### Image headline
{li.image_headline}

### Image prompt (1:1)
{li.image_prompt}

### Alternate hooks
{hooks}

### First comment
{li.first_comment}

## Instagram

### Poster (9:16)
**{ig.headline}**

{ig.subtitle}

{points}

**{ig.takeaway}**

### Image prompt
{ig.image_prompt}

### Caption
{ig.caption}

## Medium

### {m.title}
*{m.subtitle}*

{m.article_markdown}

### Publishing metadata
- SEO title: {m.seo_title}
- Description: {m.seo_description}
- Tags: {', '.join(m.tags)}

### Cover image prompt (16:9)
{m.cover_prompt}

## Review notes
{notes}

Draft only. No automatic publishing or external fact-checking.
"""


def save_output(topic: str, result: ForgeOutput, output_dir: Path) -> Path:
    slug = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")[:65] or "content"
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    folder = output_dir / f"{stamp}-{slug}-{uuid4().hex[:6]}"
    folder.mkdir(parents=True, exist_ok=False)
    for name in ("linkedin", "instagram", "medium"):
        (folder / name).mkdir()
    li, ig, m = result.linkedin, result.instagram, result.medium
    files = {
        "content.md": to_markdown(topic, result),
        "content.json": json.dumps({"topic": topic, **result.model_dump(), "review_notes": editorial_checks(result)}, ensure_ascii=False, indent=2),
        "linkedin/post.txt": li.linkedin_post,
        "linkedin/image-prompt.txt": li.image_prompt,
        "linkedin/hooks.txt": "\n".join(li.alternative_hooks),
        "linkedin/first-comment.txt": li.first_comment,
        "instagram/caption.txt": ig.caption,
        "instagram/image-prompt.txt": ig.image_prompt,
        "medium/article.md": medium_markdown(result),
        "medium/metadata.json": json.dumps({k: getattr(m, k) for k in ("seo_title", "seo_description", "tags")}, ensure_ascii=False, indent=2),
        "medium/cover-prompt.txt": m.cover_prompt,
    }
    for path, content in files.items():
        (folder / path).write_text(content + "\n", encoding="utf-8")
    render_poster(ig, folder / "instagram/poster-1080x1920.png")
    return folder


def main() -> int:
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("topic", nargs="?", help="Content topic; prompted if omitted")
    parser.add_argument("--context", default="", help="Real observations, opinions, facts or source excerpts")
    parser.add_argument("--context-file", type=Path, help="Optional text/Markdown supporting material")
    parser.add_argument("--tone", default="bold", choices=["bold", "balanced", "educational"])
    parser.add_argument("--pattern", default="auto", choices=["auto", "contrarian", "building", "reality-check"])
    parser.add_argument("--provider", choices=["groq", "ollama"], default=os.getenv("LLM_PROVIDER", "groq"))
    parser.add_argument("--output-dir", type=Path, default=ROOT / "outputs")
    args = parser.parse_args()
    try:
        topic = (args.topic if args.topic is not None else input("Enter content topic: ")).strip()
        if not topic:
            parser.error("Topic cannot be empty.")
        context = args.context
        if args.context_file:
            context += "\n" + args.context_file.read_text(encoding="utf-8")
        if len(context) > 30000:
            raise ValueError("Supporting context exceeds 30,000 characters. Please shorten it.")
        payload = {"topic": topic, "tone": args.tone, "pattern_preference": args.pattern, "supporting_context": context}
        agent = build_agent(args.provider)
        response = agent.invoke({"messages": [{"role": "user", "content": json.dumps(payload, ensure_ascii=False)}]}, config={"recursion_limit": 24})
        result = response.get("structured_response")
        if not isinstance(result, ForgeOutput):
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
