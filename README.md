# ICU Drug Inventory & Patient Drug Management System

A production-ready, highly secure, and completely offline desktop application designed for hospital Intensive Care Units (ICUs) to manage patient registries, drug store inventories, drug issuance vouchers, auditing logs, and automatic daily backups.

---

## 🚀 Key Features

### 🔒 User Authentication & Role Privilege
- **Dual-role Access Control:** Includes **Super Admin** and **Admin** profiles.
- **Super Admin Features:** Complete user management (create admins, edit roles, delete accounts, reset passwords).
- **Admin Features:** Standard staff operations (patient registry, drug store, drug issuing, reporting, data import/export).
- **Secure Storage:** Passwords hashed locally using `bcryptjs`.
- **Default Credentials:**
  - **Super Admin:** Username: `superadmin` | Password: `admin123`
  - **Admin:** Username: `admin` | Password: `admin123`
  *(Note: It is highly recommended to change these default passwords upon first login).*

### 👤 Patient Management
- **Registry:** Add, edit, and delete patient files. Auto-generates sequential IDs starting at `PAT-10001`.
- **Bed Allocation:** Tracks patients by Bed Number and Active status.
- **Medication history:** Direct, single-click access to a patient's historical medication history logs.

### 💊 Drug Store Inventory
- **Batch Tracking:** Records drug name, category, batch number, supplier, unit type (Vial, Ampoule, Tablet, Bottle, Syringe).
- **Sequential IDs:** Auto-generates IDs starting at `DRG-10001`.
- **Low Stock Warnings:** Dynamic alerts highlighted when stock levels fall below the minimum threshold.
- **Expiry Alerts:** Highlights expiring drug batches within 90 days.

### 🛒 Transaction-Safe Drug Issuing
- **Real-time Autocomplete:** Search patients and drugs dynamically.
- **Strict Verification:** Prevents issuing drugs to discharged patients or issuing volumes exceeding current stock balances.
- **Transactional Rollbacks:** Employs SQLite database transactions; if any verification check fails, the entire transaction is rolled back.

### 📊 Dashboard Visualizations
- **Operations Metrics:** Total patients, active cases, total unique drugs, total available stock volumes, total items issued today.
- **SVG Data Charts:** Lightweight, responsive charts rendered locally via SVGs:
  - Daily consumption trend lines.
  - Demand charts for the top 5 most used drugs.

### 📁 Automatic Backups & Data Portability
- **Auto-CSV Exports:** Every day, or upon any drug issue, the app writes an updated backup file named `Daily_YYYY-MM-DD.csv` containing today's issues to:
  `Documents/ICU Drug Management System/`
- **Manual Backups:** Backup the entire database (.db) to any custom directory via standard file dialogs.
- **Safe Database Restoration:** Restores a database file. Before overwriting, it performs a temporary copy and schema check; if the file is invalid, it rolls back to preserve database stability.
- **Bulk CSV Import:** Bulk import patients, drugs, or issue history with transaction-backed safety.

---

## 🛠️ Technology Stack
- **Frontend:** React.js, TypeScript, Vite
- **Styling:** Custom Vanilla CSS (with responsive dark & light modes, and print sheets)
- **Desktop Container:** Electron.js
- **Database:** SQLite3 (Local file-based database)
- **Packaging:** Electron Builder (compiling Windows NSIS installers)

---

## ⚙️ Development Guide

### Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (version 18+ recommended).

### Installation
1. Clone or copy the project into a local directory.
2. Open your terminal in the directory and run:
   ```bash
   npm install
   ```

### Running the App
Start the Vite development server and launch the Electron application:
```bash
npm run dev
```

### Compiling the Production Installer (.exe)
Generate a standalone Windows Installer (.exe) containing the bundled app and SQLite configurations:
```bash
npm run build
```
The compiled installer will be located in the `release/` directory.

---

## 📋 Database Schema
The database uses file-based SQLite and consists of the following tables:
- `Users`: Operator account logins and privileges.
- `Patients`: Registry of patient admission folders.
- `Drugs`: Pharmacy inventory batch items.
- `DrugIssues`: Ledger connecting patients and issued drugs.
- `Reports`: Persisted custom report templates.
- `AuditLogs`: Security logging tracker.
