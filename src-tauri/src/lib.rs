pub mod engine;

use std::fs;
use std::path::PathBuf;

fn get_recovery_path() -> PathBuf {
    let mut path = dirs_next().unwrap_or_else(|| PathBuf::from("."));
    path.push("SheetForge");
    path.push("recovery_snapshot.json");
    path
}

fn dirs_next() -> Option<PathBuf> {
    std::env::var_os("LOCALAPPDATA").map(PathBuf::from)
}

#[tauri::command]
fn save_file_atomic(path: String, content: String) -> Result<(), String> {
    engine::safe_save_file(&path, content.as_bytes()).map_err(|e| e.to_string())
}

#[tauri::command]
fn read_file_text(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn export_xlsx_native(path: String, data_json: String) -> Result<(), String> {
    let data: std::collections::BTreeMap<String, Vec<Vec<String>>> =
        serde_json::from_str(&data_json).map_err(|e| e.to_string())?;
    engine::export_to_xlsx(&path, &data).map_err(|e| e.to_string())
}

#[tauri::command]
fn import_csv_native(path: String) -> Result<Vec<Vec<String>>, String> {
    engine::import_from_csv(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn export_csv_native(path: String, rows_json: String) -> Result<(), String> {
    let rows: Vec<Vec<String>> = serde_json::from_str(&rows_json).map_err(|e| e.to_string())?;
    engine::export_to_csv(&path, &rows).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_recovery_file(content: String) -> Result<(), String> {
    let path = get_recovery_path();
    engine::safe_save_file(&path, content.as_bytes()).map_err(|e| e.to_string())
}

#[tauri::command]
fn load_recovery_file() -> Result<Option<String>, String> {
    let path = get_recovery_path();
    if path.exists() {
        let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
        Ok(Some(content))
    } else {
        Ok(None)
    }
}

#[tauri::command]
fn get_cli_open_file() -> Option<String> {
    let args: Vec<String> = std::env::args().collect();
    if args.len() > 1 {
        let path = &args[1];
        if !path.starts_with("--") {
            let lower = path.to_lowercase();
            if lower.ends_with(".xlsx")
                || lower.ends_with(".xls")
                || lower.ends_with(".csv")
                || lower.ends_with(".tsv")
                || lower.ends_with(".sheetforge")
            {
                return Some(path.clone());
            }
        }
    }
    None
}

#[tauri::command]
fn save_file_binary(path: String, bytes: Vec<u8>) -> Result<(), String> {
    engine::safe_save_file(&path, &bytes).map_err(|e| e.to_string())
}

#[tauri::command]
fn read_file_binary(path: String) -> Result<Vec<u8>, String> {
    fs::read(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn show_save_dialog(default_name: String, extension: String) -> Result<Option<String>, String> {
    let script = format!(
        r#"
        Add-Type -AssemblyName System.Windows.Forms
        $dlg = New-Object System.Windows.Forms.SaveFileDialog
        $dlg.FileName = '{}'
        $dlg.Filter = '{0} files (*.{0})|*.{0}|All files (*.*)|*.*' -f '{}'
        $dlg.InitialDirectory = [Environment]::GetFolderPath('MyDocuments')
        if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {{
            Write-Output $dlg.FileName
        }}
        "#,
        default_name, extension
    );
    let output = std::process::Command::new("powershell")
        .args(&["-NoProfile", "-NonInteractive", "-Command", &script])
        .output()
        .map_err(|e| e.to_string())?;
    let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if path.is_empty() {
        Ok(None)
    } else {
        Ok(Some(path))
    }
}

#[tauri::command]
fn show_open_dialog() -> Result<Option<String>, String> {
    let script = r#"
        Add-Type -AssemblyName System.Windows.Forms
        $dlg = New-Object System.Windows.Forms.OpenFileDialog
        $dlg.Filter = 'Excel and SheetForge Files (*.xlsx;*.xls;*.csv;*.tsv;*.sheetforge)|*.xlsx;*.xls;*.csv;*.tsv;*.sheetforge|All files (*.*)|*.*'
        $dlg.InitialDirectory = [Environment]::GetFolderPath('MyDocuments')
        if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
            Write-Output $dlg.FileName
        }
    "#;
    let output = std::process::Command::new("powershell")
        .args(&["-NoProfile", "-NonInteractive", "-Command", script])
        .output()
        .map_err(|e| e.to_string())?;
    let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if path.is_empty() {
        Ok(None)
    } else {
        Ok(Some(path))
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            save_file_atomic,
            save_file_binary,
            read_file_text,
            read_file_binary,
            show_save_dialog,
            show_open_dialog,
            export_xlsx_native,
            import_csv_native,
            export_csv_native,
            save_recovery_file,
            load_recovery_file,
            get_cli_open_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
