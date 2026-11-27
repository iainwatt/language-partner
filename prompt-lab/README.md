# Prompt lab

A local page for checking one prompt against another. It is a testing tool, run in a browser on your own machine; it is not part of the mobile app and is never deployed.

```
cd prompt-lab
npm start
```

Then open http://localhost:4477.

Running prompts needs an OpenAI key. Copy `.env.example` to `.env` and put the key in it:

```
OPENAI_API_KEY=sk-...
```

The `.env` file stays on your machine; it is not committed.

It reads the app's prompts and eval cases from `../mobile`, so a new prompt version appears in the dropdowns the next time the lab is started.
