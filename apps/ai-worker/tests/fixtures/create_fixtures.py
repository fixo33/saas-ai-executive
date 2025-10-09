"""
Script to create test fixture files for DOCX and XLSX testing

Run this script to generate:
- sample.docx: Valid multi-paragraph DOCX
- sample.xlsx: Valid multi-sheet XLSX with cell data
- corrupted.docx: Corrupted DOCX file
- corrupted.xlsx: Corrupted XLSX file
"""

import os
from docx import Document
from openpyxl import Workbook

# Get fixtures directory path
fixtures_dir = os.path.dirname(os.path.abspath(__file__))

# Create sample.docx - valid multi-paragraph DOCX
print("Creating sample.docx...")
doc = Document()
doc.add_heading('Test Document', 0)
doc.add_paragraph('This is the first paragraph with some test content. ' * 20)
doc.add_paragraph('This is the second paragraph with different content. ' * 20)
doc.add_paragraph('This is the third paragraph for chunking tests. ' * 20)
doc.save(os.path.join(fixtures_dir, 'sample.docx'))
print("Created sample.docx")

# Create sample.xlsx - valid multi-sheet XLSX
print("Creating sample.xlsx...")
wb = Workbook()

# First sheet
ws1 = wb.active
ws1.title = "Sheet1"
ws1['A1'] = "Header 1"
ws1['B1'] = "Header 2"
ws1['C1'] = "Header 3"

for row in range(2, 52):  # 50 rows of data
    ws1[f'A{row}'] = f"Data A{row}"
    ws1[f'B{row}'] = f"Data B{row}"
    ws1[f'C{row}'] = f"Data C{row}"

# Second sheet
ws2 = wb.create_sheet("Sheet2")
ws2['A1'] = "Additional Data"
ws2['B1'] = "More Content"

for row in range(2, 32):  # 30 rows of data
    ws2[f'A{row}'] = f"Sheet2 Data A{row}"
    ws2[f'B{row}'] = f"Sheet2 Data B{row}"

wb.save(os.path.join(fixtures_dir, 'sample.xlsx'))
print("Created sample.xlsx")

# Create corrupted.docx - corrupted file
print("Creating corrupted.docx...")
with open(os.path.join(fixtures_dir, 'corrupted.docx'), 'wb') as f:
    f.write(b'This is not a valid DOCX file, just corrupted data\x00\x01\x02')
print("Created corrupted.docx")

# Create corrupted.xlsx - corrupted file
print("Creating corrupted.xlsx...")
with open(os.path.join(fixtures_dir, 'corrupted.xlsx'), 'wb') as f:
    f.write(b'This is not a valid XLSX file, just corrupted data\x00\x01\x02')
print("Created corrupted.xlsx")

print("\nAll test fixtures created successfully!")
