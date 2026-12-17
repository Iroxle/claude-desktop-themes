# Activity grid

A year of your Claude Code use as a grid of days, like the contribution graph on a GitHub profile: a column a week,
Monday at the top, the newest week at the right, and a day the greener the more it was used. Over it stand the
year's sum and today's count.

A chat opens with the grid above the prompt, and the next prompt sent puts it away. `/activity` shows or hides it at
any time.

## What it counts

Claude Code keeps the time of every prompt in `history.jsonl` in its own folder. Where that file is, a day counts
its prompts. Where it is not, a day counts the chats last written to on it, by the dates of their transcript files,
and the line over the grid says "Chats". Only times and dates are read, never the text of a prompt, and nothing
leaves the computer.

It counts what is on the computer the session runs on. A cloud session runs on a machine of its own, which holds
that one session, so its grid is nearly empty and says so; the grid of a session on your own computer holds your
year.

## Install

```
/plugin install activity-grid --marketplace Iroxle/claude-desktop-themes
```
