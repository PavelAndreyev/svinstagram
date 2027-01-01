# Свинстаграм

Семейная лента про поросят. Каждый час GitHub Actions собирает 30 картинок и 20 шортсов и обновляет сайт на GitHub Pages.

- `site/` сайт, `scripts/update.mjs` сборщик, `data/curated.json` запас, отобранный вручную.
- Шортсы берутся с YouTube (встроенный плеер), фото и видео с Pexels.
- Ключи: Settings → Secrets and variables → Actions, секреты `YOUTUBE_API_KEY` и `PEXELS_API_KEY`. Без них сайт работает на запасе.
- Фильтр нежелательных тем: `BAD` в `scripts/update.mjs`.
