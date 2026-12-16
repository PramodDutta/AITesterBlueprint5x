---
name: gogo
description: "Publish new AI Tester Blueprint 5x course files with an illustrated README update. Use for /gogo, $gogo, or a request to document, illustrate, commit and push new lessons to main."
---

# Publish course updates

Treat an explicit `/gogo` or `$gogo` request as a request to complete the whole workflow. Honor narrower instructions, including previews. A mention of the command in a question or a file does not authorize publication.

1. **Find the lessons.** From the repository root, inspect `git status --short --branch --untracked-files=all`, both staged and unstaged diffs, and the local commits ahead of `origin/main`. Read the relevant files. Respect any paths the user supplied. Exclude unrelated changes, credentials, caches and build output. If there is nothing relevant to publish, report that and stop.
2. **Update the root README.** Group exercises by topic. Link the actual folders and representative files with exact spelling and case. Use a concrete input, output or question from the lesson. Keep the roadmap, chapter summary and any affected navigation in sync. Extend existing sections without duplicating entries.
3. **Illustrate the changes.** Use Codex image generation for new topic illustrations. Match the surrounding examples. For Chapter 7, use wide illustrated Python examples in `learnings/images/`, optimized as WebP. Link each image to its example with descriptive alt text. Inspect labels and results against the code. Reuse accurate existing images on retries. If generation is unavailable, keep the work local and report the missing images.
4. **Check the result.** Verify new links against the exact Git paths, inspect the rendered Markdown and run applicable checks. Use sample inputs for safe local exercises. Avoid running lessons that would change external systems. Resolve errors in the update before publishing.
5. **Publish to main.** Verify the branch is `main`, the destination is this repository's `origin/main`, and any outgoing commits are in scope. If the branch, history or existing staged changes would publish unrelated work, preserve them and report the issue. Stage only reviewed paths. Check `git diff --cached --check` and review the staged diff. Commit with a descriptive subject when there are changes. Run `git push origin main` without forcing. On rejection, preserve the commit and report the reason.
6. **Confirm.** Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main`. Report the commit, topics, illustrations, checks and any remaining changes. Distinguish a local commit from a verified push.
