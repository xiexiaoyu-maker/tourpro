#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import re

def analyze_html_images(html_path):
    """分析HTML文件中图片的使用情况"""
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # 提取所有图片标签
    img_pattern = re.compile(r'<img\s+[^>]*src="([^"]+)"[^>]*>', re.IGNORECASE)
    img_tags = img_pattern.findall(content)
    
    print("=== HTML中使用的图片列表 ===")
    print("=" * 40)
    for i, img_src in enumerate(img_tags, 1):
        print(f"{i}. {img_src}")
    
    return img_tags

if __name__ == "__main__":
    html_path = "d:\\trae\\tour\\culture.html"
    analyze_html_images(html_path)