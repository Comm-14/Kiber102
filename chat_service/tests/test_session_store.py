import pytest

from chat_service.app.dependencies import SessionStateStore


def test_transfer_guest_history_to_user():
    store = SessionStateStore(redis_url=None, max_messages=5)

    # Simulate guest history stored under guest:<id>
    guest_id = "100"
    user_id = "42"
    guest_key = f"guest:{guest_id}"
    user_key = f"user:{user_id}"

    # Append a few messages to guest history
    store.append(guest_key, "Мне приснился клоун", "Интересный сон про клоуна")
    store.append(guest_key, "Еще одно сообщение", "Бот ответил")

    # Ensure guest history exists
    guest_history = store.read(guest_key)
    assert len(guest_history) == 2

    # Transfer history to user
    transferred = store.transfer_history(guest_id, user_id)
    assert transferred, "transfer_history должна вернуть список перенесенных сообщений"

    # After transfer, guest history should be removed
    guest_after = store.read(guest_key)
    assert guest_after == []

    # User history should contain transferred messages (most recent first)
    user_history = store.read(user_key)
    assert len(user_history) == 2
    assert any("клоун" in item.get("user", "") for item in user_history)


if __name__ == "__main__":
    pytest.main([__file__])
