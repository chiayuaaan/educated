# Voice interaction

Voice controls are shared by notable-person conversations (Donald Trump and Marie Curie), artwork guides, event NPCs, group discussion and the learning assistant. They use the browser’s Web Speech APIs. There is no new OpenAI audio endpoint, voice-cloning service or extra API key to configure.

## Use it

1. Open a conversation. On a compatible browser, hold **Hold to talk** with a mouse/touch pointer, or focus it and hold Space/Enter. Assistive activation can toggle dictation on/off. Choose English, 中文 or Bahasa Melayu before starting.
2. Allow the browser’s microphone/speech permission. If the first hold ends while permission is pending, the request is aborted; after granting permission, hold again. It will never begin listening later without another deliberate action.
3. Release to finish. The recognised text is appended to the editable question draft. Review it, correct names if needed, then press the normal Send button. Dictation does not send a chat message by itself or bypass any existing chat validation, role boundaries or evidence handling.
4. On an answer, choose **Listen**. **Replay** starts it again. Speed choices are 0.75×, 1×, 1.25× and 1.5×. Changing speed during playback restarts the current speech chunk at that speed. **Stop voice** ends playback.
5. **Captions** show the actual current utterance chunk as the speech engine starts it. There are no estimated word timestamps. The main written answer remains available with captions off.

Speakers are labelled **AI recreation · synthetic device voice, not an authentic or cloned voice**. This implementation does not imitate a historical person’s acoustic identity. Voice quality and available languages depend on the device and installed/browser-provided voices. A local voice is preferred when one matches the reply language; offline processing cannot be guaranteed.

## Device support and privacy

- Dictation is feature-detected with `SpeechRecognition` or `webkitSpeechRecognition`. It is not available in every browser. Unsupported or insecure browser contexts show a typing alternative.
- For iPhone testing, use the published HTTPS Vercel website in Safari and permit microphone/speech access. Availability can depend on the device’s speech settings and browser service. Test this on an actual iPhone; a desktop viewport is only a layout check.
- Some browsers process recognition audio through their own remote speech service. The input control discloses this before use. This app does not record, upload or store raw microphone audio. No microphone request is made on mount.
- Device speech may use a browser/vendor speech service. Reply text is not sent to OpenAI’s audio API by this feature. Ordinary Send actions continue using the existing text chat API and its existing history/notes behavior.
- Voice playback begins only after a deliberate Listen/Replay action; new answers do not autoplay.
- Starting another voice or dictation interrupts the previous one to avoid overlap/feedback. Playback and capture stop on page hiding, navigation/unmount, context changes, or a pending-response disable state. Capture is bounded to 60 seconds. A stopped recognition session has a 2.5-second completion fallback and is then aborted.
- Release/cancel before a late permission response cannot add a transcript. Denied permission and service failures retain typed text. All transcripts respect the destination input’s character limit.
- First-person speech bubbles stay open during playback, then resume their normal dismissal timer. Dismissing a bubble stops its own voice.

## Files

- `components/VoiceControls.tsx`: reusable dictation and playback components.
- `lib/voice.ts`: interruption event, transcript append limits, browser recognition types, Unicode-safe speech chunking.
- `app/voice.css`: shared white/lilac controls and responsive captions.
- `tests/voice.test.tsx`: synthetic microphone/voice fixtures for lifecycle, late permissions, draft preservation, playback speed, replay, captions and cleanup. These do not record the user or make paid API calls.

Implementation references:

- <https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition>
- <https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/rate>

For a future cloud voice upgrade, recheck current OpenAI audio documentation rather than attaching a new feature to a retiring model: <https://developers.openai.com/api/docs/guides/text-to-speech> and <https://developers.openai.com/api/docs/guides/speech-to-text>. Continue generating role- and source-bounded answers through the existing text chat route before speaking them.
