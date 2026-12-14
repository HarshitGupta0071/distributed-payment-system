# distributed-payment-system
A distributed payment processing demo featuring quorum consensus, fraud detection, idempotency, and SHA-256 hash-chained ledgers.
🚀 Distributed Payment System – Working Demo (Version 2.0)

📌 Brief Introduction

A working demo of a distributed payment processing system where every transaction passes through multiple independent services and is committed only when a majority of ledger nodes agree.

The project demonstrates key concepts used in real-world payment platforms, including fault tolerance, consistency, idempotency, fraud detection, and tamper-proof transaction records.

The interactive UI displays the entire payment journey in real time.

✨ Key Features

1. 💳 Payment Processing
   
   - Transfer money between Alice, Bob, and Carol.
   - One-click demo for 3 consecutive payments.

2. 🔄 Live Payment Journey
   
   - Visual tracking of every service involved.
   - Timestamped logs showing each processing step.

3. 🛡️ Fraud Detection
   
   - Blocks transactions above ₹10,000.
   - Blocks more than 3 payments within 10 seconds from the same sender.

4. 🔁 Idempotency
   
   - Retrying the same payment never deducts money twice.

5. ⚖️ Quorum-Based Consensus
   
   - Requires at least 2 out of 3 ledger nodes to approve a transaction.
   - Automatically rolls back payments if quorum is not achieved.

6. 🖥️ Node Management
   
   - Turn ledger nodes ON/OFF.
   - Demonstrates fault tolerance even when a node goes offline.

7. 🔐 Hash-Chained Ledger
   
   - Every node maintains its own SHA-256-linked transaction records.
   - Detects unauthorized modifications through integrity verification.

8. 🔧 Self-Healing & Synchronization
   
   - Detects stale or corrupted nodes.
   - Repairs them by synchronizing with a healthy ledger.

9. 🌪️ Chaos Mode
   
   - Simulates random network timeouts and retries.

10. 📊 Live Dashboard
    
    - Total payments and success rate.
    - Total money transferred.
    - Transaction statistics and bar chart.
    - Detailed payment receipts.

11. 💾 Persistent Storage
    
    - Saves transaction data in "data.json".
    - Data remains available after restarting the application.

⚙️ Tech Stack

• Backend: Node.js (built-in HTTP, Crypto and FS modules).
• Frontend: HTML, CSS and Vanilla JavaScript.
• Storage: JSON ("data.json").
• Security & Integrity: SHA-256 Hash Chaining.
• API: REST with JSON.

🏗️ System Architecture

Browser (User Interface)
⬇️
API Gateway – Idempotency Management
⬇️
Fraud Service – Fraud Detection
⬇️
Account Service – Balance Check & Fund Locking
⬇️
Coordinator
⬇️
3 Independent Ledger Nodes (A, B & C)
⬇️
Quorum Verification (Minimum 2/3)
⬇️
Commit / Rollback
⬇️
Notification Service – Payment Receipts

Note: All services run within a single Node.js process for simplicity. They are implemented as separate logical modules and can be independently deployed in a distributed environment.

🆕 What's New in Version 2.0?

✅ SHA-256 hash-chained ledger on every node.
✅ Ledger corruption simulation and integrity verification.
✅ Automatic stale-node detection and synchronization.
✅ Chaos mode with network failures and retries.
✅ Velocity-based fraud detection.
✅ Persistent storage using JSON.
✅ Live analytics dashboard.
✅ Interactive transaction receipts with complete processing logs.
✅ One-click 3-payment demo.

🎯 Suggested Demo Flow

1. Click Run 3-Payment Demo to process three transactions.
2. Click Retry Last Payment to demonstrate idempotency.
3. Turn OFF Node-A and process a payment to demonstrate fault tolerance.
4. Turn Node-A ON and click Sync to repair it.
5. Click Corrupt on Node-B and then Verify Ledger Integrity to detect tampering.
6. Use Sync to repair the corrupted node.
7. Click any transaction to view its detailed receipt and ledger hash.

⚠️ Important: If the fourth payment from the same sender within 10 seconds gets rejected, it is expected behaviour due to the fraud detection rule.

💡 Project Objective

To demonstrate how distributed payment systems maintain transaction consistency, reliability, security, and data integrity even when individual services or nodes experience failures.

A simplified demonstration of the core engineering principles behind modern distributed payment platforms.
