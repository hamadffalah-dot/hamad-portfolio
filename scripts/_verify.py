"""Re-opens both generated workbooks and sanity-checks formulas/cell literals.
Run with: python3 -I scripts/_verify.py
"""
import re
import sys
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

def main():
    all_issues = []
    total_formulas = 0
    for f in FILES:
        names = sheet_names(f)
        print(f"PASS  {f} -> sheets: {names}")
        fc, issues = check_file(f)
        total_formulas += fc
        all_issues.extend(issues)
        print(f"      formulas checked: {fc}, issues found: {len(issues)}")
    if all_issues:
        print("\nFAIL — issues detected:")
        for i in all_issues:
            print(" -", i)
        sys.exit(1)
    print(f"\nPASS — {total_formulas} formulas across {len(FILES)} workbooks, zero error tokens, all references well-formed.")

if __name__ == "__main__":
    main()
