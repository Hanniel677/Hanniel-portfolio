# WAYFINDER: The Last Directory

**Some paths were never meant to be found.**

An interactive, Windows NT 4.0-inspired 404 experience that turns getting lost on the internet into an exploration of a forgotten digital world.

Instead of encountering an ordinary error page, visitors are greeted by an old computer workstation, complete with CRT effects, startup sounds, a retro desktop and a collection of familiar applications.

But this isn't just a nostalgia project. There's more to this computer than meets the eye.

## Features

- **Retro operating system:** A simulated Windows NT 4.0 desktop with classic windows, taskbar, start menu and desktop icons.
- **CRT Experience:** Authentic-inspired screen interference, flickering, scanlines and synchronized startup audio.
- **Interactive Applications:** Explore simulated desktop applications, including Paint, Notepad, Minesweeper, Gradius and Command Prompt.
- **Interactive Storytelling:** Discover a fictional archive through documents, system logs and hidden details.
- **URL Awareness:** A custom 404 experience that can interpret requested paths and help visitors find their way back.
- **Hidden Discoveries:** Optional secrets and interactions for visitors willing to investigate.
- **Persistent Progress:** Browser-based progress tracking for interactive discoveries.

## The Idea

The project explores a simple question:

**What if getting lost on a website felt like discovering something that was never supposed to be found?**

Inspired by retro operating systems, internet mysteries, immersive games and environmental storytelling, WAYFINDER aims to make the 404 page an experience in itself.

There are things to discover. Not everything is immediately obvious.

## Technology

- HTML5
- CSS3
- JavaScript
- Browser Storage APIs
- Groq API integration (optional, where securely configured)

## Running Locally

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_PROJECT_DIRECTORY
```

Serve the project using a local web server rather than opening the HTML file directly.

For a simple static server with Python:

```bash
python -m http.server 8000
```

Open:

```text
http://localhost:8000
```

For deployment, configure your hosting provider to use the custom `404.html` page and preserve the originally requested URL.

## Security

Never commit API keys or other credentials to the repository. Any optional AI integration should use a secure server-side endpoint.

## A Note

This project was built for a hackathon, with the goal of experimenting with unconventional web experiences, interactive storytelling and creative uses of error handling.

**You weren't supposed to end up here.**

Or were you?
