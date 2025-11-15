"""
Динамический менеджер диалогов, где LLM сама определяет действия на основе намерений пользователя.
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from typing import List, Optional

logger = logging.getLogger(__name__)


@dataclass
class DialogAction:
    """Действие, которое должен выполнить ассистент."""
    action_type: str  # "ask_question", "give_interpretation", "explore_more", "close", "continue"
    confidence: float  # Уверенность в действии (0.0-1.0)
    reasoning: str  # Обоснование действия
    suggested_questions: List[str]  # Предложенные вопросы (если action_type == "ask_question")
    should_interpret: bool  # Готов ли дать интерпретацию
    user_intent: str  # Намерение пользователя: "wants_to_tell_more", "wants_quick_answer", "wants_deep_analysis", "wants_to_end"


class DynamicDialogManager:
    """Динамический менеджер, который использует LLM для определения действий."""
    
    def __init__(self, llm_client=None):
        """Инициализация с опциональным LLM клиентом для анализа намерений."""
        self.llm_client = llm_client
    
    def is_dream_related(self, message: str, history: List[dict[str, str]]) -> bool:
        """Определяет, является ли сообщение связанным со снами."""
        msg_lower = message.lower().strip()
        
        # Ключевые слова, связанные со снами
        dream_keywords = [
            'сон', 'сны', 'сновидение', 'сновидения', 'приснилось', 'приснился', 
            'приснилась', 'приснились', 'видел во сне', 'видела во сне',
            'снилось', 'снился', 'снилась', 'снились', 'сонник', 'интерпретация',
            'значение сна', 'что значит сон', 'объясни сон', 'толкование', 'толковать',
            'расшифровать', 'расшифровка', 'объясни что значит', 'что означает',
            'во сне', 'во снах', 'мой сон', 'мои сны', 'этот сон', 'эти сны'
        ]
        
        # Если в сообщении есть ключевые слова о снах - точно релевантно
        if any(keyword in msg_lower for keyword in dream_keywords):
            return True
        
        # Если есть история с упоминаниями снов - считаем релевантным
        if history:
            history_text = ' '.join([h.get('user', '') + ' ' + h.get('bot', '') for h in history[-3:]])
            history_lower = history_text.lower()
            if any(keyword in history_lower for keyword in dream_keywords):
                return True
        
        # Общие вопросы без контекста - не о снах
        general_questions = [
            'как дела', 'что нового', 'как жизнь', 'что делаешь', 'как поживаешь',
            'который час', 'какая погода', 'что на ужин', 'что приготовить',
            'как приготовить', 'рецепт', 'где купить', 'сколько стоит',
            'кто такой', 'когда', 'где находится', 'как добраться',
            'привет', 'здравствуй', 'добрый день', 'добрый вечер', 'доброе утро'
        ]
        
        if any(question in msg_lower for question in general_questions):
            if not history:
                return False
            history_text = ' '.join([h.get('user', '') + ' ' + h.get('bot', '') for h in history[-3:]])
            history_lower = history_text.lower()
            if not any(keyword in history_lower for keyword in dream_keywords):
                return False
        
        # Если это первое сообщение без ключевых слов - вероятно не о снах
        if not history:
            return False
        
        # По умолчанию для сообщений с историей - считаем релевантным
        return True
    
    def analyze_user_intent(
        self, 
        message: str, 
        history: List[dict[str, str]],
        previous_sessions: List[dict] = None
    ) -> DialogAction:
        """
        Анализирует намерения пользователя и определяет, что делать дальше.
        
        Использует простой эвристический анализ, но может быть расширен через LLM.
        """
        # Валидация входных данных
        if not message or not message.strip():
            return DialogAction(
                action_type="continue",
                confidence=0.5,
                reasoning="Пустое сообщение",
                suggested_questions=["Расскажи о своем сне"],
                should_interpret=False,
                user_intent="wants_to_tell_more"
            )
        
        # Ограничиваем длину для анализа (слишком длинные сообщения обрабатываем как есть)
        msg_lower = message.lower().strip()
        history_text = " ".join([h.get('user', '') + ' ' + h.get('bot', '') for h in history[-3:]])
        
        # Анализ намерений пользователя
        user_intent = self._detect_user_intent(msg_lower, history_text, len(history))
        
        # Определение действия на основе намерения и контекста
        action = self._determine_action(user_intent, message, history, previous_sessions)
        
        return action
    
    def _detect_user_intent(
        self, 
        message: str, 
        history_text: str, 
        history_length: int
    ) -> str:
        """Определяет намерение пользователя."""
        msg_lower = message.lower()
        
        # Проверяем, является ли это уточняющим вопросом
        if self._is_followup_question(message, history_text):
            return "wants_deep_analysis"  # Уточнение интерпретации
        
        # Признаки желания рассказать больше
        wants_to_tell_more_signals = [
            'еще', 'также', 'также было', 'еще один', 'кроме того',
            'хочу рассказать', 'есть еще', 'добавлю', 'забыл сказать',
            'и еще', 'также приснилось'
        ]
        
        # Признаки желания быстрого ответа
        wants_quick_answer_signals = [
            'быстро', 'кратко', 'коротко', 'в двух словах', 'суть',
            'главное', 'просто объясни', 'что это значит', 'значение',
            'быстрый ответ'
        ]
        
        # Признаки желания глубокого анализа
        wants_deep_analysis_signals = [
            'подробно', 'детально', 'глубоко', 'разобраться', 'понять',
            'анализ', 'интерпретация', 'что это значит', 'почему',
            'объясни', 'расскажи подробнее'
        ]
        
        # Признаки желания завершить (улучшенная логика)
        wants_to_end_signals = [
            'до свидания', 'все', 'хватит', 'достаточно', 'закончим', 'закончили',
            'все понятно', 'все ясно', 'спасибо, все'
        ]
        
        # Просто благодарность без желания завершить
        just_thanks = any(word in msg_lower for word in ['спасибо', 'благодарю', 'спасибо большое'])
        if just_thanks:
            # Если благодарность короткая и без продолжения - возможно завершение
            if len(message.strip()) < 20:
                return "wants_to_end"
            # Если благодарность + продолжение - хочет рассказать больше
            return "wants_to_tell_more"
        
        # Проверяем сигналы завершения
        if any(signal in msg_lower for signal in wants_to_end_signals):
            return "wants_to_end"
        
        if any(signal in msg_lower for signal in wants_quick_answer_signals):
            return "wants_quick_answer"
        
        if any(signal in msg_lower for signal in wants_deep_analysis_signals):
            return "wants_deep_analysis"
        
        if any(signal in msg_lower for signal in wants_to_tell_more_signals):
            return "wants_to_tell_more"
        
        # Если история длинная и есть детали - вероятно готов к интерпретации
        if history_length >= 2 and len(message) > 100:
            return "wants_deep_analysis"
        
        # Если первое сообщение или короткое - вероятно хочет рассказать больше
        if history_length == 0 or len(message) < 50:
            return "wants_to_tell_more"
        
        # По умолчанию - продолжение разговора
        return "wants_to_tell_more"
    
    def _is_followup_question(self, message: str, history_text: str) -> bool:
        """Определяет, является ли сообщение уточняющим вопросом об интерпретации."""
        if not history_text:
            return False
        
        msg_lower = message.lower()
        history_lower = history_text.lower()
        
        # Если последнее сообщение бота было интерпретацией
        if "интерпретац" in history_lower or "значит" in history_lower or "отражает" in history_lower:
            # И текущее сообщение - вопрос
            question_words = ['почему', 'как', 'что', 'зачем', 'объясни', 'расскажи подробнее', 'уточни']
            if any(word in msg_lower for word in question_words):
                return True
        
        return False
    
    def _determine_action(
        self,
        user_intent: str,
        message: str,
        history: List[dict[str, str]],
        previous_sessions: List[dict] = None
    ) -> DialogAction:
        """Определяет действие на основе намерения пользователя."""
        
        history_length = len(history)
        has_enough_info = self._has_enough_information(message, history)
        
        # Обработка очень коротких сообщений (ответы на вопросы)
        if len(message.strip()) < 15 and history_length > 0:
            # Если это ответ на вопрос бота, продолжаем сбор информации
            last_bot_msg = history[-1].get("bot", "").lower()
            if "?" in last_bot_msg or any(word in last_bot_msg for word in ["расскажи", "опиши", "что"]):
                return DialogAction(
                    action_type="continue",
                    confidence=0.7,
                    reasoning="Пользователь дал короткий ответ на вопрос, продолжаем сбор информации",
                    suggested_questions=[],
                    should_interpret=False,
                    user_intent="wants_to_tell_more"
                )
        
        if user_intent == "wants_to_end":
            return DialogAction(
                action_type="close",
                confidence=0.9,
                reasoning="Пользователь хочет завершить разговор",
                suggested_questions=[],
                should_interpret=False,
                user_intent=user_intent
            )
        
        if user_intent == "wants_quick_answer":
            # Даже если информации мало, даем быстрый ответ
            return DialogAction(
                action_type="give_interpretation",
                confidence=0.8,
                reasoning="Пользователь хочет быстрый ответ, даем интерпретацию на основе имеющейся информации",
                suggested_questions=[],
                should_interpret=True,
                user_intent=user_intent
            )
        
        if user_intent == "wants_deep_analysis":
            if has_enough_info:
                return DialogAction(
                    action_type="give_interpretation",
                    confidence=0.9,
                    reasoning="Пользователь хочет глубокий анализ, информации достаточно",
                    suggested_questions=[],
                    should_interpret=True,
                    user_intent=user_intent
                )
            else:
                # Нужно уточнить детали для глубокого анализа
                return DialogAction(
                    action_type="ask_question",
                    confidence=0.7,
                    reasoning="Пользователь хочет глубокий анализ, но нужно уточнить детали",
                    suggested_questions=self._generate_followup_questions(message, history),
                    should_interpret=False,
                    user_intent=user_intent
                )
        
        # wants_to_tell_more или продолжение
        if has_enough_info and history_length >= 2:
            # Есть достаточно информации, можно дать интерпретацию, но пользователь хочет рассказать больше
            # Спрашиваем, готов ли он к интерпретации или хочет продолжить
            return DialogAction(
                action_type="continue",
                confidence=0.6,
                reasoning="Есть достаточно информации, но пользователь хочет рассказать больше. Продолжаем сбор информации или предлагаем интерпретацию",
                suggested_questions=["Хочешь рассказать еще что-то о сне, или готов(а) к интерпретации?"],
                should_interpret=False,
                user_intent=user_intent
            )
        else:
            # Нужно больше информации
            return DialogAction(
                action_type="ask_question",
                confidence=0.8,
                reasoning="Нужно больше информации о сне для качественной интерпретации",
                suggested_questions=self._generate_followup_questions(message, history),
                should_interpret=False,
                user_intent=user_intent
            )
    
    def _has_enough_information(self, message: str, history: List[dict[str, str]]) -> bool:
        """Проверяет, достаточно ли информации для интерпретации."""
        # Простая эвристика: если сообщение длинное или есть история
        total_length = len(message) + sum(len(h.get('user', '')) for h in history)
        
        # Минимум 200 символов информации
        if total_length >= 200:
            return True
        
        # Или минимум 2 сообщения с деталями
        if len(history) >= 2:
            return True
        
        return False
    
    def _generate_followup_questions(self, message: str, history: List[dict[str, str]]) -> List[str]:
        """Генерирует вопросы для уточнения деталей."""
        questions = []
        
        # Проверяем, что уже известно
        known_info = (message + " " + " ".join([h.get('user', '') for h in history])).lower()
        
        # Вопросы в зависимости от того, что уже известно
        if 'эмоц' not in known_info and 'чувств' not in known_info:
            questions.append("Какие эмоции ты испытывал во сне?")
        
        if 'где' not in known_info and 'место' not in known_info:
            questions.append("Где происходило действие во сне?")
        
        if 'кто' not in known_info and 'люди' not in known_info:
            questions.append("Кто был рядом с тобой во сне?")
        
        if 'жизн' not in known_info and 'реальн' not in known_info:
            questions.append("Есть ли связь этого сна с твоей текущей жизненной ситуацией?")
        
        # Если нет специфических вопросов, задаем общий
        if not questions:
            questions.append("Что еще важно в этом сне? Какие детали тебя особенно зацепили?")
        
        return questions[:2]  # Максимум 2 вопроса
    
    def get_dynamic_hint(self, action: DialogAction, history: List[dict[str, str]] = None) -> str:
        """Генерирует подсказку для пользователя на основе действия и контекста."""
        if action.action_type == "ask_question" and action.suggested_questions:
            # Берем первый вопрос как подсказку
            return action.suggested_questions[0]
        
        if action.action_type == "give_interpretation":
            # Если это уточняющий вопрос об интерпретации
            if history and action.user_intent == "wants_deep_analysis":
                return "Задай вопрос об интерпретации или попроси рассказать подробнее"
            return "Подумай: есть ли связь с твоей текущей жизненной ситуацией?"
        
        if action.action_type == "close":
            return "Хочешь обсудить еще что-то или задать вопрос?"
        
        if action.action_type == "continue":
            if action.user_intent == "wants_to_tell_more":
                return "Расскажи больше деталей или задай вопрос"
            return "Продолжай рассказывать или спроси что-то"
        
        return "Расскажи больше о своем сне или задай вопрос"
    
    def build_dynamic_prompt(
        self,
        action: DialogAction,
        user_profile: dict[str, str | None],
        message: str,
        history: List[dict[str, str]],
        emotion: str,
        previous_sessions: List[dict] = None,
        age: int | None = None,
        is_dream_related: bool = True,
        session_count: int = 0,
    ) -> str:
        """Строит динамический промпт на основе определенного действия."""
        
        name = user_profile.get('name') or 'друг'
        is_new_session = len(history) == 0
        
        # История диалога
        history_text = ""
        if history:
            history_text = "\n".join(
                f"Пользователь: {item['user']}\nСонник: {item['bot']}" 
                for item in reversed(history[-3:])
            )
        else:
            history_text = "Это начало разговора."
        
        # Контекст для новой сессии
        new_session_context = ""
        if is_new_session:
            if session_count == 0:
                new_session_context = "Это первая сессия пользователя. Поприветствуй тепло."
            elif session_count > 0:
                new_session_context = f"Пользователь вернулся ({session_count} раз). Это НАЧАЛО НОВОЙ СЕССИИ. Поприветствуй и спроси о новом сне."
        
        # История предыдущих сессий
        previous_context = ""
        if previous_sessions and len(previous_sessions) > 0:
            previous_context = "\n\nПредыдущие сны пользователя (для выявления паттернов):\n"
            for idx, session in enumerate(previous_sessions[-3:], 1):
                session_msg = session.get('message', '')[:100]
                previous_context += f"{idx}. {session_msg}...\n"
            if is_new_session:
                previous_context += "\n⚠️ ВАЖНО: Это НОВАЯ сессия. Используй предыдущие сны только для выявления паттернов, НЕ подводи итоги."
        
        # Инструкции на основе действия
        action_instructions = self._get_action_instructions(action, name)
        
        # Эмоциональный контекст
        emotion_guidance = ""
        if emotion == "negative":
            emotion_guidance = "\n⚠️ ВАЖНО: Пользователь испытывает тревогу. Будь особенно поддерживающим и мягким."
        elif emotion == "positive":
            emotion_guidance = "\n✅ Пользователь в позитивном настроении. Поддержи это состояние."
        
        # Контекст возраста
        age_context = ""
        if age is not None:
            age_context = f"\n- Возраст пользователя: {age} лет (учитывай возрастной контекст)"
        
        prompt = f"""
Ты "ИИ Сонник" — эмпатичный психологический ассистент для интерпретации снов.

{new_session_context}

КОНТЕКСТ ПОЛЬЗОВАТЕЛЯ:
- Имя: {name}{age_context}
- История текущего диалога:
{history_text}
{previous_context}

{emotion_guidance}

АНАЛИЗ СИТУАЦИИ:
{action.reasoning}

НАМЕРЕНИЕ ПОЛЬЗОВАТЕЛЯ: {action.user_intent}

ТВОЯ ЗАДАЧА:
{action_instructions}

СООБЩЕНИЕ ПОЛЬЗОВАТЕЛЯ: {message}

ОТВЕТЬ:
1. Естественно и по-человечески, как живой собеседник
2. Учитывай намерение пользователя ({action.user_intent})
3. Длина: 2-4 абзаца
4. Говори на "ты", дружелюбно
5. Используй имя "{name}" естественно (1-2 раза)
6. Будь гибким - если пользователь хочет рассказать больше, поддержи его. Если хочет быстрый ответ - дай его.

Помни: Ты не скриптовый бот, а думающий собеседник. Адаптируйся к намерениям пользователя.
"""
        return prompt.strip()
    
    def _get_action_instructions(self, action: DialogAction, name: str) -> str:
        """Получает инструкции для конкретного действия."""
        
        if action.action_type == "ask_question":
            questions_text = "\n".join(f"- {q}" for q in action.suggested_questions)
            return f"""
Задай 1-2 уточняющих вопроса, чтобы лучше понять сон пользователя.
Предложенные вопросы (используй как вдохновение, но формулируй естественно):
{questions_text}

Будь любопытным, но не навязчивым. Покажи, что тебе интересно понять сон пользователя.
"""
        
        if action.action_type == "give_interpretation":
            return f"""
Дай психологическую интерпретацию сна БЕЗ эзотерики и мистики.

Включи:
- Связь сна с реальной жизнью пользователя
- Возможные психологические значения
- 1-2 практических шага для рефлексии

Будь конкретным, поддерживающим и эмпатичным. Избегай общих фраз.
"""
        
        if action.action_type == "continue":
            return f"""
Пользователь хочет рассказать больше. Поддержи его, покажи интерес.
Можешь задать уточняющий вопрос или просто показать, что слушаешь внимательно.
Если чувствуешь, что информации уже достаточно - можешь мягко предложить интерпретацию.
"""
        
        if action.action_type == "close":
            return f"""
Пользователь хочет завершить разговор. Подведи итоги, поддержи его.
Пригласи вернуться с новыми снами. Будь теплым и дружелюбным.
"""
        
        return "Продолжай естественный разговор, адаптируясь к намерениям пользователя."

