# Врачи Салоник

Открытый каталог русскоязычных (и говорящих по-русски) врачей в Салониках.

Данные лежат в JSON — новую запись можно добавить через pull request. После мержа в `main` GitHub Actions публикует статику на GitHub Pages.

## Возможности

- Карта Leaflet с кластеризацией маркеров
- Список, поиск, фильтры по специальности и языку
- Ссылка с выбранным врачом и фильтрами (`?id=…&s=dentist`)
- Заметки, приблизительные координаты и контакты в карточке
- CI проверяет `data/doctors.json` по JSON Schema перед деплоем

## Быстрый старт

```bash
python3 -m http.server 8080
```

Откройте http://localhost:8080

Проверка данных:

```bash
pip install -r requirements.txt
python3 scripts/validate.py
```

## Структура

```
data/doctors.json      # каталог врачей (главный файл для контрибуций)
data/specialties.json  # специальности и цвета маркеров
data/schema.json       # JSON Schema
js/                    # клиентское приложение
scripts/validate.py    # проверка данных
.github/workflows/     # validate + deploy на Pages
```

## Как добавить врача

См. [CONTRIBUTING.md](CONTRIBUTING.md). Коротко: скопируйте объект в `data/doctors.json`, заполните поля, откройте PR.

## Деплой

Workflow `.github/workflows/deploy.yml`:

1. На каждый PR и push валидирует `doctors.json`
2. На push в `main` публикует статику на GitHub Pages

Сайт: https://mamedzavr.github.io/doctors_map/

### Первый запуск Pages

Settings → Pages → **Build and deployment → Source** → `GitHub Actions`.

## Дисклеймер

Каталог собирается сообществом из публичных источников. Перед записью уточняйте часы, язык приёма и адрес у клиники. Это не медицинская рекомендация.
