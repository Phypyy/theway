---
name: gamedesign
description: |
  Quick game design session for Theway. Reviews open design questions, 
  surfaces tensions between systems, and drives toward decisions.
  
  Trigger: /gamedesign [topic]
  - /gamedesign — show all open questions, pick one to resolve
  - /gamedesign demand — focus on demand/supply mechanics
  - /gamedesign loans — focus on loan system
  - /gamedesign minors — focus on minor→major company flow
  - /gamedesign auction — focus on auction mechanics
  - /gamedesign map — focus on map/visual design
---

# gamedesign — Design Session Skill

When invoked, run a focused game design session for the Theway project.

## On invocation

1. Read `CLAUDE.md` to load current project state
2. If a topic argument was given, focus on that system
3. If no argument, list all open design questions from CLAUDE.md and ask user to pick one
4. For the chosen topic:
   - State what's already decided
   - State what's still open
   - Surface 2-3 specific sub-questions that need answers
   - Recommend where to start

## Format

Keep responses tight. Use tables for option comparisons. Use concrete 18xx references. End every session with: "Decision needed: [specific yes/no or choice]."

## Invoke mechanic-designer agent

For deep dives, recommend: "Use `/agent mechanic-designer` for detailed analysis of [specific question]."
