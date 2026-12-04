# Tower Heist

A one-screen birthday terminal. He signs in, passes two picture checks, and types a command you hid in the mug. The screen then waits 30 seconds, asks if he is ready, and shows the next spot after `/ready`.

## Play

```bash
npm install
npm run dev
```

Open the localhost address Vite prints (usually http://localhost:5173).

The public page is https://mobkert.github.io/tower-heist/

## Setup for the day

1. Start the app before he sits down. Leave it on the Start Heist screen.
2. Write this on a slip and put it in Frau Walter's favorite artisan mug, in the kitchen:

```
/breach initialize
```

3. The yellow legos are the next real-world spot. Place them before he begins. After `/breach initialize` the terminal waits 30 seconds, says `ready?`, and reveals the location only when he types `/ready`.

## What he does

- Start Heist
- Sign in as `agentwalter` / `07.12.1978`
- Select the traffic lights, then the pigeons
- Read the mug clue in the terminal
- Type `/breach initialize`
- When the terminal says `ready?`, type `/ready`
- Read LOCATION: YELLOW LEGOS

A wrong password, the wrong pictures, or any other command just asks him to try again.
