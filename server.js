import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));

// 🌿 Главная страница (для проверки работы)
app.get("/", (req, res) => {
  res.send(`
    <body style="font-family: sans-serif; background: #f5fff5; color: #256D1B; text-align: center; padding-top: 10%;">
      <h1>🌿 Умный фермер — прокси работает!</h1>
      <p>Сервер готов принимать запросы от приложения.</p>
    </body>
  `);
});

// 🔐 Твой OpenAI ключ должен быть задан в Render → Environment → Key: OPENAI_API_KEY
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// 🚀 Основной маршрут для запросов из Flutter
app.post("/ask", async (req, res) => {
  try {
    const { prompt, image_base64 } = req.body;

    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "OpenAI API key is not set" });
    }

    // 🧠 Если есть изображение — анализ по фото
    let messages;
    if (image_base64) {
      messages = [
        {
          role: "system",
          content: "Ты агроном-консультант. Определи болезнь растения по фото и дай точные рекомендации по лечению и уходу.",
        },
        {
          role: "user",
          content: [
            { type: "text", text: prompt || "Что не так с этим растением?" },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${image_base64}` } },
          ],
        },
      ];
    } else {
      // 💬 Обычный текстовый запрос
      messages = [
        {
          role: "system",
          content: "Ты агроном-консультант. Помогай фермеру с советами по растениям, теплицам, болезням и урожаю.",
        },
        { role: "user", content: prompt },
      ];
    }

    // 🔄 Запрос к OpenAI API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
        max_tokens: 700,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      const message = data.choices?.[0]?.message?.content || "Нет ответа";
      res.json({ message });
    } else {
      res.status(response.status).json(data);
    }
  } catch (err) {
    console.error("Ошибка сервера:", err);
    res.status(500).json({ error: err.message || "Server error" });
  }
});

// ⚙️ Порт Render автоматически задаёт переменную PORT
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🌿 Server running on port ${PORT}`));
