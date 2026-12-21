/* voice.js — 話す・聞く
   入力: ブラウザの音声認識（Web Speech API, ja-JP）
   出力: 読み上げ（SpeechSynthesis）。鍵もサーバーも要りません。 */
(function (global) {
  "use strict";

  const SR = global.SpeechRecognition || global.webkitSpeechRecognition;

  const Voice = {
    supported: !!SR,
    listening: false,
    _rec: null,

    listen({ onResult, onInterim, onStart, onEnd, onError }) {
      if (!SR) { onError && onError("unsupported"); return; }
      if (this.listening) { this.stop(); return; }
      const rec = new SR();
      rec.lang = "ja-JP";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      let finalText = "";

      rec.onstart = () => { this.listening = true; onStart && onStart(); };
      rec.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interim += r[0].transcript;
        }
        if (interim) onInterim && onInterim(interim);
      };
      rec.onerror = (e) => { this.listening = false; onError && onError(e.error || "error"); };
      rec.onend = () => {
        this.listening = false; this._rec = null;
        onEnd && onEnd();
        if (finalText.trim()) onResult && onResult(finalText.trim());
      };
      this._rec = rec;
      try { rec.start(); } catch (_) {}
    },

    stop() { if (this._rec) { try { this._rec.stop(); } catch (_) {} } },

    speak(text, enabled) {
      if (!enabled || !global.speechSynthesis || !text) return;
      try {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "ja-JP";
        u.rate = 0.98; u.pitch = 1.0; u.volume = 0.9;
        global.speechSynthesis.speak(u);
      } catch (_) {}
    },
  };

  global.Voice = Voice;
})(window);
