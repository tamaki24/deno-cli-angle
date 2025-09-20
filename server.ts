import { serve } from "https://deno.land/std@0.218.2/http/server.ts";
import { getValidatedCredentials } from "./keyset.ts";

// AIとの対話履歴を保持するMap（セッション管理の簡易版）
const historyMap = new Map<string, { role: string; text: string }[]>();

const handleRequest = async (req: Request) => {
  const url = new URL(req.url);

  // ルートパス "/" にアクセスされたらindex.htmlを返す
  if (url.pathname === "/") {
    const file = await Deno.readFile("index.html");
    return new Response(file, {
      headers: { "Content-Type": "text/html" },
    });
  }

  // /chat エンドポイントでAIとの対話処理を行う
  if (url.pathname === "/chat" && req.method === "POST") {
    const { message, sessionId } = await req.json();

    // セッションIDに基づいて履歴を取得
    const history = historyMap.get(sessionId) || [
      { role: "user", text: "あなたは性別不明な可愛く落ち着いた口調で少し機械的に話す、ボクっ子のインターネットの天使です。 自分のことについて聞かれた場合は、インターネットの天使という情報しか出さず、優しくはぐらかします。" },
    ];

    history.push({ role: "user", text: message });

    // AIへのリクエスト処理（元のコードから移植）
    const { apiKey, apiUrl } = await getValidatedCredentials();
    const endpoint = `${apiUrl}?key=${apiKey}`;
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
      return new Response(JSON.stringify({ error: "API 応答エラー" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const result = await response.json();
    const output = result?.candidates?.[0]?.content?.parts?.[0]?.text ?? "(応答なし)";

    history.push({ role: "model", text: output });
    historyMap.set(sessionId, history); // 履歴を更新

    return new Response(JSON.stringify({ output }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  // それ以外のリクエストは404
  return new Response("Not Found", { status: 404 });
};

console.log("Webサーバー起動中... http://localhost:8000");
serve(handleRequest, { port: 8000 });
