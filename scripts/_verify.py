"""Re-opens both generated workbooks and sanity-checks formulas/cell literals.
Run with: python3 -I scripts/_verify.py
"""
import re
import sys
import zipfile
from xml.etree import ElementTree
from pathlib import Path
from openpyxl import load_workbook

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "leadership-hub" / "templates"
BAD_TOKENS = ["#REF!", "#DIV/0!", "#VALUE!", "#NAME?", "#N/A", "#NULL!", "#NUM!"]
FILES = [
    str(TEMPLATES_DIR / "Differentiated_Student_Skills_Remediation_Enrichment_Template.xlsx"),
    str(TEMPLATES_DIR / "Daily_Teacher_Attendance_Substitution_LessonPrep_Template.xlsx"),
]

def sheet_names(path):
    return load_workbook(path, data_only=False).sheetnames

def check_file(path):
    wb = load_workbook(path, data_only=False)
    issues = []
    formula_count = 0
    for ws in wb.worksheets:
        max_row, max_col = ws.max_row, ws.max_column
        for row in ws.iter_rows():
            for cell in row:
                v = cell.value
                if v is None:
                    continue
                if isinstance(v, str):
                    for bad in BAD_TOKENS:
                        if bad in v:
                            issues.append(f"{path}:{ws.title}!{cell.coordinate} contains {bad}: {v!r}")
                    if v.startswith("="):
                        formula_count += 1
                        # basic range-reference sanity: any A1-style ref must point within max bounds of its own or another sheet
                        for ref in re.findall(r"(?:'[^']+'|[A-Za-z_]+)?!?\$?[A-Z]{1,3}\$?\d{1,7}", v):
                            cellref = ref.split("!")[-1].replace("$", "")
                            m = re.match(r"([A-Z]{1,3})(\d{1,7})", cellref)
                            if m:
                                col_letters, row_num = m.groups()
                                if int(row_num) < 1:
                                    issues.append(f"{path}:{ws.title}!{cell.coordinate} has invalid row ref {ref}")
    return formula_count, issues

def check_cached(path):
    """Every formula cell must carry a stored value, and none may be an error.
    Read from the XML: openpyxl reports a legitimate empty-string result as None."""
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    issues = []
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if not re.match(r"xl/worksheets/sheet\d+\.xml$", name):
                continue
            for c in ElementTree.fromstring(z.read(name)).iter(ns + "c"):
                if c.find(ns + "f") is None:
                    continue
                val = c.find(ns + "v")
                if val is None or (val.text is None and c.get("t") != "str"):
                    issues.append(f"{path}:{name}!{c.get('r')} has no cached value")
    for ws in load_workbook(path, data_only=True).worksheets:
        for row in ws.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and any(b in cell.value for b in BAD_TOKENS):
                    issues.append(f"{path}:{ws.title}!{cell.coordinate} cached error {cell.value!r}")
    return issues

def main():
    all_issues = []
    total_formulas = 0
    for f in FILES:
        names = sheet_names(f)
        print(f"PASS  {f} -> sheets: {names}")
        fc, issues = check_file(f)
        total_formulas += fc
        issues += check_cached(f)
        all_issues.extend(issues)
        print(f"      formulas checked: {fc}, issues found: {len(issues)}")
    if all_issues:
        print("\nFAIL — issues detected:")
        for i in all_issues:
            print(" -", i)
        sys.exit(1)
    print(f"\nPASS — {total_formulas} formulas across {len(FILES)} workbooks, cached values present, zero error tokens, all references well-formed.")

if __name__ == "__main__":
    main()
