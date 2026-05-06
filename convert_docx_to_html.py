#!/usr/bin/env python3
"""
将Word文档转换为HTML格式
"""

import os
from docx import Document

def convert_docx_to_html(docx_path):
    """
    将Word文档转换为HTML格式
    
    Args:
        docx_path: Word文档路径
        
    Returns:
        str: 转换后的HTML内容
    """
    try:
        # 打开Word文档
        doc = Document(docx_path)
        
        # 初始化HTML内容
        html_content = """
<section class="section" id="localLegends">
    <h2>当地传说</h2>
"""
        
        # 遍历文档中的段落
        for para in doc.paragraphs:
            text = para.text.strip()
            if not text:
                continue
                
            # 根据段落样式判断标题级别
            if para.style.name.startswith('Heading'):
                level = para.style.name[-1]
                html_content += f"<h{level}>{text}</h{level}>\n"
            else:
                html_content += f"<p>{text}</p>\n"
        
        # 遍历文档中的表格
        for table in doc.tables:
            html_content += "<table style='border-collapse: collapse; width: 100%; margin: 20px 0;'>\n"
            for row in table.rows:
                html_content += "<tr>\n"
                for cell in row.cells:
                    html_content += f"<td style='border: 1px solid #ddd; padding: 8px;'>{cell.text}</td>\n"
                html_content += "</tr>\n"
            html_content += "</table>\n"
        
        # 关闭section标签
        html_content += "</section>\n"
        
        return html_content
        
    except Exception as e:
        print(f"转换Word文档失败: {e}")
        return ""

def main():
    """主函数"""
    docx_path = r'd:\trae\tour\文化(1).docx'
    
    if not os.path.exists(docx_path):
        print(f"Word文档不存在: {docx_path}")
        return
    
    # 转换文档
    html_content = convert_docx_to_html(docx_path)
    
    if html_content:
        # 保存转换后的HTML到文件
        output_path = r'd:\trae\tour\converted_culture.html'
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write(html_content)
        print(f"转换完成，HTML文件已保存到: {output_path}")
        print("\n转换后的HTML内容预览:")
        print(html_content[:500] + "...")  # 预览前500个字符

if __name__ == "__main__":
    main()