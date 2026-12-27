"""Encode an unsigned GenLayer constructor simulation request."""

from pathlib import Path

from genlayer_py.abi import calldata
from genlayer_py.abi.transactions import serialize
from genlayer_py.contracts.utils import make_calldata_object

code = Path("contracts/linequorum.py").read_bytes()
args = calldata.encode(make_calldata_object(method=None, args=[], kwargs=None))
print(serialize([code, args, b"\x00"]))
