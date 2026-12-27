# Commercial document import

Input is one UTF-8 JSON or CSV document of at most 9,000 bytes. The browser normalizes and validates input before creating a write. The Intelligent Contract parses and validates it again. The evidence reference is the SHA-256 digest of the normalized record, including kind, author address and policy digest. JSON keys and line IDs are sorted, duplicate members are rejected, text is normalized to NFC, and whitespace is collapsed.

## Canonical JSON

```json
{
  "id": "INV-803",
  "orderId": "PO-1042",
  "revision": 1,
  "lines": [
    {
      "id": "01",
      "description": "Timed subtitle adjustment",
      "quantity": 8,
      "unit": "HUR",
      "sku": "",
      "orderLine": "",
      "currency": "USD",
      "unitPrice": 12500
    }
  ]
}
```

- Identifiers have at most 40 ASCII letters, digits, periods, underscores or hyphens, starting with a letter or digit. They are canonical uppercase. Every line ID is unique in its document.
- Quantity and unit price are positive integers. Unit price is the currency minor units per listed unit. The example is USD 125.00 per hour.
- Purchase orders use their own ID as `orderId` and an empty `orderLine` on each line. Receipts omit `currency` and `unitPrice`.
- A receipt or invoice always references a registered order. An explicit `orderLine` must exist. Leave it empty when the issuer lacks an exact reference. The optional SKU must use a shared workspace catalog namespace.
- Use a new document ID for an independent delivery, and the next revision with the original line IDs to correct a record. A credit references the original authorization through the credit workflow. Corrected invoice quantities are gross. Previously credited quantity remains retired under the stable invoice line, and its unit dimension and currency must be preserved.
- Supported currency codes are USD, EUR and GBP. Supported units are HUR, MIN, C62, KGM and GRM. One document can contain up to eight lines.

## CSV

Use the supplied column order. Repeat the document ID, order ID and revision on each row. Double quoted fields support commas, line breaks and escaped double quotes. Receipt CSV omits the final currency and price columns.

```csv
documentId,orderId,revision,id,description,quantity,unit,sku,orderLine,currency,unitPrice
INV-803,PO-1042,1,01,"Timed subtitle adjustment",8,HUR,,,USD,12500
```

## UBL and Peppol field guide

UBL Order, ReceiptAdvice, Invoice and CreditNote provide the reference semantics. Use a local ERP export or conversion step to prepare the bounded input.

| LineQuorum field | UBL or Peppol analogue |
| --- | --- |
| Document and line ID | Document `cbc:ID` and line-level `cbc:ID` |
| Ordered line | Order `cac:OrderLine/cac:LineItem`, with item and ordered quantity |
| Acknowledgment | ReceiptAdvice `cac:ReceiptLine/cbc:ReceivedQuantity` with an independent signer |
| Invoiced value | Invoice `cbc:InvoicedQuantity` and `cac:Price/cbc:PriceAmount`, with a unit base quantity of one |
| PO line reference | `cac:OrderLineReference/cbc:LineID` |
| Credit reference | Referenced correction of an earlier invoice and associated authorizations |

The subset covers plain integer quantities and constant unit net prices. Tax, allowances, charges, allowances per price base other than one, document-level totals, and UBL XML upload are outside this format. UBL and Peppol conformance have not been tested. [OASIS UBL 2.4](https://docs.oasis-open.org/ubl/os-UBL-2.4/UBL-2.4.html), [Peppol Invoice line](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/), [Peppol credit note line](https://docs.peppol.eu/poacc/billing/3.0/2024-Q4/syntax/ubl-creditnote/cac-CreditNoteLine/)
