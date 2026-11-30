#!/bin/bash
set -e

BASE="http://localhost:5001/api"
echo "=== 1. Health Check ==="
curl -s "$BASE/health" | grep "BolKhata"

echo -e "\n=== 2. Summary ==="
curl -s "$BASE/ledger/summary" | grep "totalOutstanding"

echo -e "\n=== 3. Disambiguation (Ramesh) ==="
curl -s -X POST "$BASE/voice/process" -H "Content-Type: application/json" -d '{"transcript":"Ramesh ke khate mein 150 rupaye likh do"}' | grep "AMBIGUOUS_CUSTOMER"

echo -e "\n=== 4. Confirm Amount Needed ==="
curl -s -X POST "$BASE/voice/process" -H "Content-Type: application/json" -d '{"scenario":"confirm_amount"}' | grep "CONFIRM_AMOUNT"

echo -e "\n=== 5. Balance Inquiry ==="
curl -s -X POST "$BASE/voice/process" -H "Content-Type: application/json" -d '{"transcript":"Priya ke kitne paise baaki hain?"}' | grep "balance_inquiry"

echo -e "\n=== 6. Voice Credit Draft -> Confirm ==="
DRAFT_JSON=$(curl -s -X POST "$BASE/voice/process" -H "Content-Type: application/json" -d '{"transcript":"Vikram Singh ke khate mein 200 rupaye likh do"}')
echo "Draft generated: $DRAFT_JSON" | grep "Vikram Singh"
CONFIRM_RES=$(curl -s -X POST "$BASE/voice/confirm" -H "Content-Type: application/json" -d "{\"draft\":$(echo $DRAFT_JSON | jq .draft)}")
echo "Confirm result: $CONFIRM_RES" | grep "Entry save ho gayi!"

echo -e "\n=== 7. Undo Transaction ==="
TXN_ID=$(echo $CONFIRM_RES | jq -r .data.transactionId)
curl -s -X POST "$BASE/transactions/$TXN_ID/undo" | grep "undone"

echo -e "\n=== 8. WhatsApp Reminder ==="
curl -s "$BASE/customers/cust_priya/reminder" | grep "wa.me"

echo -e "\n✅ ALL 8 TESTS PASSED!"
