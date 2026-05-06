#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from docx import Document
from docx.shared import Inches
import os
import shutil
import re

def extract_docx_content(docx_path):
    """提取Word文档中的文字和图片信息"""
    doc = Document(docx_path)
    
    content = []
    current_section = ""
    current_subsection = ""
    current_text = ""
    image_count = 0
    
    print("=== 开始提取文档内容 ===")
    print("=" * 50)
    
    # 遍历所有段落
    for i, para in enumerate(doc.paragraphs):
        text = para.text.strip()
        if not text:
            continue
        
        # 检测标题级别
        style = para.style.name
        if style.startswith('Heading'):
            heading_level = int(style[-1])
            if heading_level == 1:
                # 主景区标题
                if current_section:
                    content.append({
                        'type': 'section',
                        'title': current_section,
                        'subsections': subsections
                    })
                current_section = text
                subsections = []
                print(f"\n[景区] {current_section}")
            elif heading_level == 2:
                # 子类别标题（当地传说、非遗文化等）
                if current_subsection:
                    subsections.append({
                        'title': current_subsection,
                        'content': current_text.strip()
                    })
                current_subsection = text
                current_text = ""
                print(f"  [类别] {current_subsection}")
            elif heading_level == 3:
                # 小标题
                current_text += f"\n<h4>{text}</h4>"
                print(f"    [小标题] {text}")
            else:
                current_text += f"\n<p>{text}</p>"
        else:
            # 普通段落
            current_text += f"\n<p>{text}</p>"
    
    # 添加最后一个子类别
    if current_subsection:
        subsections.append({
            'title': current_subsection,
            'content': current_text.strip()
        })
    
    # 添加最后一个景区
    if current_section:
        content.append({
            'type': 'section',
            'title': current_section,
            'subsections': subsections
        })
    
    return content

def generate_html(content, template_path, output_path):
    """生成新的HTML文件"""
    # 读取模板文件
    with open(template_path, 'r', encoding='utf-8') as f:
        template = f.read()
    
    # 生成内容部分
    main_content = ""
    
    for section in content:
        if section['type'] == 'section':
            main_content += f"        <section class=\"section\">\n"
            main_content += f"            <h2>{section['title']}</h2>\n"
            
            for subsection in section['subsections']:
                main_content += f"            <div class=\"subsection\">\n"
                main_content += f"                <h3>{subsection['title']}</h3>\n"
                main_content += f"                {subsection['content']}\n"
                main_content += f"            </div>\n"
            
            main_content += f"        </section>\n"
    
    # 替换模板中的内容
    # 找到内容区域
    content_pattern = re.compile(r'(<!-- 当地传说 -->.*?</section>)', re.DOTALL)
    
    # 替换为新内容
    new_html = content_pattern.sub(main_content, template)
    
    # 保存新文件
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(new_html)
    
    print(f"\n=== HTML文件已生成: {output_path} ===")

if __name__ == "__main__":
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    template_path = "d:\\trae\\tour\\culture_backup.html"
    output_path = "d:\\trae\\tour\\culture_new.html"
    
    # 提取内容
    content = extract_docx_content(docx_path)
    
    # 生成HTML
    generate_html(content, template_path, output_path)
    
    print("\n=== 完成 ===")