"""
    读取文件，或者文件信息
"""

import os
from typing import List, Dict, Any


class FileManager:
    """
    文件管理类，用于读取指定目录下的文件和文件夹信息
    """

    def __init__(self, base_path: str = "fileteansfer/data/uploads"):
        """
        初始化文件管理器

        Args:
            base_path (str): 基础路径，默认为"fileteansfer/data/uploads"
        """
        self.base_path = base_path

    def get_all_items(self, project_id: str = None) -> Dict[str, List[Dict[str, Any]]]:
        """
        获取目录下所有文件和文件夹的信息

        Returns:
            Dict[str, List[Dict[str, Any]]]: 包含文件夹和文件信息的字典
        """
        target_path = os.path.join(self.base_path, project_id) if project_id else self.base_path
        self.base_path = target_path

        folders = self.get_folder_names()
        files = self.get_file_details()

        return {
            "folders": folders,
            "files": files
        }

    def get_file_details(self) -> List[Dict[str, Any]]:
        """
        获取所有文件的详细信息（名称、大小、类型）

        Returns:
            List[Dict[str, Any]]: 文件详细信息列表
        """
        files = []
        if os.path.exists(self.base_path):
            for item in os.listdir(self.base_path):
                item_path = os.path.join(self.base_path, item)
                if os.path.isfile(item_path):
                    file_stats = os.stat(item_path)
                    file_size = file_stats.st_size
                    _, file_extension = os.path.splitext(item)

                    files.append({
                        "name": item,  # 确保返回完整文件名
                        "size": file_size,
                        "type": file_extension.lower() if file_extension else "unknown"
                    })
        return files

    def get_folder_names(self) -> List[Dict[str, str]]:
        """
        获取所有文件夹的名称

        Returns:
            List[Dict[str, str]]: 文件夹名称列表
        """
        folders = []
        if os.path.exists(self.base_path):
            for item in os.listdir(self.base_path):
                item_path = os.path.join(self.base_path, item)
                if os.path.isdir(item_path):
                    folders.append({
                        "name": item
                    })
        return folders

    def get_file_types(self) -> List[str]:
        """
        获取所有文件的类型

        Returns:
            List[str]: 文件类型列表
        """
        file_details = self.get_file_details()
        file_types = list(set([file["type"] for file in file_details]))
        return file_types


# 使用示例
if __name__ == "__main__":
    # 创建文件管理器实例
    file_manager = FileManager()
    # 获取所有项目信息
    all_items = file_manager.get_all_items()
    print("所有项目:", all_items)

    # 获取文件夹名称
    folders = file_manager.get_folder_names()
    print("文件夹:", folders)

    # 获取文件详细信息
    files = file_manager.get_file_details()
    print("文件详情:", files)

    # 获取文件类型
    file_types = file_manager.get_file_types()
    print("文件类型:", file_types)
