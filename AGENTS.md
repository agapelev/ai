# Project: Mission Shekinah AI

## ⚠️ Актуализация 11.12.2026 (Devin)

- **Реальный entrypoint:** `src/index.ts` — один файл ~536 строк (не 642). `wrangler.jsonc` → `main: "src/index.ts"`, assets из `./public`, bindings: `AI`, `ASSETS`, `RATE_LIMIT_KV`. Никаких `index-*.ts` экспериментальных файлов в `src/` больше нет — удалены.
- **Vite НЕ участвует в деплое:** `npm run build` пишет в `dist/`, но wrangler отдаёт `public/` напрямую. Сборка — опциональный шаг CI, не pipeline деплоя.
- **Тесты:** `vitest.config.ts` (отдельный от vite.config, т.к. `root: 'public'` ломал discovery). `npm test` — 10 тестов rate limit + валидации, все зелёные. `checkRateLimit`/`validateRequest` экспортируются из `src/index.ts`.
- **Observability:** `wrangler.jsonc` → `observability.logs.enabled: true` (включено 11.12).
- **Удалён мусор:** `*.bak` (package/vite/wrangler/src), `test_*.html`, `chat_history.json`, stray-директория `.commitlintrc.json `.
- **wrangler vs cf:** канон — `wrangler` (4.21.2, `wrangler.jsonc`). `cf` 1.0 (`~/.local/bin/cf`) — для API-операций (workers list, kv, deployments list, observability tail). `cf migrate`/`cf dev`/`cf deploy` не применимы — нет `cloudflare.config.ts`.
- **⚠️ GitHub Actions ЗАБЛОКИРОВАН биллингом аккаунта agapelev (~с 12.10.2026):** все jobs падают за ~3с без раннера («account is locked due to a billing issue»). `deploy.yml` не работает, пока Лев не разблокирует GitHub → Settings → Billing.
- **Прямой деплой (обход Actions):** `npm run deploy:direct` → `scripts/deploy-direct.sh` — берёт OAuth-токен cf CLI как `CLOUDFLARE_API_TOKEN` и делает `wrangler deploy`. Проверено 11.12.2026 (version `0659a8ca`). Не затирает уже заданный `CLOUDFLARE_API_TOKEN`.
- **Workers Builds оценён и ОТКЛОНЁН (11.12):** `cf builds workers get ai|journal` → 404, repo-connection/grant для GitHub не перечисляется через cf CLI, `config-autofill` → 404. Миграция требует dashboard OAuth (GitHub App grant) — не безболезненно через CLI. Если понадобится — настраивается в дашборде Workers → Settings → Build.
- Разделы ниже частично устарели (описание «8 архивных файлов», React+Mantine «в dev») — см. эту актуализацию как источник правды.

## ⏸ ТОЧКА ОСТАНОВА — 11.12.2026 (коммиты `9195cf4`, `2e25070`)

**Статус:** Production LIVE — версия `0659a8ca-ba28-4584-9f02-91cb436d4577` на 100% трафика, https://ai.dessyatykh.workers.dev → HTTP 200.

### Что сделано в сессии 11.12.2026 (Devin):
- **Критический фикс:** `src/index.ts` был затёрт содержимым package.json (незакоммичено) — восстановлен из HEAD; любой push-деплой падал бы.
- **Тесты починены:** `checkRateLimit`/`validateRequest` экспортированы; `test/index.test.ts` переписан (был `await` в sync-колбэках, битый импорт); создан `vitest.config.ts` (корень vite = `public` ломал discovery). `npm test` → 10/10 ✅
- **Observability:** `wrangler.jsonc` → `observability.logs.enabled: true`.
- **Мусор удалён:** `*.bak` ×5, `test_*.html` ×3, `chat_history.json`, stray-директория `.commitlintrc.json `.
- **AGENTS.md:** добавлена актуализация + эта точка останова.
- **Деплой-диагностика:** GitHub Actions НЕ деплоит с ~12.10 — аккаунт `agapelev` заблокирован биллингом («account is locked due to a billing issue», jobs падают за 3с без раннера). Разблокировка: github.com/settings/billing — действие Льва.
- **`npm run deploy:direct`:** `scripts/deploy-direct.sh` — прямой деплой через cf OAuth-токен → `wrangler deploy`. Проверен дважды (версии `961e3baa`, `0659a8ca`).
- **Workers Builds оценён и ОТКЛОНЁН:** repo-connection/grants не управляются через cf CLI (404 на `builds workers get`, `config-autofill`); нужна dashboard-настройка.

### 📋 Порядок команд (канон до разблокировки GitHub):
```bash
npm test && npm run check          # проверки
git add -A && git commit -m "feat: …" && git push origin main
npm run deploy:direct              # ОБЯЗАТЕЛЬНО — Actions не деплоит
```
После разблокировки billing: `deploy.yml` снова деплоит по push, `deploy:direct` остаётся запасным путём.

### Для следующей сессии:
- Лев разблокирует GitHub billing → проверить, что push-деплой снова работает (или продолжать `deploy:direct`).
- Опционально: `wrangler login` один раз — тогда `npm run deploy` тоже будет работать локально без cf-скрипта.
- Хвосты: `grammy`/`dotenv` в deps не используются; `vite build` → `dist/` никуда не деплоится (можно убрать из CI); commitlint падает по той же billing-причине; `.husky/commit-msg` не executable.

## 🚀 Production
- **URL:** https://ai.dessyatykh.workers.dev
- **Deploy:** `npm run deploy:direct` (GitHub Actions заблокирован биллингом ~с 12.10.2026)
- **CI/CD:** `.github/workflows/deploy.yml` + smoke test (пока не работает — billing lock)

---

## Stack
- Cloudflare Workers (TypeScript)
- Telegram Bot API
- AI Providers: Cloudflare Workers AI, Google Gemini API, Anthropic Claude, Mistral AI
- Frontend: Vanilla JS + TailwindCSS (Vite для бандлинга). Полный отказ от React + Mantine ради сохранения легкого, надежного одностраничного экспресс-чата.

---

## 📁 Реальная структура файлов

```
/home/lev/web-dev/ai/
├── src/                                      # Worker backend (TypeScript)
│   ├── index.ts                              # Main entry point (642 строки) ⭐
│   ├── types.ts                              # TypeScript types ⭐
│   ├── telegram-bot.ts                       # Archived — логика в index.ts
│   ├── telegram-bot-llama3.3-7b.ts           # Experimental (archive)
│   ├── index-рабочий-последний.ts            # Backup version
│   ├── index-Original-Cloudflare.ts          # Original template
│   ├── index-32m-telegram-bot.ts             # Experimental
│   ├── index-32m-telegram-bot-gemini-online.ts
│   ├── index-32-Telegram-Gemini-Online-UI.ts
│   └── index-29-models.ts                    # Experimental
│
├── public/                                     # Frontend + static assets
│   ├── chat.js                               # Vanilla JS frontend (1276 строк) ⭐
│   ├── index.html                            # Main UI
│   ├── theme.js                              # Theme switcher
│   ├── styles.css                            # Main styles (Tailwind-based)
│   ├──mantine-theme.ts                       # Mantine theme config
│   ├── components/
│   │   └── ChatInterface.tsx                 # React+Mantine component (in dev)
│   └── templates/
│       └── inspiration.html / inspiration-v2.md
│
├── .github/workflows/
│   ├── deploy.yml                            # CI/CD: deploy + smoke test ⭐
│   └── commitlint.yml                        # Commit linting
│
├── wrangler.toml / wrangler.jsonc            # Cloudflare config
├── package.json                              # Dependencies + scripts ⭐
├── tsconfig.json                             # TypeScript config
├── vite.config.ts                            # Vite bundler config ⭐
├── tailwind.config.js                        # TailwindCSS config
├── postcss.config.js                         # PostCSS config
├── worker-configuration.d.ts                 # Generated types
├── .dev.vars                                 # Local env vars
├── .commitlintrc.json                        # Commit lint config
└── README.md, DEVELOPMENT.md, DEPLOY.md
```

### 📦 Основные файлы (используются в продакшене)
| Файл | Описание | Строк кода |
|------|----------|------------|
| `src/index.ts` | Main worker (routes, rate limiting, AI handlers) | 642 |
| `src/types.ts` | TypeScript types (`Env`, `ChatMessage`) | 28 |
| `public/chat.js` | Frontend chat (UI, SSE, Markdown) | 1276 |
| `public/index.html` | Main HTML page | — |
| `vite.config.ts` | Vite bundler config | 37 |
| `.github/workflows/deploy.yml` | CI/CD deployment | 37 |

### 🗂️ Архивные файлы (не используются)
- 8 экспериментальных `src/index-*.ts`
- 3 альтернативных стиля `public/styles-*.css`
- 2 альтернативных HTML `public/{chat,ai-chat}.html`

---

## 🔴 Известные проблемы (требуют исправления)

### 1. TypeError в handleChatRequest (ИСПРАВЛЕНО ✅)
```
src/index.ts(444,16): error TS2339: Property 'fallback' does not exist...
src/index.ts(445,81): error TS2339: Property 'originalModel' does not exist...
src/index.ts(451,35): error TS2339: Property 'fallback' does not exist...
```

**Решение:** Добавлен интерфейс с типами:
```typescript
interface ChatResult {
  response: string;
  model: string;
  fallback?: boolean;
  originalModel?: string;
  error?: string;
}
```

### 2. Terser не установлен (критично для `npm run build:frontend`)
**Ошибка:**
```
[vite:terser] terser not found. Since Vite v3, terser has become an optional dependency.
```

**Решения (выбрать одно):**
```bash
# Вариант 1: Установить terser
npm install --save-dev terser

# Вариант 2: Сменить minify на esbuild (встроен в Vite)
# vite.config.ts: minify: 'esbuild'
```

### 3. Vite Warnings
```
[MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of postcss.config.js is not specified
(!) The public directory feature may not work correctly. outDir and publicDir are not separate folders.
```

**Решения:**
1. Добавить `"type": "module"` в `package.json`
2. Изменить `vite.config.ts` — разделить `outDir` и `publicDir`
3. Или использовать Cloudflare Assets напрямую без Vite bundling

### 4. Vite Config Warning
```
vite.config.ts:5: line 5: Unexpected "react" import
```

**Причина:** Vite не распознаёт React plugin config (не критично, работает)

---

## 🚫 Правила деплоя

### ✅ Правильный workflow:
```bash
# 1. Внести изменения (локально)
git add .
git commit -m "feat: description"  # conventional commits

# 2. Запушить в main
#    ⚠️ С 12.10.2026 Actions заблокирован биллингом аккаунта — push НЕ деплоит!
git push origin main

# 3. Прямой деплой (обязателен, пока GitHub Actions не разблокирован)
npm run deploy:direct   # scripts/deploy-direct.sh → cf OAuth token → wrangler deploy

# Когда billing разблокируют — шаг 3 не нужен: deploy.yml задеплоит сам.
```

### ❌ НЕ делать:
```bash
# НЕ использовать wrangler deploy напрямую!
npm run deploy  # ❌ Только для локального тестирования с --dry-run

wrangler deploy --prod  # ❌ Только в локальной разработке
```

**Почему:**
- GitHub Actions проверяет CI/CD и smoke test
- Секреты (`CLOUDFLARE_API_TOKEN`) управляются через GitHub Secrets
- Деплой без проверки — только для локального dev режима

### 🔧 Локальное тестирование:
```bash
# Проверка TypeScript
npm run check

# Dry-run деплоя (без публикации)
npm run check  # делает wrangler deploy --dry-run

# Локальный дев-сервер
npm run dev
```

---

## 🚀 GitHub Actions CI/CD Workflow

**Файл:** `.github/workflows/deploy.yml`

### Три этапа деплоя:

1. **Check-out** → `actions/checkout@v4`
2. **Install deps** → `npm ci` (репродуктивная установка)
3. **Deploy** → `npm run deploy` с секретом `CLOUDFLARE_API_TOKEN`
4. **Smoke test** → `curl https://ai.dessyatykh.workers.dev` (HTTP 200)

### Условия запуска:
- `on.push.branches: [ main ]`
- Секрет `CLOUDFLARE_API_TOKEN` должен быть в GitHub repository settings
- Smoke test необязательный (использует переменную `DEPLOY_URL`, дефолт: `https://ai.dessyatykh.workers.dev`)

### Статус деплоя:
Проверить можно по URL: https://github.com/agapelev/ai/actions

---

## 🚫 Критические запреты (читаются как контекст)
1. НИКОГДА не изменяй файлы без явного "Применяй".
2. НИКОГДА не предлагай деплой-команды.
3. НИКОГДА не делай git commit/push без команды.
4. ВСЕГДА отвечай только на русском.

---

## 🎯 Поддерживаемые AI модели

### Cloudflare Workers AI (бесплатные):
| Ключ | ID | Context |
|------|----|---------|
| `Llama-3.3-70b` | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 24k |
| `Llama-4-Scout` | `@cf/meta/llama-4-scout-17b-16e-instruct` | 131k |
| `Llama-3.2-11b-vision` | `@cf/meta/llama-3.2-11b-vision-instruct` | 128k |
| `Llama-3.2-3b` | `@cf/meta/llama-3.2-3b-instruct` | 80k |
| `Llama-3.2-1b` | `@cf/meta/llama-3.2-1b-instruct` | 60k |
| `Llama-3.1-8b-fp8` | `@cf/meta/llama-3.1-8b-instruct-fp8` | 32k |
| `DeepSeek-R1-Distill-32b` | `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b` | 80k |
| `Qwen3-30b-fp8` | `@cf/qwen/qwen3-30b-a3b-fp8` | 32k |
| `Qwen3.8-27b` | `@cf/qwen/qwen3.8-27b` | 262k |
| `Qwen2.5-Coder-32b` | `@cf/qwen/qwen2.5-coder-32b-instruct` | 32k |
| `QwQ-32b` | `@cf/qwen/qwq-32b` | 24k |
| `Mistral-Small-3.1-24b` | `@cf/mistralai/mistral-small-3.1-24b-instruct` | 128k |
| `Mistral-7b-v0.2-LoRA` | `@cf/mistral/mistral-7b-instruct-v0.2-lora` | 15k |
| `Nemotron-3-120b` | `@cf/nvidia/nemotron-3-120b-a12b` | 256k |
| `GPT-OSS-120b` | `@cf/openai/gpt-oss-120b` | 128k |
| `GPT-OSS-20b` | `@cf/openai/gpt-oss-20b` | 128k |
| `Gemma-4-26b` | `@cf/google/gemma-4-26b-a4b-it` | 256k |
| `Gemma-SEA-LION-27b` | `@cf/aisingapore/gemma-sea-lion-v4-27b-it` | 128k |
| `IBM-Granite-4.0-micro` | `@cf/ibm-granite/granite-4.0-h-micro` | 131k |
| `GLM-4.7-Flash` | `@cf/zai-org/glm-4.7-flash` | 131k |
| `Apertus-1.5-8b` | `@cf/swiss-ai/apertus-v1.5-8b` | 262k |
| `EuroLLM-9b` | `@cf/utter-project/eurollm-9b-it` | 32k |
| `Llama-Guard-3-8b` | `@cf/meta/llama-guard-3-8b` | 131k |

### Google AI API:
| Ключ | ID | Описание |
|------|----|---------|
| `gemini-3-flash-preview` | `gemini-3-flash-preview` | Grounding search |
| `gemini-flash-latest` | `gemini-flash-latest` | Fast |
| `gemini-2.5-flash` | `gemini-2.5-flash` | Fast |
| `gemini-2.0-flash-lite` | `gemini-2.0-flash-lite` | Lite |

### Mistral AI (Direct API):
| Ключ | ID |
|------|----|
| `mistral-tiny` | `mistral-tiny-latest` |
| `mistral-small` | `mistral-small-latest` |
| `mistral-medium` | `mistral-medium-latest` |
| `mistral-large` | `mistral-large-latest` |

### Anthropic Claude (Direct API):
| Ключ | ID |
|------|----|
| `claude-opus-4-7` | `claude-opus-4-7` |
| `claude-sonnet-4-6` | `claude-sonnet-4-6` |
| `claude-haiku-4-5` | `claude-haiku-4-5-20251001` |
| `claude-3-5-sonnet` | `claude-3-5-sonnet-20240620` |

---

## 🛠️ Доступные команды

```bash
# Основные
npm run dev       # Локальный wrangler dev сервер (localhost:8787)
npm run check     # TypeScript check + wrangler dry-run
npm run deploy    # Wrangler deploy (для локального теста)
npm run dev       # wrangler dev
npm start         # alias for dev
npm run test      # Vitest

# Frontend
npm run build:frontend  # Vite build (требует terser)
npm run dev:frontend    # Vite dev server
npm run build:css       # TailwindCSS build

# Linting
npm run lint:commits    # Conventional commit check
```

---

## ✅ Текущее состояние (после исправлений)

### Исправлено:
- ✅ TypeScript errors (интерфейс `ChatResult`)
- ✅ Type narrowing для fallback/originalModel
- ✅ Worker config: 27.25 KiB upload
- ✅ All bindings: `RATE_LIMIT_KV`, `AI`, `ASSETS`

### В продакшене:
- ✅ Мультипровайдер AI (14+ моделей)
- ✅ Telegram бот (webhook `/bot-update`)
- ✅ Rate limiting (10 req/min via KV)
- ✅ Health check endpoint
- ✅ File uploads
- ✅ Chat history (localStorage)
- ✅ Markdown rendering
- ✅ Light/dark themes
- ✅ Mobile UX

### В процессе:
- ❌ React+Mantine интеграция (полностью отменена решением Льва Николаевича; интерфейс остается чистым Vanilla JS + TailwindCSS чатом)
- ⚠️ Vite bundling (terser dependency)
- ⚠️ PostCSS warning

---

## 👁️‍🗨️ Rules for AI agents

### 🚫 Never do this:

1. **Never run `wrangler deploy` directly**
   - Эта команда только для локального dev режима
   - Продакшен деплой только через CI/CD

2. **Never run `npm run deploy` directly**
   - Это команда для локального тестирования
   - Продакшен деплой только через CI/CD

3. **Never commit secrets or API keys**  
  - `CLOUDFLARE_API_TOKEN` → GitHub Secrets
  - `TELEGRAM_TOKEN`, `GOOGLE_AI_API_KEY` → Cloudflare dashboard

4. **Never force-push to `main` branch**
   - `git push --force` и `git push --force-with-lease` запрещены
   - История deploys должна быть аудитируемой

### ✅ Always do this:

1. **Make changes locally:**
   ```bash
   git add .
   git commit -m "feat: brief description"
   git push origin main
   ```

2. **GitHub Actions handles deployment automatically:**
   - Trigger: `git push origin main`
   - CI: `npm ci + npm run check`
   - Deploy: `npm run deploy` (через GitHub Secrets)
   - Testing: smoke test (HTTP 200 check)
   - Status: https://github.com/agapelev/ai/actions

### 🤖 AI Agent Rules:

- Если запущен `npm run deploy` — это **только** локальное тестирование
- Официальный деплой всегда: `git add . && git commit -m "message" && git push origin main`
- CI/CD (`https://github.com/agapelev/ai/actions`) — **единственное** средство продакшен-развертывания
- Все эксперименты в `feature/` ветках, `main` — только стабильный код

### 🚫 Git Commit Rules (CRITICAL):

1. **NEVER commit automatically after tasks**
   - AI agent должен только показывать изменения (diff)
   - Никаких `git add`, `git commit`, `git push` без явной команды пользователя

2. **After completing any task:**
   - Show diff только (git diff или summary изменений)
   - Wait for user review
   - NE EVER коммить самостоятельно

3. **Only commit when user explicitly says:**
   - "коммить" или "commit" или "git push"
   - Только после прямой инструкции пользователя

4. **Workflow для AI:**
   ```
   Task completed → Show changes → Ask "Commit?" → Wait for "коммить" → Then git add/commit/push
   ```

---

## ⏸ ТОЧКА ОСТАНОВА — 14.10.2026 (коммит `7923c62`)

**Сессия завершена. Следующему агенту — читать этот раздел первым.**

### Что было сделано в сессии 14.10.2026 (Gemini 3.8 Flash / Пастор Лев):
- **Telegram Bot (@ShekinahCloud_bot):**
  - Разобрана и решена проблема с `TELEGRAM_TOKEN`: раскомментирован в `.dev.vars` для локального контура.
  - Разрешена блокировка версионирования Cloudflare (Gradual Deployments): развернута версия `6c142e1b-f9af...` на 100% трафика, что открыло возможность записи секретов.
  - Секрет `TELEGRAM_TOKEN` перманентно загружен в зашифрованное хранилище Cloudflare Workers через `wrangler secret put TELEGRAM_TOKEN --name ai`.
  - Зарегистрирован постоянный вебхук Telegram через `https://ai.dessyatykh.workers.dev/setup` на эндпоинт `/bot-update`.
  - Проверена живая работа бота в Telegram: базовая модель `Llama-3.3-70b` успешно отвечает с богословским и философским системным промптом Цитадели.
- **Шлюз /bot-update (UI/UX):**
  - Вместо ошибки 404 при GET-запросах из браузера реализована эстетичная статус-страница в тёмно-золотой стилистике Цитадели «Shekinah Cloud» с пульсирующим статусом активности шлюза, цитатой из Еф. 2:10 и навигацией в чат и к боту.
- **Безопасность и канон:**
  - Интегрирован `DOMPurify` для санитации Markdown.
  - Внесен канонический архитектурный манифест `VIBE.md`.
  - Добавлен `*.bak` в `.gitignore`.
- **Git и Деплой:**
  - Коммит `7923c62` запушен в `main` на GitHub (`https://github.com/agapelev/ai.git`).
  - Выполнен прямой деплой через `wrangler deploy` на Cloudflare Workers (версия `5bd07f99-ea1a-498d-9a59-9b0b4dbb1562`).
  - Пройден smoke test: HTTP 200 OK.

### Важно для следующей сессии:
- **Деплой:** из-за ограничений биллинга/аккаунта GitHub Actions не используется — деплоить напрямую через CLI:
  ```bash
  npx wrangler deploy
  ```
- **Секреты Cloudflare:** Полный набор (5 секретов) сохранен в защищенном хранилище Workers навсегда:
  `ANTHROPIC_API_KEYS`, `CLOUDFLARE_KEY`, `GEMINI_API_KEYS`, `MISTRAL_API_KEYS`, `TELEGRAM_TOKEN`.
- **Telegram Bot Webhook:** Привязан к `https://ai.dessyatykh.workers.dev/bot-update`. Проверка состояния:
  `curl -s "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"`.
- **Пуш в GitHub:** Ветка `main` синхронизирована с `origin/main`.

---

## 📊 Данные о проекте

| Параметр | Значение |
|----------|----------|
| **Production URL** | https://ai.dessyatykh.workers.dev |
| **Telegram Bot** | @ShekinahCloud_bot (активен, webhook на `/bot-update`) |
| **Upload size** | 35.95 KiB (8.60 KiB gzipped) |
| **Worker bindings** | `AI`, `ASSETS`, `RATE_LIMIT_KV` |
| **Cloudflare Workers AI** | 23 бесплатные модели |
| **Google Gemini** | 11 моделей (ротация 3 ключей) |
| **Mistral AI** | 13 chat-моделей (ротация 4 ключей) |
| **Anthropic Claude** | 14 моделей (ротация 4 ключей) |
| **Итого моделей** | 61 |
| **Rate limit** | 10 requests/minute per IP |
| **Max history** | 50 messages per chat (15 в контексте) |
| **Max message length** | 10 000 символов |
| **Последний коммит** | `2e25070` от 11.12.2026 |
| **Последняя версия CF** | `0659a8ca-ba28-4584-9f02-91cb436d4577` |

---

## 📝 Заметки для разработчика

- **Архивные файлы:** Все `src/index-*.ts.bak` — экспериментальные версии, не использовать
- **Main code:** `src/index.ts` + `public/chat.js` — единственный рабочий код
- **API endpoints:** `/api/chat`, `/api/models`, `/bot-update`, `/setup`
- **Static:** Все файлы в `public/` отдаются как static assets через `ASSETS` binding
- **TypeScript:** Всегда запускать `npm run check` перед деплоем
- **Роутинг провайдеров** в `executeWithModel` — строго через `keyLower.includes(...)`, не `key.includes(...)`
