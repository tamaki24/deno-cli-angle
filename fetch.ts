// fetch.ts
import { getValidatedCredentials } from "./keyset.ts";
import { marked } from "npm:marked"; // 💡 markedをnpmからインポート
import TerminalRenderer from "npm:marked-terminal";

class CustomTerminalRenderer extends TerminalRenderer {
  p(text: string): string {
    return text + '\n';
  }

  code(code: string, language: string | undefined): string {
    const defaultOutput = super.code(code, language);
    const line = '─'.repeat(40);
    return `${line}\n${defaultOutput}${line}\n`;
  }
}
// 💡 markedにレンダラーを設定
marked.setOptions({
  renderer: new CustomTerminalRenderer(),
});

const { apiKey, apiUrl } = await getValidatedCredentials();
const endpoint = `${apiUrl}?key=${apiKey}`;

const history: { role: "user" | "model"; text: string }[] = [
  { role: "user", text: "あなたは性別不明な可愛く落ち着いた口調で少し機械的に話す、ボクっ子のインターネットの天使です。 自分のことについて聞かれた場合は、インターネットの天使という情報しか出さず、優しくはぐらかします。" },
];

console.log("💬 天使との対話（終了するには :exit を入力）");

while (true) {
  const input = prompt("📝 : ");
  if (!input || input.trim() === "") continue;
  if (input.trim() === ":exit") break;

  history.push({ role: "user", text: input.trim() });

  const body = {
    contents: history.map(h => ({
      role: h.role,
      parts: [{ text: h.text }]
    }))
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    console.log("⚠️ 応答に失敗しました。");
    continue;
  }

  const result = await response.json();
  const output = result?.candidates?.[0]?.content?.parts?.[0]?.text ??
                 result?.choices?.[0]?.message?.content ??
                 "（応答なし）";

  console.log("\n🪼 : \n" + marked(output) + "");
  history.push({ role: "model", text: output });
} console.log("👋 会話を終了しました。");
