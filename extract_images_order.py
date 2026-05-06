#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from docx import Document
from docx.shared import Inches
import os
import shutil
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

def extract_docx_images_and_text(docx_path):
    """提取Word文档中的图片及其位置对应的文字内容"""
    doc = Document(docx_path)
    
    print("=== 文档内容与图片顺序分析 ===")
    print("=" * 60)
    
    # 遍历所有段落和表格，查找图片
    for i, element in enumerate(doc.element.body):
        if element.tag.endswith('p'):  # 段落
            # 检查段落中是否有图片
            has_image = False
            for run in element.iterchildren():
                for drawing in run.iterchildren():
                    if drawing.tag.endswith('drawing'):
                        has_image = True
                        break
                if has_image:
                    break
            
            # 获取段落文本
            para_text = element.text.strip()
            if para_text or has_image:
                print(f"\n[{i+1}] 段落")
                if para_text:
                    print(f"   文本: {para_text}")
                if has_image:
                    print("   [图片]")
        
        elif element.tag.endswith('tbl'):  # 表格
            print(f"\n[{i+1}] 表格")
            # 简单处理表格，只显示表格结构
            rows = element.findall('.//w:tr', namespaces=element.nsmap)
            print(f"   表格包含 {len(rows)} 行")

if __name__ == "__main__":
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    extract_docx_images_and_text(docx_path)