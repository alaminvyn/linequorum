import json
import pytest


@pytest.fixture
def ledger(direct_deploy, direct_vm, direct_alice, direct_bob, direct_charlie):
    contract = direct_deploy("contracts/linequorum.py", sdk_version="v0.6.0-rc14")
    return Ledger(contract, direct_vm, direct_alice, direct_bob, direct_charlie)


class Ledger:
    def __init__(self, contract, vm, buyer, supplier, receiver):
        self.contract, self.vm = contract, vm
        self.people = dict(buyer=buyer, supplier=supplier, receiver=receiver)

    def state(self, workspace="CAPTION"):
        return json.loads(self.contract.get_workspace(workspace))

    def call(self, role, method, *args):
        self.vm.sender = self.people.get(role, role)
        return getattr(self.contract, method)(*args)

    def write(self, role, method, *args, workspace="CAPTION"):
        return self.call(role, method, workspace, self.state(workspace)["version"], *args)

    def create(self, workspace="CAPTION", title="Caption production", mode="semantic", conversions=True):
        self.call("buyer", "create_workspace", workspace, title, ("0x" + self.people["supplier"].hex()),
                  ("0x" + self.people["receiver"].hex()), mode, conversions)
        pending = self.state(workspace)["pendingPolicy"]["policy"]["digest"]
        for role in ("supplier", "receiver"):
            self.write(role, "approve_policy", pending, workspace=workspace)

    def register(self, kind, document, workspace="CAPTION"):
        role = {"order": "buyer", "receipt": "receiver", "invoice": "supplier"}[kind]
        self.write(role, "register_document", kind, json.dumps(document), workspace=workspace)

    def model(self, **results):
        self.vm.clear_mocks()
        self.vm.mock_llm(r".*Classify commercial evidence for LineQuorum.*", json.dumps(json.dumps(results)))

    def decide(self, invoice, request):
        self.write("buyer", "reconcile", invoice, request)
        return self.state()["decisions"][request]


def row(key, desc, qty, *, unit="HUR", price=12500, currency="USD", sku="", ref="", receipt=False):
    line = {"id": key, "description": desc, "quantity": qty, "unit": unit, "sku": sku, "orderLine": ref}
    if not receipt:
        line.update(unitPrice=price, currency=currency)
    return line


def doc(key, *lines, order="PO-1042", revision=1):
    return {"id": key, "orderId": order, "revision": revision, "lines": list(lines)}


def caption(ledger):
    ledger.create()
    ledger.register("order", doc("PO-1042", row("10", "Subtitle synchronization services", 10)))
    ledger.register("receipt", doc("GRN-204", row("01", "Caption timing and alignment", 6, receipt=True)))
    ledger.register("invoice", doc("INV-803", row("01", "Timed subtitle adjustment", 8)))


def balance(state, kind, document, line):
    current = state["documents"][kind][document][-1]
    return state["ledger"][current["digest"] + "/" + line]
