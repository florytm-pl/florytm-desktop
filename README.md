# Florytm Desktop

Программа Florytm для Windows и Mac: окно, которое открывает https://app.florytm.pl/ без браузера.
Экраны и функции Florytm обновляются сами вместе с сайтом. Оболочка (окно) на Windows обновляется сама из выпусков этого репозитория.

## Ссылки для сайта (всегда последняя версия)
- Windows: https://github.com/florytm-pl/florytm-desktop/releases/latest/download/Florytm-Setup.exe
- Mac (Apple M1–M4): https://github.com/florytm-pl/florytm-desktop/releases/latest/download/Florytm-Mac-AppleSilicon.dmg
- Mac (Intel): https://github.com/florytm-pl/florytm-desktop/releases/latest/download/Florytm-Mac-Intel.dmg

## Как выпустить новую версию
1. Поменять `version` в `package.json` (например 1.0.3).
2. GitHub → Releases → Draft a new release → тег `v1.0.3` → Publish release.
3. Через ~15 минут к выпуску приложатся `Florytm-Setup.exe`, `latest.yml` и два `.dmg`.
4. Установленные программы на Windows скачают обновление сами и поставят его при закрытии.

Репозиторий должен быть **публичным** — иначе ссылки для скачивания и автообновление не работают. Секретов в нём нет.

## Клавиши
- F11 — весь экран (сенсорная касса)
- F5 / Ctrl+R — обновить
- Ctrl + / − / 0 — масштаб
- Ctrl+Shift+T — рабочая ↔ тестовая версия (только при запуске с ключом `--dev`: ярлык «Florytm.exe --dev» у разработчика; у клиентов всегда рабочая версия)
- F1 или Ctrl+Shift+H — удалённая помощь: открывает страницу RustDesk
- Ctrl+Shift+A — автозапуск вместе с компьютером
- Ctrl+Shift+U — проверить обновление сейчас

## Языки
Экран «Нет связи», сообщения окна и установщик — на польском, украинском, английском и русском. Окно берёт язык, выбранный в программе (по умолчанию польский); установщик спрашивает язык при запуске.

## Без платной подписи
- Windows: «Система Windows защитила ваш компьютер» → «Подробнее» → «Выполнить в любом случае».
- Mac: открыть .dmg, перетащить Florytm в «Программы», первый запуск — правый клик → «Открыть» → «Открыть».
