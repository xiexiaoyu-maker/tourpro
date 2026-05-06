#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from docx import Document

def extract_docx_text_to_file(docx_path, output_path):
    """提取Word文档中的文字内容并保存到文件"""
    doc = Document(docx_path)
    
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write("=== 文档文字内容 ===\n")
        f.write("=" * 50 + "\n\n")
        
        for i, para in enumerate(doc.paragraphs):
            text = para.text.strip()
            if text:
                f.write(f"{i+1}. {text}\n\n")
    
    print(f"文档内容已保存到 {output_path}")

if __name__ == "__main__":
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    output_path = "d:\\trae\\tour\\docx_content.txt"
    extract_docx_text_to_file(docx_path, output_path)