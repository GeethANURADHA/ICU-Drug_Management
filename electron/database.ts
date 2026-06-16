import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';

let db: sqlite3.Database;

// Promisified database primitives
export function initDatabase(dbPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export function closeDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}

export function queryGet<T>(sql: string, params: any[] = []): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row as T);
    });
  });
}

export function queryAll<T>(sql: string, params: any[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows as T[]);
    });
  });
}

export function queryRun(sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function transactionBegin(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run('BEGIN TRANSACTION', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export function transactionCommit(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run('COMMIT', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export function transactionRollback(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run('ROLLBACK', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// Create Schema
export async function createSchema() {
  await queryRun(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin', 'super_admin')) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS Patients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      bed_number TEXT NOT NULL,
      admission_date TEXT NOT NULL,
      consultant_doctor TEXT NOT NULL,
      diagnosis TEXT NOT NULL,
      status TEXT CHECK(status IN ('Active', 'Discharged')) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS Drugs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      batch_number TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      unit_type TEXT CHECK(unit_type IN ('Vial', 'Ampoule', 'Tablet', 'Bottle', 'Syringe')) NOT NULL,
      current_stock INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 0,
      supplier TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS DrugIssues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id TEXT REFERENCES Patients(id) ON DELETE CASCADE,
      drug_id TEXT REFERENCES Drugs(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      issued_by TEXT NOT NULL
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS Reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_name TEXT NOT NULL,
      report_type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_by TEXT NOT NULL,
      data_json TEXT
    )
  `);

  await queryRun(`
    CREATE TABLE IF NOT EXISTS AuditLogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// Seed Initial Data
export async function seedInitialData() {
  const usersCount = await queryGet<{ count: number }>("SELECT COUNT(*) as count FROM Users");
  if (usersCount && usersCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const superAdminPassword = bcrypt.hashSync("admin123", salt);
    const adminPassword = bcrypt.hashSync("admin123", salt);

    await queryRun(
      "INSERT INTO Users (username, password, role) VALUES (?, ?, ?)",
      ["superadmin", superAdminPassword, "super_admin"]
    );
    await queryRun(
      "INSERT INTO Users (username, password, role) VALUES (?, ?, ?)",
      ["admin", adminPassword, "admin"]
    );

    const samplePatients = [
      ["PAT-10001", "Robert Chen", 45, "Male", "ICU-Bed 01", "2026-06-10", "Dr. Sarah Jenkins", "Acute Respiratory Distress Syndrome", "Active"],
      ["PAT-10002", "Elena Rostova", 62, "Female", "ICU-Bed 04", "2026-06-12", "Dr. Marcus Vance", "Myocardial Infarction", "Active"],
      ["PAT-10003", "David Miller", 28, "Male", "ICU-Bed 02", "2026-05-28", "Dr. Sarah Jenkins", "Multiple Trauma", "Discharged"],
      ["PAT-10004", "Sylvia Plath", 55, "Female", "ICU-Bed 08", "2026-06-15", "Dr. Marcus Vance", "Sepsis", "Active"],
      ["PAT-10005", "Marcus Aurelius", 70, "Male", "ICU-Bed 11", "2026-06-14", "Dr. Sarah Jenkins", "Post-op Coronary Artery Bypass", "Active"]
    ];

    for (const pat of samplePatients) {
      await queryRun(
        "INSERT INTO Patients (id, name, age, gender, bed_number, admission_date, consultant_doctor, diagnosis, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        pat
      );
    }

    const sampleDrugs = [
      ["DRG-10001", "Propofol 10mg/mL", "Sedative/Anesthetic", "B-PP203", "2026-12-31", "Vial", 45, 10, "AstraZeneca Pharma"],
      ["DRG-10002", "Fentanyl 50mcg/mL", "Analgesic/Opioid", "B-FN551", "2026-07-20", "Ampoule", 80, 20, "Pfizer Inc"],
      ["DRG-10003", "Norepinephrine 4mg/4mL", "Vasopressor", "B-NE002", "2026-10-15", "Ampoule", 60, 15, "Hospira"],
      ["DRG-10004", "Midazolam 5mg/5mL", "Sedative/Benzodiazepine", "B-MZ124", "2026-06-25", "Ampoule", 8, 15, "Sandoz"],
      ["DRG-10005", "Amiodarone 150mg/3mL", "Antiarrhythmic", "B-AM808", "2026-09-30", "Vial", 30, 10, "Sanofi"],
      ["DRG-10006", "Meropenem 1g", "Antibiotic", "B-MP909", "2027-04-18", "Vial", 25, 8, "Zeneca"],
      ["DRG-10007", "Insulin Soluble 100 IU/mL", "Antidiabetic", "B-IN112", "2026-08-01", "Bottle", 15, 5, "Eli Lilly"]
    ];

    for (const drg of sampleDrugs) {
      await queryRun(
        "INSERT INTO Drugs (id, name, category, batch_number, expiry_date, unit_type, current_stock, min_stock, supplier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        drg
      );
    }

    const sampleIssues = [
      ["PAT-10001", "DRG-10001", 5, "2026-06-15 09:30:00", "admin"],
      ["PAT-10001", "DRG-10003", 2, "2026-06-15 11:15:00", "admin"],
      ["PAT-10002", "DRG-10002", 4, "2026-06-16 08:00:00", "admin"],
      ["PAT-10004", "DRG-10004", 2, "2026-06-16 10:20:00", "admin"],
      ["PAT-10001", "DRG-10001", 10, "2026-06-16 12:05:00", "admin"]
    ];

    for (const issue of sampleIssues) {
      await queryRun(
        "INSERT INTO DrugIssues (patient_id, drug_id, quantity, issued_at, issued_by) VALUES (?, ?, ?, ?, ?)",
        issue
      );
    }

    // Adjust drug stocks
    await queryRun("UPDATE Drugs SET current_stock = current_stock - 15 WHERE id = 'DRG-10001'");
    await queryRun("UPDATE Drugs SET current_stock = current_stock - 4 WHERE id = 'DRG-10002'");
    await queryRun("UPDATE Drugs SET current_stock = current_stock - 2 WHERE id = 'DRG-10003'");
    await queryRun("UPDATE Drugs SET current_stock = current_stock - 2 WHERE id = 'DRG-10004'");

    const sampleLogs = [
      ["system", "System Initialize", "Database created and initial schema initialized."],
      ["superadmin", "Login", "Super Admin logged in successfully."],
      ["superadmin", "Create User", "Created admin account 'admin'."],
      ["admin", "Add Patient", "Added patient 'Robert Chen' (PAT-10001)"],
      ["admin", "Add Patient", "Added patient 'Elena Rostova' (PAT-10002)"],
      ["admin", "Add Drug", "Added drug 'Propofol 10mg/mL' (DRG-10001)"],
      ["admin", "Add Drug", "Added drug 'Fentanyl 50mcg/mL' (DRG-10002)"],
      ["admin", "Issue Drug", "Issued 5 units of 'Propofol 10mg/mL' (DRG-10001) to 'Robert Chen' (PAT-10001)"],
      ["admin", "Issue Drug", "Issued 4 units of 'Fentanyl 50mcg/mL' (DRG-10002) to 'Elena Rostova' (PAT-10002)"]
    ];

    for (const log of sampleLogs) {
      await queryRun("INSERT INTO AuditLogs (username, action, details) VALUES (?, ?, ?)", log);
    }
  }
}

// Logger helper
export async function addAuditLog(username: string, action: string, details: string) {
  try {
    await queryRun(
      "INSERT INTO AuditLogs (username, action, details) VALUES (?, ?, ?)",
      [username, action, details]
    );
  } catch (err) {
    console.error("Failed to add audit log", err);
  }
}

// Generate sequential ID helpers
async function generatePatientId(): Promise<string> {
  const row = await queryGet<{ max_val: number }>("SELECT MAX(CAST(SUBSTR(id, 5) AS INTEGER)) as max_val FROM Patients");
  const nextVal = row && row.max_val ? row.max_val + 1 : 10001;
  return `PAT-${nextVal}`;
}

async function generateDrugId(): Promise<string> {
  const row = await queryGet<{ max_val: number }>("SELECT MAX(CAST(SUBSTR(id, 5) AS INTEGER)) as max_val FROM Drugs");
  const nextVal = row && row.max_val ? row.max_val + 1 : 10001;
  return `DRG-${nextVal}`;
}

// Query routing implementation
export async function handleDatabaseAction(action: string, payload: any): Promise<any> {
  switch (action) {
    // Auth Actions
    case 'login': {
      const { username, password } = payload;
      const user = await queryGet<any>("SELECT * FROM Users WHERE username = ?", [username]);
      if (!user) return { success: false, message: 'Invalid username or password' };
      const passwordMatch = bcrypt.compareSync(password, user.password);
      if (!passwordMatch) return { success: false, message: 'Invalid username or password' };
      
      const sessionUser = { id: user.id, username: user.username, role: user.role };
      await addAuditLog(username, 'Login', 'User logged in successfully');
      return { success: true, user: sessionUser };
    }

    // Admin accounts CRUD
    case 'admins-list': {
      return await queryAll<any>("SELECT id, username, role, created_at FROM Users ORDER BY id ASC");
    }
    case 'admin-create': {
      const { username, password, role, creator } = payload;
      const existing = await queryGet<any>("SELECT * FROM Users WHERE username = ?", [username]);
      if (existing) return { success: false, message: 'Username already exists' };

      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(password, salt);
      await queryRun(
        "INSERT INTO Users (username, password, role) VALUES (?, ?, ?)",
        [username, hashedPassword, role]
      );
      await addAuditLog(creator, 'Create Admin', `Created admin account '${username}' with role '${role}'`);
      return { success: true };
    }
    case 'admin-update': {
      const { id, username, role, updater } = payload;
      const existing = await queryGet<any>("SELECT * FROM Users WHERE username = ? AND id != ?", [username, id]);
      if (existing) return { success: false, message: 'Username already exists' };

      await queryRun(
        "UPDATE Users SET username = ?, role = ? WHERE id = ?",
        [username, role, id]
      );
      await addAuditLog(updater, 'Update Admin', `Updated admin ID ${id} to username '${username}', role '${role}'`);
      return { success: true };
    }
    case 'admin-delete': {
      const { id, username, deleter } = payload;
      if (deleter === username) return { success: false, message: 'You cannot delete your own account' };
      
      await queryRun("DELETE FROM Users WHERE id = ?", [id]);
      await addAuditLog(deleter, 'Delete Admin', `Deleted admin account '${username}'`);
      return { success: true };
    }
    case 'admin-reset-password': {
      const { id, username, newPassword, updater } = payload;
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(newPassword, salt);
      await queryRun("UPDATE Users SET password = ? WHERE id = ?", [hashedPassword, id]);
      await addAuditLog(updater, 'Reset Password', `Reset password for admin '${username}'`);
      return { success: true };
    }

    // Patient Actions
    case 'patients-list': {
      return await queryAll<any>("SELECT * FROM Patients ORDER BY id DESC");
    }
    case 'patient-add': {
      const { name, age, gender, bedNumber, admissionDate, consultantDoctor, diagnosis, status, user } = payload;
      const id = await generatePatientId();
      await queryRun(
        "INSERT INTO Patients (id, name, age, gender, bed_number, admission_date, consultant_doctor, diagnosis, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [id, name, parseInt(age), gender, bedNumber, admissionDate, consultantDoctor, diagnosis, status]
      );
      await addAuditLog(user, 'Add Patient', `Added patient '${name}' (${id}) at Bed '${bedNumber}'`);
      return { success: true, id };
    }
    case 'patient-update': {
      const { id, name, age, gender, bedNumber, admissionDate, consultantDoctor, diagnosis, status, user } = payload;
      await queryRun(
        "UPDATE Patients SET name = ?, age = ?, gender = ?, bed_number = ?, admission_date = ?, consultant_doctor = ?, diagnosis = ?, status = ? WHERE id = ?",
        [name, parseInt(age), gender, bedNumber, admissionDate, consultantDoctor, diagnosis, status, id]
      );
      await addAuditLog(user, 'Edit Patient', `Edited patient '${name}' (${id})`);
      return { success: true };
    }
    case 'patient-delete': {
      const { id, name, user } = payload;
      await queryRun("DELETE FROM Patients WHERE id = ?", [id]);
      await addAuditLog(user, 'Delete Patient', `Deleted patient '${name}' (${id})`);
      return { success: true };
    }
    case 'patient-history': {
      const { patientId } = payload;
      return await queryAll<any>(
        `SELECT di.*, d.name as drug_name, d.unit_type 
         FROM DrugIssues di 
         JOIN Drugs d ON di.drug_id = d.id 
         WHERE di.patient_id = ? 
         ORDER BY di.issued_at DESC`,
        [patientId]
      );
    }

    // Drug Actions
    case 'drugs-list': {
      return await queryAll<any>("SELECT * FROM Drugs ORDER BY id DESC");
    }
    case 'drug-add': {
      const { name, category, batchNumber, expiryDate, unitType, currentStock, minStock, supplier, user } = payload;
      const id = await generateDrugId();
      await queryRun(
        "INSERT INTO Drugs (id, name, category, batch_number, expiry_date, unit_type, current_stock, min_stock, supplier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [id, name, category, batchNumber, expiryDate, unitType, parseInt(currentStock), parseInt(minStock), supplier]
      );
      await addAuditLog(user, 'Add Drug', `Added drug '${name}' (${id}), Batch: '${batchNumber}', Stock: ${currentStock}`);
      return { success: true, id };
    }
    case 'drug-update': {
      const { id, name, category, batchNumber, expiryDate, unitType, currentStock, minStock, supplier, user } = payload;
      await queryRun(
        "UPDATE Drugs SET name = ?, category = ?, batch_number = ?, expiry_date = ?, unit_type = ?, current_stock = ?, min_stock = ?, supplier = ? WHERE id = ?",
        [name, category, batchNumber, expiryDate, unitType, parseInt(currentStock), parseInt(minStock), supplier, id]
      );
      await addAuditLog(user, 'Edit Drug', `Edited drug '${name}' (${id})`);
      return { success: true };
    }
    case 'drug-delete': {
      const { id, name, user } = payload;
      await queryRun("DELETE FROM Drugs WHERE id = ?", [id]);
      await addAuditLog(user, 'Delete Drug', `Deleted drug '${name}' (${id})`);
      return { success: true };
    }

    // Issue Drug Action (Transaction)
    case 'drug-issue': {
      const { patientId, drugId, quantity, user } = payload;
      const qty = parseInt(quantity);
      if (qty <= 0) return { success: false, message: 'Quantity must be positive' };

      await transactionBegin();
      try {
        const patient = await queryGet<any>("SELECT * FROM Patients WHERE id = ?", [patientId]);
        if (!patient) throw new Error(`Patient ${patientId} not found`);
        if (patient.status !== 'Active') throw new Error(`Patient ${patient.name} is discharged`);

        const drug = await queryGet<any>("SELECT * FROM Drugs WHERE id = ?", [drugId]);
        if (!drug) throw new Error(`Drug ${drugId} not found`);
        if (drug.current_stock < qty) {
          throw new Error(`Insufficient stock for ${drug.name}. Available: ${drug.current_stock}, Requested: ${qty}`);
        }

        // Deduct Stock
        await queryRun("UPDATE Drugs SET current_stock = current_stock - ? WHERE id = ?", [qty, drugId]);

        // Insert Transaction Record
        const localTimeStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await queryRun(
          "INSERT INTO DrugIssues (patient_id, drug_id, quantity, issued_at, issued_by) VALUES (?, ?, ?, ?, ?)",
          [patientId, drugId, qty, localTimeStr, user]
        );

        // Add Audit Log
        await queryRun(
          "INSERT INTO AuditLogs (username, action, details) VALUES (?, ?, ?)",
          [user, 'Issue Drug', `Issued ${qty} units of '${drug.name}' (${drugId}) to patient '${patient.name}' (${patientId})`]
        );

        await transactionCommit();
        return { success: true };
      } catch (err: any) {
        await transactionRollback();
        return { success: false, message: err.message || 'Transaction failed' };
      }
    }

    // Dashboard Statistics
    case 'dashboard-stats': {
      const todayStr = new Date().toISOString().split('T')[0];
      
      const totPatients = await queryGet<{ count: number }>("SELECT COUNT(*) as count FROM Patients");
      const actPatients = await queryGet<{ count: number }>("SELECT COUNT(*) as count FROM Patients WHERE status = 'Active'");
      const totDrugs = await queryGet<{ count: number }>("SELECT COUNT(*) as count FROM Drugs");
      const availStock = await queryGet<{ count: number }>("SELECT SUM(current_stock) as count FROM Drugs");
      
      const issuedToday = await queryGet<{ count: number }>(
        "SELECT SUM(quantity) as count FROM DrugIssues WHERE DATE(issued_at) = ?", [todayStr]
      );
      
      const lowStock = await queryGet<{ count: number }>("SELECT COUNT(*) as count FROM Drugs WHERE current_stock <= min_stock");
      
      const expiring = await queryGet<{ count: number }>(
        "SELECT COUNT(*) as count FROM Drugs WHERE expiry_date <= DATE(?, '+90 days') AND expiry_date >= DATE(?)", 
        [todayStr, todayStr]
      );

      // Daily drug usage (last 7 days)
      const dailyUsage = await queryAll<any>(`
        SELECT DATE(issued_at) as date, SUM(quantity) as total 
        FROM DrugIssues 
        WHERE DATE(issued_at) >= DATE(?, '-6 days')
        GROUP BY DATE(issued_at) 
        ORDER BY date ASC
      `, [todayStr]);

      // Weekly drug usage (last 4 weeks)
      const weeklyUsage = await queryAll<any>(`
        SELECT strftime('%Y-%W', issued_at) as week, SUM(quantity) as total 
        FROM DrugIssues 
        WHERE DATE(issued_at) >= DATE(?, '-28 days')
        GROUP BY week 
        ORDER BY week ASC
      `, [todayStr]);

      // Most used drugs
      const mostUsed = await queryAll<any>(`
        SELECT d.name, SUM(di.quantity) as total 
        FROM DrugIssues di 
        JOIN Drugs d ON di.drug_id = d.id 
        GROUP BY di.drug_id 
        ORDER BY total DESC 
        LIMIT 5
      `);

      // Stock trends
      const stockTrends = await queryAll<any>(`
        SELECT name, current_stock, min_stock 
        FROM Drugs 
        ORDER BY current_stock ASC 
        LIMIT 5
      `);

      return {
        totalPatients: totPatients?.count || 0,
        activePatients: actPatients?.count || 0,
        totalDrugs: totDrugs?.count || 0,
        availableStock: availStock?.count || 0,
        issuedToday: issuedToday?.count || 0,
        lowStockCount: lowStock?.count || 0,
        expiringCount: expiring?.count || 0,
        dailyUsage,
        weeklyUsage,
        mostUsed,
        stockTrends
      };
    }

    // Reporting Engine
    case 'report-daily': {
      const { date } = payload;
      return await queryAll<any>(
        `SELECT di.*, p.name as patient_name, d.name as drug_name, d.unit_type
         FROM DrugIssues di
         JOIN Patients p ON di.patient_id = p.id
         JOIN Drugs d ON di.drug_id = d.id
         WHERE DATE(di.issued_at) = ?
         ORDER BY di.issued_at DESC`,
        [date]
      );
    }
    case 'report-monthly': {
      const { yearMonth } = payload;
      const totalIssued = await queryGet<{ count: number }>(
        `SELECT SUM(quantity) as count FROM DrugIssues WHERE strftime('%Y-%m', issued_at) = ?`,
        [yearMonth]
      );
      const drugsBreakdown = await queryAll<any>(
        `SELECT d.id, d.name, d.category, d.current_stock, d.unit_type, SUM(di.quantity) as total_issued
         FROM DrugIssues di
         JOIN Drugs d ON di.drug_id = d.id
         WHERE strftime('%Y-%m', di.issued_at) = ?
         GROUP BY di.drug_id
         ORDER BY total_issued DESC`,
        [yearMonth]
      );
      return {
        totalIssued: totalIssued?.count || 0,
        drugsBreakdown
      };
    }
    case 'report-patient': {
      const { patientId } = payload;
      const patient = await queryGet<any>("SELECT * FROM Patients WHERE id = ?", [patientId]);
      if (!patient) return null;
      const history = await queryAll<any>(
        `SELECT di.*, d.name as drug_name, d.category, d.unit_type
         FROM DrugIssues di
         JOIN Drugs d ON di.drug_id = d.id
         WHERE di.patient_id = ?
         ORDER BY di.issued_at DESC`,
        [patientId]
      );
      return { patient, history };
    }
    case 'report-inventory': {
      const todayStr = new Date().toISOString().split('T')[0];
      const currentStock = await queryAll<any>("SELECT * FROM Drugs ORDER BY current_stock ASC");
      const lowStock = await queryAll<any>("SELECT * FROM Drugs WHERE current_stock <= min_stock ORDER BY current_stock ASC");
      const expiring = await queryAll<any>(
        "SELECT * FROM Drugs WHERE expiry_date <= DATE(?, '+90 days') AND expiry_date >= DATE(?) ORDER BY expiry_date ASC",
        [todayStr, todayStr]
      );
      return { currentStock, lowStock, expiring };
    }

    // Audit logs
    case 'logs-list': {
      return await queryAll<any>("SELECT * FROM AuditLogs ORDER BY timestamp DESC");
    }

    // Backup Reports
    case 'backup-reports-list': {
      return await queryAll<any>("SELECT id, report_name, report_type, created_at, created_by FROM Reports ORDER BY created_at DESC");
    }
    case 'backup-report-save': {
      const { name, type, data, user } = payload;
      await queryRun(
        "INSERT INTO Reports (report_name, report_type, created_by, data_json) VALUES (?, ?, ?, ?)",
        [name, type, user, JSON.stringify(data)]
      );
      await addAuditLog(user, 'Save Report', `Saved report template '${name}' of type '${type}'`);
      return { success: true };
    }
    case 'backup-report-delete': {
      const { id, name, user } = payload;
      await queryRun("DELETE FROM Reports WHERE id = ?", [id]);
      await addAuditLog(user, 'Delete Report', `Deleted saved report '${name}'`);
      return { success: true };
    }
    case 'backup-report-view': {
      const { id } = payload;
      return await queryGet<any>("SELECT * FROM Reports WHERE id = ?", [id]);
    }

    // CSV Imports (Transactions + Rollbacks)
    case 'import-patients': {
      const { list, user } = payload;
      await transactionBegin();
      try {
        let imported = 0;
        let skipped = 0;
        for (const item of list) {
          const { id, name, age, gender, bed_number, admission_date, consultant_doctor, diagnosis, status } = item;
          if (!name || !age || !gender || !bed_number || !admission_date || !consultant_doctor || !diagnosis || !status) {
            throw new Error(`Invalid row fields in CSV: Name, Age, Bed, etc. are mandatory.`);
          }
          const ageNum = parseInt(age);
          if (isNaN(ageNum) || ageNum <= 0) {
            throw new Error(`Invalid patient age: '${age}' must be a positive integer.`);
          }

          let pId = id;
          if (pId) {
            const check = await queryGet<any>("SELECT * FROM Patients WHERE id = ?", [pId]);
            if (check) {
              skipped++;
              continue;
            }
          } else {
            pId = await generatePatientId();
          }

          await queryRun(
            "INSERT INTO Patients (id, name, age, gender, bed_number, admission_date, consultant_doctor, diagnosis, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [pId, name, ageNum, gender, bed_number, admission_date, consultant_doctor, diagnosis, status]
          );
          imported++;
        }
        await addAuditLog(user, 'Import Patients CSV', `Successfully imported ${imported} patient(s), skipped ${skipped} duplicate(s)`);
        await transactionCommit();
        return { success: true, imported, skipped };
      } catch (err: any) {
        await transactionRollback();
        return { success: false, message: err.message || 'Import failed' };
      }
    }

    case 'import-drugs': {
      const { list, user } = payload;
      const validUnits = ['Vial', 'Ampoule', 'Tablet', 'Bottle', 'Syringe'];
      await transactionBegin();
      try {
        let imported = 0;
        let skipped = 0;
        for (const item of list) {
          const { id, name, category, batch_number, expiry_date, unit_type, current_stock, min_stock, supplier } = item;
          if (!name || !category || !batch_number || !expiry_date || !unit_type || current_stock === undefined || min_stock === undefined || !supplier) {
            throw new Error(`Invalid row fields in CSV. All drug columns are required.`);
          }

          const stockNum = parseInt(current_stock);
          const minNum = parseInt(min_stock);
          if (isNaN(stockNum) || stockNum < 0 || isNaN(minNum) || minNum < 0) {
            throw new Error(`Inventory stock and min stock levels must be non-negative integers.`);
          }

          if (!validUnits.includes(unit_type)) {
            throw new Error(`Invalid unit type '${unit_type}'. Must be one of: ${validUnits.join(', ')}`);
          }

          let dId = id;
          if (dId) {
            const check = await queryGet<any>("SELECT * FROM Drugs WHERE id = ?", [dId]);
            if (check) {
              skipped++;
              continue;
            }
          } else {
            dId = await generateDrugId();
          }

          await queryRun(
            "INSERT INTO Drugs (id, name, category, batch_number, expiry_date, unit_type, current_stock, min_stock, supplier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [dId, name, category, batch_number, expiry_date, unit_type, stockNum, minNum, supplier]
          );
          imported++;
        }
        await addAuditLog(user, 'Import Drugs CSV', `Successfully imported ${imported} drug(s), skipped ${skipped} duplicate(s)`);
        await transactionCommit();
        return { success: true, imported, skipped };
      } catch (err: any) {
        await transactionRollback();
        return { success: false, message: err.message || 'Import failed' };
      }
    }

    case 'import-issues': {
      const { list, user } = payload;
      await transactionBegin();
      try {
        let imported = 0;
        for (const item of list) {
          const { patient_id, drug_id, quantity, issued_at, issued_by } = item;
          if (!patient_id || !drug_id || !quantity || !issued_at || !issued_by) {
            throw new Error(`Missing columns. Patient ID, Drug ID, Quantity, Date, and Issuer are mandatory.`);
          }

          const qty = parseInt(quantity);
          if (isNaN(qty) || qty <= 0) {
            throw new Error(`Invalid quantity '${quantity}'; must be a positive integer.`);
          }

          const patient = await queryGet<any>("SELECT * FROM Patients WHERE id = ?", [patient_id]);
          if (!patient) throw new Error(`Patient ID '${patient_id}' not found in database.`);

          const drug = await queryGet<any>("SELECT * FROM Drugs WHERE id = ?", [drug_id]);
          if (!drug) throw new Error(`Drug ID '${drug_id}' not found in database.`);
          if (drug.current_stock < qty) {
            throw new Error(`Insufficient stock for drug '${drug.name}' (${drug_id}). Available: ${drug.current_stock}, required: ${qty}.`);
          }

          await queryRun("UPDATE Drugs SET current_stock = current_stock - ? WHERE id = ?", [qty, drug_id]);
          await queryRun(
            "INSERT INTO DrugIssues (patient_id, drug_id, quantity, issued_at, issued_by) VALUES (?, ?, ?, ?, ?)",
            [patient_id, drug_id, qty, issued_at, issued_by]
          );
          imported++;
        }
        await addAuditLog(user, 'Import Issues CSV', `Successfully imported ${imported} drug issue record(s)`);
        await transactionCommit();
        return { success: true, imported, skipped: 0 };
      } catch (err: any) {
        await transactionRollback();
        return { success: false, message: err.message || 'Import failed' };
      }
    }

    default:
      throw new Error(`Unknown database action: ${action}`);
  }
}
