# Врачи Салоник

Интерактивная карта русскоязычных (и говорящих по-русски) врачей в Салониках.

Данные хранятся в простом JSON — любой может добавить специалиста через Pull Request. После мержа сайт автоматически публикуется GitHub Actions на GitHub Pages.

## Возможности

- Карта Leaflet + список врачей
- Фильтры по специальности и поиск
- Открытый вклад: правка `data/doctors.json`
- CI-валидация схемы перед деплоем

## Быстрый старт

```bash
python3 -m http.server 8080
```

Откройте http://localhost:8080

## Структура

```
data/doctors.json      # список врачей (главный файл для контрибуций)
data/specialties.json  # специальности и цвета маркеров
data/schema.json       # JSON Schema
scripts/validate.py    # проверка данных
.github/workflows/     # validate + deploy на Pages
```

## Как добавить врача

См. [CONTRIBUTING.md](CONTRIBUTING.md). Коротко: скопируйте объект в `data/doctors.json`, заполните поля, откройте PR.

## Деплой

Workflow `.github/workflows/deploy.yml`:

1. На каждый PR и push валидирует `doctors.json`
2. На push в `main` публикует сайт в ветку `gh-pages`

### Первый запуск (обязательно один раз)

Actions сам **не может** включить GitHub Pages — это ограничение GitHub API (`Resource not accessible by integration`).

Откройте [Settings → Pages](https://github.com/mamedzavr/doctors_map/settings/pages):

1. **Source** → `Deploy from a branch`
2. **Branch** → `gh-pages` / `(root)` → Save

Сайт: https://mamedzavr.github.io/doctors_map/

## Дисклеймер

Каталог собирается сообществом из публичных источников. Перед записью уточняйте актуальные часы, язык приёма и адрес у клиники. Это не медицинская рекомендация.
