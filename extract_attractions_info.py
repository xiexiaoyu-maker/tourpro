from docx import Document
import os
import shutil
from PIL import Image
import io

def extract_content_from_docx(docx_path):
    """从Word文档中提取文字和图片"""
    doc = Document(docx_path)
    text_content = []
    image_files = []
    
    # 提取文字
    for para in doc.paragraphs:
        if para.text.strip():
            text_content.append(para.text)
    
    # 提取图片
    image_count = 0
    for rel in doc.part.rels.values():
        if "image" in rel.target_ref:
            image_count += 1
            image_data = rel.target_part.blob
            image_stream = io.BytesIO(image_data)
            
            # 确定图片格式
            try:
                img = Image.open(image_stream)
                img_format = img.format.lower() if img.format else "jpeg"
            except Exception as e:
                print(f"无法识别图片格式: {e}")
                img_format = "jpeg"
            
            # 生成文件名
            file_name = os.path.splitext(os.path.basename(docx_path))[0]
            image_filename = f"{file_name}_image_{image_count}.{img_format}"
            image_path = os.path.join("d:\\trae\\tour\\images", image_filename)
            
            # 保存图片
            with open(image_path, "wb") as f:
                f.write(image_data)
            
            image_files.append(image_filename)
            print(f"提取图片: {image_filename}")
    
    return text_content, image_files

def main():
    docx_files = [
        "d:\\trae\\tour\\安阳林虑山.docx",
        "d:\\trae\\tour\\鹤壁云梦山.docx",
        "d:\\trae\\tour\\焦作云台山.docx",
        "d:\\trae\\tour\\新乡八里沟.docx"
    ]
    
    all_content = {}
    
    for docx_file in docx_files:
        print(f"\n=== 处理文件: {docx_file} ===")
        text_content, image_files = extract_content_from_docx(docx_file)
        
        file_name = os.path.splitext(os.path.basename(docx_file))[0]
        all_content[file_name] = {
            "text": text_content,
            "images": image_files
        }
        
        # 保存文字内容到文件
        with open(f"{file_name}_text.txt", "w", encoding="utf-8") as f:
            for i, text in enumerate(text_content):
                f.write(f"{i+1}. {text}\n\n")
    
    print("\n=== 所有文件处理完成 ===")
    for file_name, content in all_content.items():
        print(f"{file_name}: {len(content['text'])} 段文字, {len(content['images'])} 张图片")
    
    return all_content

if __name__ == "__main__":
    main()