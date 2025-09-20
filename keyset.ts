import { config } from "https://deno.land/x/dotenv/mod.ts";
import { existsSync } from "https://deno.land/std/fs/mod.ts";

const ENV_PATH = ".env";
config({ export: true });

export async function getApiKey(): Promise<string> {
  let apiKey = Deno.env.get("GOOGLE_API_KEY");

  while (!apiKey || !(await validateApiKey(apiKey,await getApiUrl()))) {
    const input = prompt("🔑 有効な Google APIキーを入力してください:");
    if (!input || input.trim() === "") {
      console.error("❌ APIキーが未入力です。");
      continue;
    }
    apiKey = input.trim();

    if (await validateApiKey(apiKey, await getApiUrl())) {
      await saveEnv("GOOGLE_API_KEY", apiKey);
      break;
    } else {
      console.warn("❌ 入力された APIキーは無効です。再入力してください。");
      apiKey = undefined;
    }
  }

  return apiKey;
}

export async function getApiUrl(): Promise<string> {
  let url = Deno.env.get("GEMINI_API_URL");

  if (url && url.trim() !== "") {
    return url.trim();
  }

  while (!url) {
    const input = prompt("🌐 Gemini API のエンドポイント URL を入力してください:");
    if (!input || input.trim() === "") {
      console.error("❌ URL が未入力です。");
      continue;
    }
    url = input.trim();
    await saveEnv("GEMINI_API_URL", url);
    break;
  }

  return url;
}

export async function validateApiKey(key: string, url: string): Promise<boolean> {
  const body = {
    contents: [{ parts: [{ text: "ping" }] }]
  };

  try {
    const response = await fetch(`${url}?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json();
      // console.warn(`⚠️ APIキー検証失敗: ${error.error?.message ?? response.statusText}`);
      return false;
    }

    return true;
  } catch (err) {
    // console.error("❌ APIキー検証中にエラー:", err);
    return false;
  }
}

export async function getValidatedCredentials(): Promise<{ apiKey: string; apiUrl: string }> {
  let apiKey = Deno.env.get("GOOGLE_API_KEY");
  let apiUrl = Deno.env.get("GEMINI_API_URL");

  // 両方の値が存在し、かつ検証に成功したらそのまま使う
  if (apiKey && apiUrl && await validateApiKey(apiKey, apiUrl)) {
    return { apiKey, apiUrl };
  }

  // どちらかが欠けている or 検証失敗 → .env 初期化
  await resetEnv();

  // 再入力ループ
  while (true) {
    const inputUrl = prompt("🌐 Gemini API のエンドポイント URL を入力してください:");
    const inputKey = prompt("🔑 Google APIキーを入力してください:");

    if (!inputUrl || !inputKey || inputUrl.trim() === "" || inputKey.trim() === "") {
      console.error("❌ 両方の値を正しく入力してください。");
      continue;
    }

    const url = inputUrl.trim();
    const key = inputKey.trim();

    if (await validateApiKey(key, url)) {
      await saveEnv("GEMINI_API_URL", url);
      await saveEnv("GOOGLE_API_KEY", key);
      return { apiKey: key, apiUrl: url };
    } else {
      console.log("❌ 入力された情報が無効です。再入力してください。");
    }
  }
}

export async function saveEnv(key: string, value: string): Promise<void> {
  const line = `${key}=${value}\n`;

  if (existsSync(ENV_PATH)) {
    const current = await Deno.readTextFile(ENV_PATH);
    const updated = current.includes(`${key}=`)
      ? current.replace(new RegExp(`${key}=.*`, "g"), line.trim())
      : current + line;
    await Deno.writeTextFile(ENV_PATH, updated);
  } else {
    await Deno.writeTextFile(ENV_PATH, line);
  }

  console.log(`✅ ${key} を .env に保存しました。`);
}

export async function resetEnv(): Promise<void> {
  await Deno.writeTextFile(".env", "");
  console.log("🧹 .env を初期化しました。両方の値を再入力してください。");
}
