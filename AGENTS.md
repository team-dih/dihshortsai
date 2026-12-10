# AGENTS.md

## Project Overview

An AI-powered SaaS for generating short-form chat conversation videos
for YouTube Shorts, Instagram Reels, and TikTok.

## Core Features

- Configure two participants with names, profile pictures, and AI voices.
- Create and edit messages between the participants.
- Select Minecraft gameplay from a background video library.
- Generate AI voiceovers for each message.
- Preview and export the final video as an MP4.

## Video Composition

- Vertical 9:16 aspect ratio (1080 × 1920).
- Fullscreen Minecraft gameplay as the background.
- Floating iMessage-style chat interface over the gameplay.
- Messages appear sequentially, synchronized with AI voiceovers.
- Incoming messages use gray bubbles; outgoing messages use blue bubbles.
- Automatically scroll the conversation as new messages appear.

## Development Principles

- Keep the UI modern, minimal, and intuitive.
- Maintain clean, modular, and reusable code.
- Prioritize video quality, performance, and usability.
- Avoid unnecessary complexity and overengineering.

## UI/UX and Components
- Use coss ui (https://coss.com/ui) components wherever one exists: `npx shadcn@latest add @coss/<name>`.
- Fall back to shadcn (or https://shadcnstudio.com/components) only when coss ui has no equivalent (e.g. Sidebar, Sortable).
- you can use other component libraries or custom made ui if required.