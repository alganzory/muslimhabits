---
name: commit
description: Commit the current changes with a one-line message in this repo's style, or with the message typed after /commit. Shows the message and waits for approval before committing.
disable-model-invocation: true
argument-hint: "[message]"
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git add:*), Bash(git commit:*)
---

# Commit

Use only `git status`, `git diff`, `git add` and `git commit`. No other
commands and no other tools — not `git log`, `git push`, `git reset`,
`git stash`, or anything that edits files.

## 1. See what would be committed

Run `git status` and `git diff --staged`.

- If something is staged, commit only that.
- If nothing is staged, run `git diff` to read the unstaged changes and propose
  which paths to stage. Stage them by name, never with `git add -A` or
  `git add .`, and only after I approve (step 3).
- If there is nothing to commit, say so and stop.

## 2. The message

Text after `/commit`: $ARGUMENTS

- If that is non-empty, it is the message. Use it verbatim.
- If it is empty, write one in this repo's style:
  - one line, no body
  - sentence case, imperative mood ("Add…", "Fix…", "Move…", "Say what…")
  - no `feat:`/`fix:`-style prefix, no trailing full stop
  - says what changed and why it matters, not which files were touched

  Examples from this repo:

  ```
  Fix complete_habit never being able to insert
  Say what a failed auth request actually means
  Keep app state in step with the server across refetches and midnight
  ```

Add the `Co-Authored-By` trailer the session's attribution instructions ask
for, after a blank line. It is not part of the one-line message.

## 3. Show me, then wait

Before running `git add` or `git commit`, show:

- the message
- the files that will be in the commit (and which you would stage first)

Then stop and wait for my approval. If I change the message, use my version.

## 4. Commit

Stage anything agreed in step 3, then commit with a heredoc so the message
survives quoting:

```bash
git commit -m "$(cat <<'EOF'
<message>

Co-Authored-By: ...
EOF
)"
```

Finish with `git status` and report the result. If a hook fails, show the
output and stop; don't retry or amend.
