import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { queryAll } from './database.ts';

// Get the Documents/ICU Drug Management System directory path
export function getBackupDirectory(): string {
  const docPath = app.getPath('documents');
  const backupDir = path.join(docPath, 'ICU Drug Management System');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  return backupDir;
}

// Generate daily CSV backup
export async function runDailyBackup(targetDate?: string): Promise<string> {
  try {
    const backupDir = getBackupDirectory();
    const dateStr = targetDate || new Date().toISOString().split('T')[0];
    const fileName = `Daily_${dateStr}.csv`;
    const filePath = path.join(backupDir, fileName);

    // Retrieve issues for the specific date
    const issues = await queryAll<any>(
      `SELECT di.id, di.patient_id, p.name as patient_name, di.drug_id, d.name as drug_name, 
              di.quantity, d.unit_type, di.issued_at, di.issued_by
       FROM DrugIssues di
       JOIN Patients p ON di.patient_id = p.id
       JOIN Drugs d ON di.drug_id = d.id
       WHERE DATE(di.issued_at) = ?
       ORDER BY di.issued_at ASC`,
      [dateStr]
    );

    // Build CSV Content
    let csvContent = 'Transaction ID,Patient ID,Patient Name,Drug ID,Drug Name,Quantity Issued,Unit Type,Issued At,Issued By\n';
    
    for (const issue of issues) {
      // Escape commas and quotes for security
      const escape = (val: any) => {
        if (val === null || val === undefined) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      csvContent += `${issue.id},${escape(issue.patient_id)},${escape(issue.patient_name)},${escape(issue.drug_id)},${escape(issue.drug_name)},${issue.quantity},${escape(issue.unit_type)},${escape(issue.issued_at)},${escape(issue.issued_by)}\n`;
    }

    fs.writeFileSync(filePath, csvContent, 'utf-8');
    console.log(`Daily CSV backup generated: ${filePath}`);
    return filePath;
  } catch (err) {
    console.error('Error generating daily backup:', err);
    throw err;
  }
}

// Backup current database file to a custom path
export function backupDatabaseFile(dbPath: string, destinationPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    fs.copyFile(dbPath, destinationPath, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// Safe Restore database file with automated rollback validation
export async function restoreDatabaseFile(dbPath: string, sourcePath: string): Promise<void> {
  const tempBackup = `${dbPath}.temp_restore_bak`;

  // 1. Create a temporary backup of the current database file
  if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, tempBackup);
  }

  try {
    // 2. Overwrite the database file with the restored file
    fs.copyFileSync(sourcePath, dbPath);

    // 3. Test open and verify that the restored database runs queries
    const sqlite3 = await import('sqlite3');
    await new Promise<void>((resolve, reject) => {
      const testDb = new sqlite3.default.Database(dbPath, sqlite3.default.OPEN_READWRITE, (err) => {
        if (err) return reject(new Error('Restored file is not a valid SQLite database.'));
        
        // Verify we can query schema
        testDb.get("SELECT COUNT(*) as count FROM Users", (queryErr, row: any) => {
          testDb.close();
          if (queryErr) {
            reject(new Error('Database schema check failed. Restored file lacks required structure.'));
          } else if (!row || row.count === undefined) {
            reject(new Error('Users table validation failed.'));
          } else {
            resolve();
          }
        });
      });
    });

    // Success - delete temporary backup
    if (fs.existsSync(tempBackup)) {
      fs.unlinkSync(tempBackup);
    }
  } catch (err) {
    // 4. Rollback - Restore previous database file
    if (fs.existsSync(tempBackup)) {
      fs.copyFileSync(tempBackup, dbPath);
      fs.unlinkSync(tempBackup);
    }
    throw err;
  }
}
