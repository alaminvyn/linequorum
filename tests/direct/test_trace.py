import json
import os
from hashlib import sha256
from pathlib import Path

from conftest import balance, caption, doc, row


def save_trace(name, stages):
    if os.getenv("LINEQUORUM_CAPTURE") == "1":
        path = Path("src/reviewer") / (name + ".json")
        path.parent.mkdir(exist_ok=True)
        content = {
            "provenance": "GenLayer direct mode with replayed validator callbacks and mocked model responses",
            "sourceSha256": sha256(Path("contracts/linequorum.py").read_bytes()).hexdigest(),
            "initial": 1, "stages": stages,
        }
        path.write_text(json.dumps(content, indent=2) + "\n")


def test_service_trace(ledger):
    caption(ledger)
    stages = []

    def capture(label, explanation, invoice="INV-803", request=None):
        stages.append({"label": label, "explanation": explanation, "invoice": invoice,
                       "request": request, "state": ledger.state()})

    capture("Evidence registered", "The buyer ordered 10 hours. The receiver signed for 6 and the supplier invoiced 8.")
    ledger.model(E01="match")
    partial = ledger.decide("INV-803", "RUN-001")
    assert ledger.vm.run_validator() is True
    first = partial["authorization"]
    before = ledger.state()
    assert balance(before, "invoice", "INV-803", "01") == {
        "unit": "MIN", "recorded": 480, "reconciled": 360, "residual": 120, "held": 120, "disputed": 0, "credited": 0,
    }
    assert before["authorizations"][first]["allocations"][0]["value"] == 75000
    capture("Partial approval", "The semantic edge links three descriptions. The contract consumes 6 acknowledged hours and holds the remaining 2.", request="RUN-001")
    with ledger.vm.expect_revert("Reconciliation request already used"):
        ledger.decide("INV-803", "RUN-001")
    assert ledger.state() == before
    retry = ledger.decide("INV-803", "RUN-002")
    assert "authorization" not in retry and retry["outcomes"][0]["reason"] == "receipt_exhausted"
    capture("Duplicate blocked", "The replayed request ID reverts. A fresh request finds zero receipt capacity to consume.", request="RUN-002")

    ledger.register("invoice", doc("INV-804", row("01", "Studio voice-over recording", 2)))
    ledger.register("receipt", doc("GRN-219", row("01", "Caption alignment, second acceptance", 2, receipt=True)))
    ledger.model(E01="incompatible")
    mismatch = ledger.decide("INV-804", "RUN-003")
    assert ledger.vm.run_validator() is True and mismatch["outcomes"][0]["reason"] == "incompatible"
    assert balance(ledger.state(), "receipt", "GRN-219", "01")["residual"] == 120
    capture("Mismatch held", "Voice-over recording and caption timing are different services. The second receipt retains 2 hours of capacity.", "INV-804", "RUN-003")

    ledger.register("invoice", doc("INV-805", row("01", "Timed subtitle adjustment", 12)))
    excess = ledger.decide("INV-805", "RUN-004")
    assert excess["outcomes"][0]["reason"] == "invoice_exceeds_order" and "authorization" not in excess
    capture("Over-invoice held", "A 12-hour invoice exceeds the entire 10-hour purchase order and consumes zero receipt capacity.", "INV-805", "RUN-004")

    ledger.model(E01="match")
    completion = ledger.decide("INV-803", "RUN-005")
    assert ledger.vm.run_validator() is True and completion["outcomes"][0]["allocated"] == 120
    assert balance(ledger.state(), "invoice", "INV-803", "01")["reconciled"] == 480
    capture("Later receipt applied", "The independent second acknowledgment allows the remaining 2 hours on the original invoice to reconcile.", request="RUN-005")
    with ledger.vm.expect_revert("Only the authorized supplier"):
        ledger.write("buyer", "redeem", first)
    ledger.write("supplier", "redeem", first)
    with ledger.vm.expect_revert("Authorization is unavailable"):
        ledger.write("supplier", "redeem", first)
    ledger.write("supplier", "propose_credit", completion["authorization"], "CN-11", "Reverse second acceptance allocation")
    with ledger.vm.expect_revert("Participant role is not authorized"):
        ledger.write("supplier", "resolve_credit", "CN-11", True)
    ledger.write("buyer", "resolve_credit", "CN-11", True)
    with ledger.vm.expect_revert("Authorization cannot be reversed"):
        ledger.write("supplier", "propose_credit", completion["authorization"], "CN-12", "Try to reverse twice")
    readback = ledger.state()
    assert balance(readback, "invoice", "INV-803", "01")["credited"] == 120
    assert balance(readback, "invoice", "INV-803", "01")["residual"] == 0
    assert balance(readback, "receipt", "GRN-219", "01")["residual"] == 120
    capture("Credit applied", "The buyer countersigns a credit for 2 hours. Capacity returns to the receipt and those hours are retired on this invoice revision.", request="RUN-005")
    save_trace("caption", stages)


def test_goods_trace(ledger):
    ledger.create(title="Packaging components")
    ledger.register("order", doc("PO-1042",
        row("10", "Vermilion shipping cartons, 40 cm", 100, unit="C62", price=225, sku="BX-40"),
        row("20", "Kraft edge protectors, 30 cm", 40, unit="C62", price=75, sku="GUARD-30")))
    ledger.register("receipt", doc("RC-18",
        row("01", "Red outbound boxes 40 cm", 60, unit="C62", sku="BX-40", receipt=True),
        row("02", "Brown paper corner guards, 30 cm", 40, unit="C62", receipt=True)))
    ledger.register("invoice", doc("INV-910",
        row("01", "40 cm red dispatch boxes", 70, unit="C62", price=225, sku="BX-40", ref="10"),
        row("02", "30 cm cardboard edge guards", 40, unit="C62", price=75, ref="20"),
        row("03", "Red dispatch boxes", 10, unit="C62", price=225, sku="BX-41", ref="10")))
    before = ledger.state()
    ledger.model(E02="incompatible", E03="match")
    decision = ledger.decide("INV-910", "RUN-001")
    assert ledger.vm.run_validator() is True
    assert {result["line"]: result["reason"] for result in decision["outcomes"]} == {
        "01": "capacity_remaining", "02": "reconciled", "03": "identifier_conflict",
    }
    after = ledger.state()
    assert [part["quantity"] for part in after["authorizations"][decision["authorization"]]["allocations"]] == [60, 40]
    save_trace("goods", [
        {"label": "Evidence registered", "explanation": "Two goods lines and an invoice line with a conflicting SKU.",
         "invoice": "INV-910", "request": None, "state": before},
        {"label": "Mixed reconciliation", "explanation": "60 cartons clear by identifier and 40 edge guards clear by semantic comparison. The conflicting SKU consumes nothing.",
         "invoice": "INV-910", "request": "RUN-001", "state": after},
    ])
