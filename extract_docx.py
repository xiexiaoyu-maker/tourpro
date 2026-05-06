#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from docx import Document
from docx.shared import Inches
import os
import shutil

def extract_docx_content(docx_path):
    """提取Word文档中的文字和图片信息"""
    doc = Document(docx_path)
    
    print("=== 提取文档内容 ===")
    
    # 遍历所有段落
    for para in doc.paragraphs:
        if para.text.strip():
            print(f"段落: {para.text}")
    
    # 遍历所有表格
    for table in doc.tables:
        print("\n=== 表格 ===")
        for row in table.rows:
            row_text = [cell.text.strip() for cell in row.cells]
            print(f"行: {row_text}")
    
    # 遍历所有图片
    print("\n=== 图片信息 ===")
    for i, rel in enumerate(doc.part.rels.values()):
        if "image" in rel.target_ref:
            print(f"图片 {i+1}: {rel.target_ref}")

if __name__ == "__main__":
    docx_path = "d:\trae\tour\文化(1).docx"
    extract_docx_content(docx_path)