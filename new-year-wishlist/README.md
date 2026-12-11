# Новогодний список желаний

Netlify (статика + Function + Netlify Blobs для общего хранения).

## Деплой
1. Залейте папку в GitHub-репозиторий и подключите его в Netlify (Add new site -> Import from Git). Build command пустой, publish = public (уже в netlify.toml).
2. Или через CLI: `npm i -g netlify-cli && npm install && netlify deploy --prod`.
(Drag&drop папки не подходит - функции с зависимостями не соберутся.)

## Админка
Кнопка "Админ" внизу страницы. Пароль по умолчанию: admin123 - смените его сразу в настройках.
Локально: `netlify dev`.
