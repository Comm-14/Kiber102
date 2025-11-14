from payment_service.app.integration import create_payment_payload, mark_payment_paid


def test_mock_payment_flow():
    payload = create_payment_payload(amount=199.0, description="Support", user_id=7)
    assert "invoice_id" in payload and "payment_url" in payload
    payment = mark_payment_paid(payload["invoice_id"])
    assert payment is not None
    assert payment.status == "paid"
