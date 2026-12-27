"""Owner-approved fee profiling with dedicated Studio test accounts."""

import json
import os
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

import pytest
from genlayer_py import create_account
from gltest import get_contract_factory
from gltest.assertions import tx_execution_failed, tx_execution_succeeded
from gltest.types import TransactionHashVariant
from gltest.utils import extract_contract_address
from gltest_cli.config.general import get_general_config

pytestmark = pytest.mark.skipif(
    os.getenv("LINEQUORUM_SIGNED_RUN") != "OWNER_APPROVED",
    reason="Signed Studionet integration requires explicit owner authorization",
)

SOURCE = Path("contracts/linequorum.py")
STUDIO_MANAGER = "0x0000000000000000000000000000000000000001"


def fee_fields(estimate):
    return {key: estimate[key] for key in ("distribution", "messageAllocations", "feeValue") if key in estimate}


def test_studionet_finalized_multi_party(gl_client):
    config = get_general_config()
    assert config.get_network_name() == "studionet"
    assert config.get_rpc_url().rstrip("/") == "https://studio.genlayer.com/api"
    accounts = [create_account(os.environ["LINEQUORUM_TEST_" + role.upper() + "_KEY"])
                for role in ("buyer", "supplier", "receiver")]
    assert len({account.address.lower() for account in accounts}) == 3

    factory = get_contract_factory(contract_file_path=SOURCE)
    deploy = factory.deploy_contract_tx(
        args=[], account=accounts[0], fees=fee_fields(gl_client.estimate_transaction_fees()),
        wait_until="finalized", wait_retries=220,
    )
    assert tx_execution_succeeded(deploy)
    contract_addr = extract_contract_address(deploy)
    contracts = [factory.build_contract(contract_addr, account) for account in accounts]
    buyer, supplier, receiver = contracts
    assert buyer.get_protocol(args=[]).call(TransactionHashVariant.LATEST_FINAL) == "linequorum/1"
    workspace = "QA-" + uuid4().hex[:12].upper()
    records = [{"method": "deploy", "receipt": deploy}]

    def read():
        return json.loads(buyer.get_workspace(args=[workspace]).call(TransactionHashVariant.LATEST_FINAL))

    def write(index, method, args, expect_success=True):
        fees = gl_client.estimate_transaction_fees_for_write(
            address=contract_addr, function_name=method, args=args, account=accounts[index],
        ) if expect_success else gl_client.estimate_transaction_fees()
        receipt = getattr(contracts[index], method)(args=args).transact(
            fees=fee_fields(fees), wait_until="finalized", wait_retries=220,
        )
        evidence = {"method": method, "receipt": receipt}
        records.append(evidence)
        if expect_success:
            assert tx_execution_succeeded(receipt), receipt
        else:
            assert tx_execution_failed(receipt), receipt
        evidence["readback"] = read()
        return evidence["readback"]

    def register(index, kind, doc_id, qty, wording):
        line = {"id": "01", "description": wording, "quantity": qty, "unit": "HUR", "sku": "", "orderLine": ""}
        if kind != "receipt":
            line.update(currency="USD", unitPrice=12500)
        document = {"id": doc_id, "orderId": "PO-1042", "revision": 1, "lines": [line]}
        return write(index, "register_document", [workspace, read()["version"], kind, json.dumps(document)])

    write(0, "create_workspace", [workspace, "Caption production · Studio", accounts[1].address, accounts[2].address, "semantic", True])
    for index in (1, 2):
        state = read()
        write(index, "approve_policy", [workspace, state["version"], state["pendingPolicy"]["policy"]["digest"]])
    register(0, "order", "PO-1042", 10, "Subtitle synchronization services")
    register(2, "receipt", "GRN-204", 6, "Caption timing and alignment")
    register(1, "invoice", "INV-803", 8, "Timed subtitle adjustment")
    partial = write(0, "reconcile", [workspace, read()["version"], "INV-803", "RUN-001"])
    assert partial["decisions"]["RUN-001"]["outcomes"][0]["allocated"] == 360
    rejected = write(0, "reconcile", [workspace, read()["version"], "INV-803", "RUN-001"], expect_success=False)
    assert rejected == partial
    register(2, "receipt", "GRN-219", 2, "Caption alignment, second acceptance")
    final = write(0, "reconcile", [workspace, read()["version"], "INV-803", "RUN-002"])
    assert final["decisions"]["RUN-002"]["outcomes"][0]["allocated"] == 120
    invoice = final["documents"]["invoice"]["INV-803"][-1]
    assert final["ledger"][invoice["digest"] + "/01"]["reconciled"] == 480

    output = Path("artifacts/studionet-live.json")
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"network": "studionet", "chainId": 61999, "addressManager": STUDIO_MANAGER,
                                 "contract": contract_addr, "workspace": workspace,
                                 "sourceSha256": sha256(SOURCE.read_bytes()).hexdigest(), "writes": records},
                                 indent=2, default=str) + "\n")
