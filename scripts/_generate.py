"""Generates the two anonymized Excel templates for the Leadership Hub.
Run with: python3 -I scripts/_generate.py
"""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "leadership-hub" / "templates"

DATA_JS = TEMPLATES_DIR.parent / "data.js"


def demo_learners():
    """Single source of truth: the same learners the web dashboard shows (needs node)."""
    js = ("global.window={};require(process.argv[1]);const D=window.HUB_DATA;"
          "console.log(JSON.stringify(D.learners.map(l=>[l.id,...D.SKILLS.map(s=>l.scores[s])])))")
    return json.loads(subprocess.check_output(["node", "-e", js, str(DATA_JS)]))


SKILLS = ["Reading", "Writing", "Spelling & Dictation", "Vocabulary & Grammar", "Listening & Speaking"]

def build_student_workbook(path):
    wb = Workbook()

    # --- Raw Data sheet ---
    raw = wb.active
    raw.title = "Raw Data"
    header = ["Learner ID"] + SKILLS
    raw.append(header)
    for c in raw[1]:
        c.font = Font(bold=True)
    learners = demo_learners()
    n_learners = len(learners)
    for row in learners:
        raw.append(row)
    for i, w in enumerate([14, 10, 10, 18, 20, 18], start=1):
        raw.column_dimensions[get_column_letter(i)].width = w

    # --- Tier Classification sheet (live formulas) ---
    tier = wb.create_sheet("Tier Classification")
    tier.append(["Learner ID", "Average Score", "Mastery Tier"])
    for c in tier[1]:
        c.font = Font(bold=True)
    for r in range(2, n_learners + 2):
        tier.cell(row=r, column=1, value=f"='Raw Data'!A{r}")
        tier.cell(row=r, column=2, value=f"=AVERAGE('Raw Data'!B{r}:F{r})")
        tier.cell(row=r, column=3,
                   value=f'=IF(B{r}<60,"Tier 1 - Struggling",IF(B{r}<82,"Tier 2 - On-Track","Tier 3 - Elite"))')
    # Helper columns: running number of each Tier 1 / Tier 3 learner (drives the two plan sheets)
    tier["D1"] = "Tier 1 #"; tier["E1"] = "Tier 3 #"
    tier["D1"].font = Font(bold=True); tier["E1"].font = Font(bold=True)
    for r in range(2, n_learners + 2):
        tier.cell(row=r, column=4, value=f'=IF(C{r}="Tier 1 - Struggling",COUNTIF(C$2:C{r},C{r}),"")')
        tier.cell(row=r, column=5, value=f'=IF(C{r}="Tier 3 - Elite",COUNTIF(C$2:C{r},C{r}),"")')
    for i, w in enumerate([14, 14, 20], start=1):
        tier.column_dimensions[get_column_letter(i)].width = w

    # --- KPI Summary sheet (COUNTIF-based) ---
    kpi = wb.create_sheet("KPI Summary")
    kpi.append(["Metric", "Value"])
    kpi["A1"].font = Font(bold=True); kpi["B1"].font = Font(bold=True)
    last = n_learners + 1
    kpi.append(["Cohort size", n_learners])
    kpi.append(["Cohort average mastery", f"=ROUND(AVERAGE('Tier Classification'!B2:B{last}),1)"])
    kpi.append(["Tier 1 - Struggling count", f'=COUNTIF(\'Tier Classification\'!C2:C{last},"Tier 1 - Struggling")'])
    kpi.append(["Tier 2 - On-Track count", f'=COUNTIF(\'Tier Classification\'!C2:C{last},"Tier 2 - On-Track")'])
    kpi.append(["Tier 3 - Elite count", f'=COUNTIF(\'Tier Classification\'!C2:C{last},"Tier 3 - Elite")'])
    kpi.column_dimensions["A"].width = 28
    kpi.column_dimensions["B"].width = 14

    # --- Remedial / Enrichment sheets: list only that tier's learners ---
    # Plain INDEX/MATCH/IFERROR (no dynamic arrays), so any Excel 2007+ can calculate them.
    scores = f"'Raw Data'!$B$2:$F${last}"
    for title, skill_head, action_head, col, pick, action, cadence in [
        ("Remedial Plan (Tier 1)", "Weakest Skill Area", "Remedial Action", "D", "MIN",
         "Daily 10-min dictation drill + picture vocabulary cards", "Weekly"),
        ("Elite Enrichment (Tier 3)", "Strongest Skill Area", "Enrichment Action", "E", "MAX",
         "Above-grade-level reading + peer-tutoring assignment", "Bi-weekly"),
    ]:
        ws = wb.create_sheet(title)
        ws.append(["Learner ID", skill_head, action_head, "Review Cadence"])
        for c in ws[1]:
            c.font = Font(bold=True)
        for r in range(2, last + 1):
            ws.cell(row=r, column=1, value=(
                f"=IFERROR(INDEX('Tier Classification'!$A$2:$A${last},"
                f"MATCH(ROW()-1,'Tier Classification'!${col}$2:${col}${last},0)),\"\")"))
            row_of = f"INDEX({scores},MATCH(A{r},'Raw Data'!$A$2:$A${last},0),0)"
            ws.cell(row=r, column=2, value=(
                f"=IF(A{r}=\"\",\"\",INDEX('Raw Data'!$B$1:$F$1,MATCH({pick}({row_of}),{row_of},0)))"))
            ws.cell(row=r, column=3, value=f'=IF(A{r}="","","{action}")')
            ws.cell(row=r, column=4, value=f'=IF(A{r}="","","{cadence}")')
        for i, w in enumerate([14, 22, 56, 16], start=1):
            ws.column_dimensions[get_column_letter(i)].width = w

    # --- Differentiated Practice Bank sheet ---
    bank = wb.create_sheet("Differentiated Practice Bank")
    bank.append(["Skill Area", "Tier 1 Task", "Tier 2 Task", "Tier 3 Task"])
    for c in bank[1]:
        c.font = Font(bold=True)
    tasks = {
        "Reading": ("Picture-supported guided reading", "Independent reading with comprehension check", "Literature circle with critical discussion"),
        "Writing": ("Sentence-frame scaffolded writing", "Structured paragraph task", "Free argumentative essay"),
        "Spelling & Dictation": ("Short daily dictation (10 words)", "Standard weekly dictation (20 words)", "Peer-dictation leadership role"),
        "Vocabulary & Grammar": ("Flashcard drill + re-teach", "Mixed practice set", "Context-based creative usage task"),
        "Listening & Speaking": ("Audio-paired repetition drill", "Timed listening quiz", "Student-led discussion facilitation"),
    }
    for skill, (t1, t2, t3) in tasks.items():
        bank.append([skill, t1, t2, t3])
    for i, w in enumerate([22, 34, 34, 34], start=1):
        bank.column_dimensions[get_column_letter(i)].width = w

    wb.save(path)


def build_attendance_workbook(path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Daily Attendance"
    header = ["Teacher ID", "Period", "Present (1/0)", "Substitute Assigned",
              "Lesson Plan Verified (1/0)", "Media Ready (1/0)", "Periods Covered by Substitute"]
    ws.append(header)
    for c in ws[1]:
        c.font = Font(bold=True)

    n_teachers = 6
    for i in range(1, n_teachers + 1):
        present = 1 if i != 3 else 0  # Teacher-03 marked absent as a worked example
        sub = "" if present else f"Teacher-{(i % n_teachers) + 1:02d}"
        ws.append([f"Teacher-{i:02d}", i, present, sub, 1, 1, 0])
    last = n_teachers + 1

    # Formula column: periods covered by substitute = COUNTIF of this teacher's ID appearing as someone's substitute
    for r in range(2, last + 1):
        ws.cell(row=r, column=7, value=f'=COUNTIF($D$2:$D${last},A{r})')

    for i, w in enumerate([14, 9, 14, 20, 24, 14, 26], start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

    # --- Summary sheet ---
    summary = wb.create_sheet("Summary")
    summary.append(["Metric", "Value"])
    summary["A1"].font = Font(bold=True); summary["B1"].font = Font(bold=True)
    summary.append(["Teachers present today", f"=SUM('Daily Attendance'!C2:C{last})"])
    summary.append(["Teachers absent today", f"=COUNTIF('Daily Attendance'!C2:C{last},0)"])
    summary.append(["Lesson plans verified", f"=SUM('Daily Attendance'!E2:E{last})"])
    summary.append(["Periods covered via substitution", f"=SUM('Daily Attendance'!G2:G{last})"])
    summary.column_dimensions["A"].width = 30
    summary.column_dimensions["B"].width = 14

    wb.save(path)


def recalculate(path):
    """Re-save through headless LibreOffice so every formula also stores its computed value
    (mobile viewers, Drive preview and Excel Protected View do not calculate)."""
    office = shutil.which("soffice") or shutil.which("libreoffice")
    if not office:
        raise SystemExit("LibreOffice is required to store cached formula values.")
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "out"
        subprocess.run([office, f"-env:UserInstallation=file://{tmp}/profile", "--headless",
                        "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(out), str(path)],
                       check=True, stdout=subprocess.DEVNULL)
        shutil.move(out / Path(path).name, path)


if __name__ == "__main__":
    build_student_workbook(str(TEMPLATES_DIR / "Differentiated_Student_Skills_Remediation_Enrichment_Template.xlsx"))
    build_attendance_workbook(str(TEMPLATES_DIR / "Daily_Teacher_Attendance_Substitution_LessonPrep_Template.xlsx"))
    for f in TEMPLATES_DIR.glob("*.xlsx"):
        recalculate(f)
    print("Generated and recalculated both workbooks.")
