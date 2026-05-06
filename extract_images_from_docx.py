#!/usr/bin/env python3
"""
从Word文档中提取图片并保存到指定目录
"""

import os
from docx import Document
from docx.image.exceptions import UnrecognizedImageError

def extract_images_from_docx(docx_path, output_dir):
    """
    从Word文档中提取图片并保存到指定目录
    
    Args:
        docx_path: Word文档路径
        output_dir: 图片输出目录
        
    Returns:
        list: 提取的图片文件路径列表
    """
    try:
        # 创建输出目录（如果不存在）
        os.makedirs(output_dir, exist_ok=True)
        
        # 打开Word文档
        doc = Document(docx_path)
        
        # 图片计数器
        image_count = 0
        extracted_images = []
        
        # 遍历文档中的所有关系
        for rel in doc.part.rels.values():
            # 检查关系是否为图片
            if "image" in rel.target_ref:
                try:
                    # 获取图片文件名和扩展名
                    image_ext = os.path.splitext(rel.target_ref)[1]
                    image_filename = f"culture_image_{image_count}{image_ext}"
                    image_path = os.path.join(output_dir, image_filename)
                    
                    # 保存图片
                    with open(image_path, "wb") as f:
                        f.write(rel.target_part.blob)
                    
                    image_count += 1
                    extracted_images.append(image_filename)
                    print(f"提取图片: {image_filename}")
                    
                except UnrecognizedImageError:
                    print(f"无法识别的图片格式: {rel.target_ref}")
                except Exception as e:
                    print(f"提取图片失败: {e}")
        
        # 遍历内联图片
        for paragraph in doc.paragraphs:
            for run in paragraph.runs:
                if run.element.drawing_lst:
                    for drawing in run.element.drawing_lst:
                        try:
                            # 获取图片数据
                            blip = drawing.inline.graphic.graphicData.pic.blipFill.blip
                            rId = blip.embed
                            
                            # 保存图片
                            if rId in doc.part.rels:
                                rel = doc.part.rels[rId]
                                image_ext = os.path.splitext(rel.target_ref)[1]
                                image_filename = f"culture_image_{image_count}{image_ext}"
                                image_path = os.path.join(output_dir, image_filename)
                                
                                with open(image_path, "wb") as f:
                                    f.write(rel.target_part.blob)
                                
                                image_count += 1
                                extracted_images.append(image_filename)
                                print(f"提取内联图片: {image_filename}")
                                
                        except Exception as e:
                            print(f"提取内联图片失败: {e}")
        
        return extracted_images
        
    except Exception as e:
        print(f"从Word文档提取图片失败: {e}")
        return []

def main():
    """主函数"""
    docx_path = r'd:\trae\tour\文化(1).docx'
    output_dir = r'd:\trae\tour\images'
    
    if not os.path.exists(docx_path):
        print(f"Word文档不存在: {docx_path}")
        return
    
    # 提取图片
    extracted_images = extract_images_from_docx(docx_path, output_dir)
    
    if extracted_images:
        print(f"\n成功提取 {len(extracted_images)} 张图片到目录: {output_dir}")
        print("提取的图片列表:")
        for image in extracted_images:
            print(f"- {image}")
    else:
        print("未提取到任何图片")

if __name__ == "__main__":
    main()