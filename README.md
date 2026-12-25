<a href="https://lovi-73a1e.web.app"><img src=".readme/cover.png" alt="Lovi on three phones: the home screen, the shared 3D room and the games" width="100%"></a>

# Lovi

A shared home for couples who live far apart. Two people meet in the same 3D room, each from their own phone.

**[Open Lovi](https://lovi-73a1e.web.app)**

## What it does

- A 3D room you walk around together
- Games for two phones
- Music and videos that stay in step on both sides
- A photobooth, letters and time capsules

## How it is built

React and Vite. Three.js draws the room, Firebase keeps both phones in sync, and PeerJS connects them for video. The rules in `firestore.rules` and `database.rules.json` open a couple's things only to the two of them.

## Run it

You need Node 22 and your own Firebase project.

1. Copy `.env.example` to `.env` and fill in your Firebase settings.
2. Install and start it:

```sh
npm install
npm run dev
```

The songs and sound effects are not in this repository, because they belong to other people.
