# Свинстаграм

Семейная лента про поросят. Каждый час GitHub Actions собирает 30 картинок и 20 шортсов и обновляет сайт на GitHub Pages.

- `site/` сайт, `scripts/update.mjs` сборщик, `data/curated.json` запас, отобранный вручную.
- Шортсы берутся с YouTube (встроенный плеер), фото из Openverse, ключ для них не нужен.
- Ключ: Settings → Secrets and variables → Actions, секрет `YOUTUBE_API_KEY`. Без него шортсы берутся из запаса.
- Фильтр нежелательных тем: `BAD` в `scripts/update.mjs`.
- `scripts/vision.mjs`: нейросеть MobileNet проверяет, что на картинке свинка.
- `data/channels.json`: проверенные каналы YouTube, ролики берутся только с них.
