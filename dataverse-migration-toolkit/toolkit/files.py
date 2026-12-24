"""Small writers for the lists each step leaves behind."""
import csv

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


def write_csv(path, head, rows):
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        csv.writer(f).writerows([head, *rows])
    return path.name


def write_book(path, sheets, mark=None):
    """sheets: {title: (head, rows)}. mark(title, row) -> True paints the row yellow."""
    book = Workbook()
    book.remove(book.active)
    for title, (head, rows) in sheets.items():
        sheet = book.create_sheet(title)
        sheet.append(head)
        for row in rows:
            sheet.append(["" if v is None else v for v in row])
            if mark and mark(title, row):
                for cell in sheet[sheet.max_row]:
                    cell.fill = PatternFill("solid", fgColor="FFF2CC")
        for cell in sheet[1]:
            cell.font, cell.fill = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor="0A7D70")
        for i, column in enumerate(sheet.columns, 1):
            sheet.column_dimensions[get_column_letter(i)].width = min(70, max(len(str(c.value or "")) for c in column) + 3)
            for cell in column[1:]:
                cell.alignment = Alignment(vertical="top", wrap_text=True)
        sheet.freeze_panes, sheet.auto_filter.ref = "A2", sheet.dimensions
    book.save(path)
    return path.name
