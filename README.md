<img src="wordmark.svg" alt="Observed by:" width="290">

**If this rule were broken, who would notice?**

Observed By reads a set of rules, finds the duties in it and asks this question about each one. You mark each duty with one tap. The page then shows what is left of your text if no one checks. In the gaps, you write lines such as this one:

> Members must close the shed at night.<br>
> Observed by: the first member in the morning, the same day. They would see: an open door. Tell: the secretary.

**Use it here: <https://observedby.org>**

It has no account, no tracking and no server. Your text stays on your device. After one visit, the address also opens without the internet.

![What is left of the Seoul AI commitments of 2024 if no one checks](what-is-left.png)

The Seoul AI commitments of 2024. The marks are judgements. This example has [a page of its own](https://observedby.org/seoul.html).

## Who it is for

- **Groups that are about to vote on rules:** co-operatives, tenants' groups, charities, clubs, open-source projects.
- **People who live under rules that others wrote.** Look only at the duties of the other side. Print a card that shows what they must do and what you would see after a breach.
- **People who examine commitments:** advisers, journalists, campaigners. Compare two versions of a text and see which duties became softer.

The search reads English. In six public texts that were new to it, it found 71 of 90 duties at first sight. The missing forms have been added since.

## What it cannot tell you

It does not say whether a rule is legal, fair or obeyed. It finds duties by their wording, so it misses some and finds some that are not duties. The marks are the judgement of the people who made them. Do not use it for rules that protect people from violence, abuse or danger. Read [the method](https://observedby.org/method.html) and [privacy and misuse](https://observedby.org/privacy-and-misuse.html).

## Without the software

The important part is the line. Any group can add it by hand: [how to write the line](https://observedby.org/the-line.html). No rules yet? [Start from a draft](https://observedby.org/templates.html).

## If you keep your rules on GitHub

Write this into the file `.github/workflows/observed-by.yml` of your own repository:

```yaml
name: Observed By
on:
  pull_request:
    paths: ['**.md', '**.txt']
permissions:
  contents: read
jobs:
  observed-by:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: observedby/observedby.github.io@main
        with:
          paths: rules
          base: origin/main
```

`rules` is the folder with your rules. The check warns when a file has duties and no “Observed by” line, or when a new version drops an observer. It adds a note when a duty became softer. It never blocks. `main` is always the newest version.

## The files here

These files are the finished website. There are no folders, so anyone can put a copy online with one upload in a browser.

| File | Content |
|---|---|
| `index.html` | The whole tool in one file. `observed-by.html` is the same file with a name for your own device. |
| `draft-….html`, `draft-….docx` | Nine drafts of rules, each with its “Observed by” lines |
| `meeting-…` | Files for one meeting |
| `observed-by.mjs` | The same search for the command line. It needs [Node.js](https://nodejs.org) 20 or newer: `node observed-by.mjs --help` |
| `action.yml` | The check for rules on GitHub |
| `observed-by-source.zip` | The sources, the tests and a guide for the people who run the website |

Do you want to change something? Open the zip and read its `README.md`.

## Did you use it?

This page counts no visitors, so a short note is the only sign that it helped someone. Write to [Joel Naoki Christoph on LinkedIn](https://www.linkedin.com/in/joelchristoph) or [leave a note here](https://github.com/observedby/observedby.github.io/issues/new?title=I%20used%20Observed%20By). “I used this” inside the tool writes the note for you.

## Licence

Code: [MIT](LICENSE). Drafts, question set and documents: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Fonts: [SIL Open Font License](fonts-licence.txt).

Designed by [Joel Naoki Christoph](https://www.linkedin.com/in/joelchristoph), founder of [10Billion](https://10billion.org).
