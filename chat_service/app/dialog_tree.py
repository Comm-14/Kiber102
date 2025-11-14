from __future__ import annotations

from dataclasses import dataclass
from typing import List


@dataclass(frozen=True)
class DialogStep:
    key: str
    system_prompt: str
    follow_up: str
    hint: str  # Подсказка для пользователя


STEPS: List[DialogStep] = [
    DialogStep(
        key="greeting",
        system_prompt="Поприветствуй пользователя по имени и поблагодари за доверие.",
        follow_up="Спроси, какой сон сегодня его особенно зацепил.",
        hint="Расскажи о своем сне: что ты видел, какие эмоции испытывал?",
    ),
    DialogStep(
        key="exploration",
        system_prompt="Уточни ключевые детали сна: эмоции, образы, контекст жизни.",
        follow_up="Сформулируй 1–2 мягких вопроса для прояснения переживаний.",
        hint="Опиши детали: где происходило действие? Кто был рядом? Что ты чувствовал?",
    ),
    DialogStep(
        key="analysis",
        system_prompt="Дай психологическую интерпретацию без мистики, упоминая личные цели.",
        follow_up="Предложи практические шаги по самоподдержке и рефлексии.",
        hint="Подумай: есть ли связь с твоей текущей жизненной ситуацией?",
    ),
    DialogStep(
        key="closing",
        system_prompt="Подведи итоги разговора и поддержи пользователя.",
        follow_up="Пригласи вернуться с новыми снами.",
        hint="Хочешь обсудить еще что-то или задать вопрос?",
    ),
]


class DialogManager:
    def __init__(self, steps: List[DialogStep] | None = None) -> None:
        self.steps = steps or STEPS

    def stage_for_turn(self, turn_index: int) -> DialogStep:
        idx = min(turn_index, len(self.steps) - 1)
        return self.steps[idx]

    def should_advance_stage(
        self, current_step: DialogStep, history: List[dict[str, str]], user_message: str
    ) -> bool:
        """Определяет, нужно ли переходить на следующий этап на основе контекста."""
        msg_lower = user_message.lower()
        
        # Если пользователь задает вопрос о значении - переходим к exploration
        if current_step.key == "greeting":
            if any(word in msg_lower for word in ['почему', 'что значит', 'как понять', 'объясни']):
                return True
        
        # Если пользователь дал достаточно деталей - переходим к анализу
        if current_step.key == "exploration":
            if len(user_message) > 150 and len(history) >= 1:
                return True
            # Если пользователь явно просит интерпретацию
            if any(word in msg_lower for word in ['что это значит', 'интерпретация', 'объясни']):
                return True
        
        # Если пользователь благодарит или прощается - переходим к завершению
        if current_step.key == "analysis":
            if any(word in msg_lower for word in ['спасибо', 'понял', 'ясно', 'до свидания']):
                return True
        
        return False

    def next_step(
        self, history: List[dict[str, str]], user_message: str = ""
    ) -> DialogStep:
        """Определяет следующий этап на основе истории и последнего сообщения пользователя."""
        turn_count = len(history)
        
        # Если есть история, проверяем текущий этап
        if turn_count > 0:
            current_step = self.stage_for_turn(turn_count - 1)
            
            # Проверяем, нужно ли перейти на следующий этап
            if self.should_advance_stage(current_step, history, user_message):
                next_idx = min(
                    self.steps.index(current_step) + 1, len(self.steps) - 1
                )
                return self.steps[next_idx]
        
        # Иначе следуем линейному флоу
        return self.stage_for_turn(turn_count)
