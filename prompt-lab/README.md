# Prompt lab

A local page for checking one prompt against another. It is a testing tool, run in a browser on your own machine; it is not part of the mobile app and is never deployed.

```
cd prompt-lab
npm start
```

Then open http://localhost:4477.

Running prompts needs an OpenAI key, in `LLM_API_KEYS` or in `mobile/functions/.secret.local`. To use the key the deployed app uses, for this run only:

```
LLM_API_KEYS="$(cd ../mobile && npx firebase functions:secrets:access LLM_API_KEYS --project languagepartner-23507)" npm start
```

It reads the app's prompts and eval cases from `../mobile`, so a new prompt version appears in the dropdowns the next time the lab is started.
