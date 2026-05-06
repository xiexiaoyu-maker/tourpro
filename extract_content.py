from docx import Document
import os
import shutil
from PIL import Image
import io

def extract_images_with_order(docx_path, output_dir):
    """提取文档中的图片并按顺序命名"""
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    doc = Document(docx_path)
    image_count = 0
    image_info = []
    
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref:
            image_count += 1
            image_data = rel.target_part.blob
            image_stream = io.BytesIO(image_data)
            
            # 尝试打开图片以确定格式
            try:
                img = Image.open(image_stream)
                img_format = img.format.lower() if img.format else "jpeg"
            except Exception as e:
                print(f"无法识别图片格式: {e}")
                img_format = "jpeg"
            
            # 生成文件名
            image_filename = f"culture_image_{image_count}.{img_format}"
            image_path = os.path.join(output_dir, image_filename)
            
            # 保存图片
            with open(image_path, "wb") as f:
                f.write(image_data)
            
            image_info.append(image_filename)
            print(f"提取图片: {image_filename}")
    
    return image_info

def extract_text_in_order(docx_path):
    """按顺序提取文档中的文字"""
    doc = Document(docx_path)
    text_content = []
    
    for para in doc.paragraphs:
        if para.text.strip():
            text_content.append(para.text)
    
    return text_content

def main():
    docx_path = "d:\\trae\\tour\\文化(1).docx"
    output_dir = "d:\\trae\\tour\\images"
    
    # 提取图片
    print("开始提取图片...")
    image_files = extract_images_with_order(docx_path, output_dir)
    
    # 提取文字
    print("\n开始提取文字...")
    text_content = extract_text_in_order(docx_path)
    
    # 保存提取结果
    with open("extracted_content.txt", "w", encoding="utf-8") as f:
        f.write("=== 提取的文字内容 ===\n")
        for i, text in enumerate(text_content):
            f.write(f"{i+1}. {text}\n\n")
        
        f.write("\n=== 提取的图片文件 ===\n")
        for i, img_file in enumerate(image_files):
            f.write(f"{i+1}. {img_file}\n")
    
    print(f"\n提取完成！共提取 {len(text_content)} 段文字和 {len(image_files)} 张图片。")
    print("提取结果已保存到 extracted_content.txt")
    
    return text_content, image_files

if __name__ == "__main__":
    main()