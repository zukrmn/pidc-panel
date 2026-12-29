---
name: suckless-development
description: Minimal development conventions for POSIX shell, C, system automation, qutebrowser userscripts, and compact Unix-style tools.
---

# Suckless development

## General

- Prefer the smallest implementation that solves the current problem. Use native features and standard tools before adding dependencies.
- Split larger programs into commands connected through pipes when that gives each command a clear purpose.
- Prefer simple configuration: `config.h` for C or clearly named variables for shell scripts.
- Let invalid input fail clearly. Do not trade away validation, security, or protection against data loss for brevity.

## Shell

- Write portable automation in POSIX `sh`. Avoid Bash-specific syntax unless the project explicitly requires Bash.
- Prefer parameter expansion over external commands when it is sufficient.
- Use `&&` or `||` for straightforward cases. Use `if` when it makes branching easier to read. Quote expansions unless splitting is intentional.

## C

- Prefer `/* block comments */` and follow the surrounding style for inline comments.

## Qutebrowser userscripts

- Use vanilla JavaScript and Greasemonkey APIs where needed. Keep configurable values together at the top of the file.
- Use plain `<style>` elements and precise CSS selectors. Use a scoped `MutationObserver` only when dynamic content needs it.
- Do not add tracking or telemetry.
