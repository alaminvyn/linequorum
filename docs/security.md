# Security and evidence handling

## Authority and public visibility

The GenLayer signer proves which authorized wallet submitted a record. The receiving party attests delivery or completion separately from the supplier. The protocol depends on honest role assignment and unique issuer-side document identities. The contract cannot establish physical delivery or recognize a deliberately reidentified copy of a real receipt. A test account should never control multiple designated roles.

Descriptions, prices, quantities, and wallet addresses are visible in public contract state and input calldata. Feed the contract sanitized or intentionally public records. A digest permits integrity checks and does not conceal published content. Reviewer scenarios use clearly marked synthetic documents.

## Semantic risk

The model sees only candidate IDs and original commercial description fields. It cannot propose a quantity, invent a record, choose a role, or change money and unit checks. Instruction-shaped input is treated as evidence data and common directive patterns trigger a hold. Each validator must independently reclassify the same candidates and agree on the verdict map. Correlated model mistakes or cleverly phrased instructions can still affect classification. The strict accounting engine conserves balances even when a subjective edge has been classified incorrectly. Where identity is decisive, parties can adopt the exact-identifiers policy.

## Accounting and authorization

Expected-version checks serialize conflicting writes. A rejected write cannot publish partial accounting. Record revisions preserve history. Allocation amounts are positive integer base units and values use integer currency minor units. An authorization binds the source revision digests, policy, decision and accepted workspace version. It is redeemable by the original supplier once and can be reversed once with a referenced, countersigned credit.

Disputes freeze new allocation on the affected residual. An already issued authorization needs a credit to unwind. The dispute opener retains closure authority after a role rotation. Lost or unavailable signers can block unanimous policy changes, dispute closure or supplier credits. The workspace is intentionally bounded and should retain capacity for follow-up writes.

## Wallet and network

The application loads Transaction Kit on demand and binds quotes to method arguments, signer, contract, deposit and live fee policy. Quotes expire after 90 seconds, refresh on wallet context changes, and are checked again before the wallet signature. The browser checks the configured GenLayer RPC, chain and consensus manager. Bradbury and Clarke share an L2 chain ID and use different consensus deployments. For public testnet wallets, the application also verifies the wallet RPC’s view of the manager and the signer’s GEN balance against the deposit.

The application applies a zero commercial value, presents the refundable consensus deposit, and gives the wallet a chance to quote network gas. It logs a pending transaction ID locally and will confirm it only after finalized successful execution plus the expected state journal entry. Cancelled confirmation, insufficient funds, account changes and unverified outcomes are surfaced separately.

The prototype provides commercial reconciliation records. Accounting, tax and legal decisions remain with the parties.
