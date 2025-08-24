function toMessageForImages(images){
  const parts = [{ type: "text", text: "Załączam obrazy stron umowy. Odczytaj treść (OCR), a następnie przeprowadź analizę po polsku w układzie: \n1) Streszczenie (3–7 punktów)\n2) Ryzyka (Klauzula – Ryzyko – Poziom: niski/średni/wysoki)\n3) Braki/niejasności\n4) Pytania do kontrahenta\n5) Rekomendacje\n6) Ogólny wynik ryzyka: 0–100.\nBądź precyzyjny i zwięzły." }];
  for (const url of images) {
    parts.push({ type: "image_url", image_url: { url } });
  }
  return parts;
}

async function callOpenAI({ apiKey, text, images }){
  const body = images && images.length
    ? {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Jesteś prawnikiem-asystentem. Nie udzielasz porad prawnych. Oceniasz umowy i opisujesz ryzyka, braki, pytania i rekomendacje w języku polskim. Bądź precyzyjny i zwięzły." },
          { role: "user", content: toMessageForImages(images) }
        ],
        temperature: 0.3
      }
    : {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Jesteś prawnikiem-asystentem. Nie udzielasz porad prawnych. Oceniasz umowy i opisujesz ryzyka, braki, pytania i rekomendacje w języku polskim. Bądź precyzyjny i zwięzły." },
          { role: "user", content: [
            { type: "text", text: [
              "Jesteś prawnikiem-asystentem (to nie jest porada prawna).",
              "Przeanalizuj umowę i zwróć wynik po polsku w układzie:",
              "1) Streszczenie (3–7 punktów)",
              "2) Ryzyka (lista: 'Klauzula' – 'Ryzyko' – 'Poziom: niski/średni/wysoki')",
              "3) Braki/niejasności (lista)",
              "4) Pytania do kontrahenta (lista)",
              "5) Rekomendacje (lista)",
              "6) Ogólny wynik ryzyka: 0–100 (im wyżej, tym większe ryzyko)",
              "",
              "--- POCZĄTEK UMOWY ---",
              text,
              "--- KONIEC UMOWY ---"
            ].join("\n") }
          ]}
        ],
        temperature: 0.3
      };

  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  const t = await r.text();
  if (!r.ok) {
    throw new Error(`OpenAI ${r.status}: ${t}`);
  }
  const j = JSON.parse(t);
  const content = j?.choices?.[0]?.message?.content || "Brak odpowiedzi AI.";
  return `# Raport analizy\n\n${content}`;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
  if (!OPENAI_API_KEY) {
    return { statusCode: 500, body: "Brak OPENAI_API_KEY w zmiennych środowiskowych Netlify." };
  }

  try {
    const { text, images } = JSON.parse(event.body || "{}");

    if ((images && images.length) || (text && text.trim().length >= 20)) {
      const markdown = await callOpenAI({ apiKey: OPENAI_API_KEY, text: (text||"").trim(), images });
      return { statusCode: 200, headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ markdown }) };
    }

    return { statusCode: 400, body: "Wklej pełniejszy tekst (min. 20 znaków) lub wgraj plik." };
  } catch (e) {
    return { statusCode: 500, body: e.message || "Błąd serwera" };
  }
};
