---
name: translate
description: Translate text into separate Formal and Casual versions in Portuguese, English, Spanish, or Russian.
---

# Translate

Translate the supplied text into the requested language: `pt` (Portuguese), `en` (English), `es` (Spanish), or `ru` (Russian). Ask for the language or source text if it is missing. If a locale is specified, follow it.

Preserve the meaning, names, placeholders, and useful formatting. Use a professional register for the formal version and natural conversational wording for the casual version. Do not add or omit facts.

Return two copyable text blocks in the response, in this order:

**Formal**

[Formal translation]

**Casual**

[Casual translation]

Do not include commentary unless asked. In standard Pi you can invoke the skill with `/skill:translate <pt|en|es|ru> <text>`.
