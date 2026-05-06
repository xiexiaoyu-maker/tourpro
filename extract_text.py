#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from docx import Document

def extract_docx_text(docx_path):
    """提取Word文档中的文字内容"""
    doc = Document(docx_path)
    
    print("=== 文档文字内容 ===")
    print("=" * 50)
    
    for i, para in enumerate(doc.paragraphs):
        text = para.text.strip()
        if text:
            print(f"{i+1}. {text}")
            print()

if __name__ == "__main__":
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    extract_docx_text(docx_path)