from docx import Document
import os

def analyze_docx_structure(docx_path):
    """分析Word文档结构，确定文字和图片的原始顺序"""
    doc = Document(docx_path)
    structure = []
    
    for i, para in enumerate(doc.paragraphs):
        if para.text.strip():
            structure.append({
                'type': 'text',
                'content': para.text,
                'index': i
            })
    
    # 遍历所有图片
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref:
            structure.append({
                'type': 'image',
                'content': rel.target_ref,
                'index': -1  # 图片没有直接的段落索引
            })
    
    print("文档结构分析结果：")
    for item in structure:
        if item['type'] == 'text':
            print(f"文字: {item['content'][:50]}...")
        else:
            print(f"图片: {item['content']}")
    
    return structure

def extract_content_in_order(docx_path):
    """按顺序提取文档内容"""
    doc = Document(docx_path)
    content = []
    
    # 先提取所有段落和图片
    for para in doc.paragraphs:
        if para.text.strip():
            content.append(("text", para.text))
        
        # 检查段落中是否包含图片
        if para._element.xpath('.//a:blip'):
            content.append(("image", "图片在段落中"))
    
    # 提取文档中的所有图片
    image_count = 0
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref:
            image_count += 1
            content.append(("image", f"文档图片 {image_count}"))
    
    print("\n按顺序提取的内容：")
    for i, (type_, content_) in enumerate(content):
        print(f"{i+1}. {type_}: {content_[:50]}...")
    
    return content

if __name__ == "__main__":
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    analyze_docx_structure(docx_path)
    extract_content_in_order(docx_path)