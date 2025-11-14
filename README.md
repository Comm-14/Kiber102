project-root/  # Корневая директория проекта: содержит общие конфигурации и скрипты.
├── api_gateway/  # Микросервис: API Gateway (FastAPI) — единая точка входа, роутинг, аутентификация.
│   ├── app/  # Основная логика приложения.
│   │   ├── __init__.py  # Инициализация пакета.
│   │   ├── main.py  # Точка входа: запуск FastAPI приложения, настройка роутеров и WebSockets.
│   │   ├── routes.py  # Определение эндпоинтов: роутинг к другим сервисам (например, /auth -> User Service).
│   │   ├── auth.py  # Логика аутентификации: JWT-токены, валидация запросов.
│   │   └── dependencies.py  # Зависимости: инъекция (например, для rate-limiting).
│   ├── config/  # Конфигурационные файлы.
│   │   └── settings.py  # Настройки: переменные окружения (DATABASE_URL, JWT_SECRET и т.д.).
│   ├── tests/  # Тесты для сервиса.
│   │   └── test_routes.py  # Unit- и интеграционные тесты (Pytest).
│   ├── requirements.txt  # Зависимости: fastapi, uvicorn, pydantic и т.д.
│   └── Dockerfile  # Docker-файл для контейнеризации сервиса.
├── user_service/  # Микросервис: User Service (FastAPI) — управление пользователями, авторизация, контекст.
│   ├── app/  # Основная логика.
│   │   ├── __init__.py
│   │   ├── main.py  # Запуск приложения, настройка роутеров.
│   │   ├── routes.py  # Эндпоинты: /users (CRUD), /auth (авторизация по телефону).
│   │   ├── models.py  # Pydantic-модели для валидации данных (User, Session).
│   │   ├── crud.py  # Операции с БД: create/read/update/delete для пользователей и сессий.
│   │   └── db.py  # Подключение к PostgreSQL via SQLAlchemy.
│   ├── config/  # Конфигурации.
│   │   └── settings.py  # Настройки: DATABASE_URL и т.д.
│   ├── tests/  # Тесты.
│   │   └── test_crud.py  # Тесты для операций с БД.
│   ├── requirements.txt  # Зависимости: fastapi, sqlalchemy, psycopg2.
│   └── Dockerfile  # Контейнеризация.
├── chat_service/  # Микросервис: Chat Service (FastAPI) — обработка диалогов, интеграция с GigaChat, ASR/TTS.
│   ├── app/  # Основная логика.
│   │   ├── __init__.py
│   │   ├── main.py  # Запуск, настройка роутеров и WebSockets для чата.
│   │   ├── routes.py  # Эндпоинты: /chat (обработка сообщений), /asr (распознавание речи), /tts (синтез речи).
│   │   ├── llm.py  # Интеграция с GigaChat: формирование промптов, вызов API.
│   │   ├── dialog_tree.py  # Логика дерева диалогов: state machine для эмпатичного флоу.
│   │   ├── asr_tts.py  # Функции для ASR (speech_recognition) и TTS (gtts).
│   │   └── dependencies.py  # Зависимости: для Redis (состояния сессий).
│   ├── config/  # Конфигурации.
│   │   └── settings.py  # Ключи API (GigaChat), REDIS_URL.
│   ├── tests/  # Тесты.
│   │   └── test_llm.py  # Тесты для промптов и диалогов.
│   ├── requirements.txt  # Зависимости: fastapi, gigachat-api, speech_recognition, gtts, redis.
│   └── Dockerfile  # Контейнеризация.
├── payment_service/  # Микросервис: Payment Service (FastAPI) — интеграция с Робокасса.
│   ├── app/  # Основная логика.
│   │   ├── __init__.py
│   │   ├── main.py  # Запуск, роутеры.
│   │   ├── routes.py  # Эндпоинты: /pay (инициация платежа), /callback (обработка от Робокасса).
│   │   └── integration.py  # Логика API Робокасса: формирование форм, валидация callbacks.
│   ├── config/  # Конфигурации.
│   │   └── settings.py  # Ключи Робокасса.
│   ├── tests/  # Тесты.
│   │   └── test_integration.py  # Mock-тесты для платежей.
│   ├── requirements.txt  # Зависимости: fastapi, requests (для API).
│   └── Dockerfile  # Контейнеризация.
├── frontend/  # Фронтенд: React-приложение для веб-страницы.
│   ├── src/  # Исходный код.
│   │   ├── components/  # Компоненты: ChatWindow.jsx (окно чата), AuthForm.jsx (форма авторизации).
│   │   ├── pages/  # Страницы: Home.jsx (основная страница с чатом).
│   │   ├── services/  # API-клиенты: api.js (Axios для вызовов API Gateway).
│   │   ├── App.jsx  # Корневой компонент.
│   │   └── index.jsx  # Точка входа.
│   ├── public/  # Статические файлы: index.html, иконки (луна, звезды для тематики).
│   ├── tailwind.config.js  # Конфигурация Tailwind CSS для стилей.
│   ├── package.json  # Зависимости: react, axios, socket.io-client.
│   └── Dockerfile  # Контейнеризация (для Nginx или build).
├── telegram_bot/  # Telegram-бот: Aiogram для зеркальной логики.
│   ├── bot/  # Основная логика.
│   │   ├── __init__.py
│   │   ├── main.py  # Запуск бота, диспетчер.
│   │   ├── handlers.py  # Обработчики: /start, сообщения, голос (ASR).
│   │   └── integrations.py  # Вызовы API Gateway для чата и контекста.
│   ├── config/  # Конфигурации.
│   │   └── settings.py  # BOT_TOKEN, API_GATEWAY_URL.
│   ├── requirements.txt  # Зависимости: aiogram, requests.
│   └── Dockerfile  # Контейнеризация.
├── db/  # База данных: скрипты для PostgreSQL.
│   ├── migrations/  # Миграции (Alembic): версии для схем (users, sessions, payments).
│   ├── schema.sql  # Начальная схема БД (таблицы, индексы).
│   └── alembic.ini  # Конфигурация Alembic.
├── docs/  # Документация: описания, диаграммы.
│   ├── architecture.md  # Описание архитектуры.
│   └── api_docs.md  # Swagger/OpenAPI для эндпоинтов.
├── .env  # Переменные окружения: общие (DATABASE_URL, API_KEYS).
├── docker-compose.yml  # Оркестрация: запуск всех сервисов, PostgreSQL, Redis, RabbitMQ.
├── README.md  # Общий обзор: инструкции по запуску, установке.
└── requirements.txt  # Общие зависимости (если нужно для скриптов).