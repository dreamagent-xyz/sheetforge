use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs::{self, File};
use std::io::Write;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum CellValue {
    Empty,
    Text(String),
    Number(f64),
    Boolean(bool),
    Error(String),
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CellFormat {
    pub bold: Option<bool>,
    pub italic: Option<bool>,
    pub font_size: Option<u32>,
    pub font_family: Option<String>,
    pub background_color: Option<String>,
    pub color: Option<String>,
    pub number_format: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CellData {
    pub value: Option<CellValue>,
    pub formula: Option<String>,
    pub display_value: String,
    pub format: Option<CellFormat>,
}

/// Sparse 2D Matrix representing a worksheet: (row, col) -> CellData
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SparseSheet {
    pub name: String,
    pub cells: BTreeMap<(u32, u32), CellData>,
    pub row_heights: BTreeMap<u32, u32>,
    pub col_widths: BTreeMap<u32, u32>,
}

impl SparseSheet {
    pub fn new(name: &str) -> Self {
        Self {
            name: name.to_string(),
            cells: BTreeMap::new(),
            row_heights: BTreeMap::new(),
            col_widths: BTreeMap::new(),
        }
    }

    pub fn set_cell(&mut self, row: u32, col: u32, cell: CellData) {
        self.cells.insert((row, col), cell);
    }

    pub fn get_cell(&self, row: u32, col: u32) -> Option<&CellData> {
        self.cells.get(&(row, col))
    }
}

/// Safe atomic saving: writes to a temporary file, flushes, and renames atomically.
pub fn safe_save_file<P: AsRef<Path>>(target_path: P, content: &[u8]) -> std::io::Result<()> {
    let target = target_path.as_ref();
    let parent = target.parent().unwrap_or_else(|| Path::new("."));
    fs::create_dir_all(parent)?;

    // Create temp file alongside target
    let mut temp_file = tempfile::NamedTempFile::new_in(parent)?;
    temp_file.write_all(content)?;
    temp_file.flush()?;

    // Atomically persist to target path
    temp_file.persist(target).map_err(|e| e.error)?;
    Ok(())
}

/// XLSX export using `rust_xlsxwriter`
pub fn export_to_xlsx<P: AsRef<Path>>(
    target_path: P,
    sheet_data: &BTreeMap<String, Vec<Vec<String>>>,
) -> Result<(), Box<dyn std::error::Error>> {
    let mut workbook = rust_xlsxwriter::Workbook::new();

    for (sheet_name, rows) in sheet_data {
        let worksheet = workbook.add_worksheet();
        worksheet.set_name(sheet_name)?;

        for (r, row) in rows.iter().enumerate() {
            for (c, val) in row.iter().enumerate() {
                if let Ok(num) = val.parse::<f64>() {
                    worksheet.write_number(r as u32, c as u16, num)?;
                } else if val.starts_with('=') {
                    let formula = val.trim_start_matches('=');
                    worksheet.write_formula(r as u32, c as u16, formula)?;
                } else {
                    worksheet.write_string(r as u32, c as u16, val)?;
                }
            }
        }
    }

    workbook.save(target_path)?;
    Ok(())
}

/// CSV Export using `csv` crate
pub fn export_to_csv<P: AsRef<Path>>(
    target_path: P,
    rows: &[Vec<String>],
) -> Result<(), Box<dyn std::error::Error>> {
    let file = File::create(target_path)?;
    let mut writer = csv::WriterBuilder::new().from_writer(file);

    for row in rows {
        writer.write_record(row)?;
    }
    writer.flush()?;
    Ok(())
}

/// CSV Import using `csv` crate
pub fn import_from_csv<P: AsRef<Path>>(
    source_path: P,
) -> Result<Vec<Vec<String>>, Box<dyn std::error::Error>> {
    let file = File::open(source_path)?;
    let mut reader = csv::ReaderBuilder::new()
        .has_headers(false)
        .flexible(true)
        .from_reader(file);

    let mut rows = Vec::new();
    for result in reader.records() {
        let record = result?;
        let row_vec: Vec<String> = record.iter().map(|s| s.to_string()).collect();
        rows.push(row_vec);
    }
    Ok(rows)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sparse_sheet_operations() {
        let mut sheet = SparseSheet::new("TestSheet");
        assert_eq!(sheet.name, "TestSheet");

        let cell = CellData {
            value: Some(CellValue::Number(42.0)),
            formula: None,
            display_value: "42.0".to_string(),
            format: None,
        };

        sheet.set_cell(5, 10, cell.clone());
        let retrieved = sheet.get_cell(5, 10).expect("cell exists");
        assert_eq!(retrieved.value, Some(CellValue::Number(42.0)));
        assert!(sheet.get_cell(0, 0).is_none());
    }

    #[test]
    fn test_safe_atomic_save() {
        let temp_dir = tempfile::tempdir().unwrap();
        let target_file = temp_dir.path().join("atomic_test.txt");

        let data = b"SheetForge Safe Save Data";
        safe_save_file(&target_file, data).expect("atomic save succeeds");

        let content = std::fs::read(&target_file).expect("file readable");
        assert_eq!(content, data);
    }

    #[test]
    fn test_csv_export_import_roundtrip() {
        let temp_dir = tempfile::tempdir().unwrap();
        let csv_path = temp_dir.path().join("test.csv");

        let rows = vec![
            vec!["Product".to_string(), "Price".to_string(), "Stock".to_string()],
            vec!["Monitor".to_string(), "299.99".to_string(), "15".to_string()],
            vec!["Keyboard".to_string(), "49.99".to_string(), "120".to_string()],
        ];

        export_to_csv(&csv_path, &rows).expect("csv export");
        let imported = import_from_csv(&csv_path).expect("csv import");

        assert_eq!(imported.len(), 3);
        assert_eq!(imported[0][0], "Product");
        assert_eq!(imported[1][1], "299.99");
    }
}

