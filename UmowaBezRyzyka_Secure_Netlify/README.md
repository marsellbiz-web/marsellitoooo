# UmowaBezRyzyka.pl — Secure Option B (Netlify Functions)

**Cel:** Bezpieczny backend (klucz OpenAI na serwerze), minimalne zależności, prosta obsługa PDF/JPG/PNG.
- PDF konwertowany do obrazów **w przeglądarce** (pdf.js, CDN), potem wysyłany do funkcji.
- Funkcja Netlify woła **OpenAI (gpt-4o-mini)** i zwraca raport.
- Brak zewnętrznych paczek w funkcji → łatwiejszy deploy.

## ✅ Jak wdrożyć (krok po kroku)
1) **Repo → Netlify (New site from Git)**  
   - Wgraj ten folder do GitHub/GitLab/Bitbucket.  
   - W Netlify wybierz **New site from Git** i wskaż repo.
2) **Ustaw zmienne środowiskowe**
   - `Site settings → Environment variables` → dodaj:
     - `OPENAI_API_KEY=sk-...`
3) **Node 20**  
   - `netlify.toml` już wymusza:  
     ```toml
     [build.environment]
     NODE_VERSION = "20"
     ```
4) **Deploy**  
   - Netlify zdeployuje stronę i funkcje automatycznie.  
5) **Test**  
   - Na stronie kliknij **„Test funkcji”** → powinno pokazać `Health: 200 ok`.
   - Wklej tekst **lub** wgraj PDF/JPG/PNG → **„Przeanalizuj umowę”**.

## 🧪 Lokalnie (opcjonalnie, z Netlify CLI)
```bash
npm i -g netlify-cli
netlify dev
```
Otwórz przeglądarkę → funkcje działają pod `/.netlify/functions/*`.

## Uwaga
- Drag&Drop (manual deploy) nie buduje Functions → użyj Git lub `netlify dev/deploy`.
- To narzędzie nie stanowi porady prawnej.
