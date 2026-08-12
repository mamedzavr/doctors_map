# Как добавить врача

Спасибо, что помогаете наполнить карту.

## Самый простой способ

1. Откройте [`data/doctors.json`](../data/doctors.json).
2. Скопируйте ближайший похожий объект врача.
3. Заполните свои поля и добавьте его в массив `doctors`.
4. Обновите `"updated"` в начале файла на сегодняшнюю дату (`YYYY-MM-DD`).
5. Откройте Pull Request.

CI проверит JSON по схеме. После мержа в `main` GitHub Actions выложит сайт на Pages.

## Шаблон записи

```json
{
  "id": "ivanov-ivan",
  "name": "Иван Иванов",
  "specialty": "pediatrician",
  "specialty_note": "необязательно",
  "languages": ["ru", "el"],
  "phone": "+30 2310 000 000",
  "mobile": "+30 690 000 0000",
  "email": "doctor@example.com",
  "website": "https://example.com",
  "address": "Οδός Παράδειγμα 1",
  "area": "Καλαμαριά",
  "city": "Thessaloniki",
  "postal": "551 33",
  "lat": 40.5870,
  "lng": 22.9546,
  "notes": "необязательные заметки",
  "source": "https://example.com/source",
  "verified": false
}
```

## Правила

- `id` — латиница в kebab-case, уникальный.
- `specialty` — ключ из [`data/specialties.json`](../data/specialties.json). Если нужной специальности нет, добавьте её туда же.
- `languages` должен содержать `ru`, если врач реально принимает на русском (или с переводчиком/ассистентом).
- Нужен хотя бы один контакт: `phone`, `mobile` или `website`.
- `lat` / `lng` — координаты кабинета. Можно взять из [OpenStreetMap](https://www.openstreetmap.org) или Google Maps (ПКМ → координаты).
- `city` всегда `"Thessaloniki"`.
- `verified: true` ставьте только если сами недавно подтвердили данные.
- Не публикуйте персональные данные без согласия, кроме публично доступных контактов клиники.

## Альтернатива без кода

Создайте issue по шаблону **«Добавить врача»** — maintainer перенесёт запись в JSON.

## Локальная проверка

```bash
pip install jsonschema
python3 scripts/validate.py
```

Для локального просмотра карты:

```bash
python3 -m http.server 8080
```

Откройте http://localhost:8080
