# fileteansfer/config.py
import sqlite3
from dotenv import load_dotenv
import os
import hashlib
import time
from pathlib import Path

# 数据库配置
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "fileteansfer/data"
UPLOADS_DIR = DATA_DIR / "uploads"
DB_PATH = DATA_DIR / "app.db"


def ensure_dirs() -> None:
    """确保必要的目录存在"""
    for p in [DATA_DIR, UPLOADS_DIR]:
        p.mkdir(parents=True, exist_ok=True)


def get_db() -> sqlite3.Connection:
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str) -> str:
    """密码哈希函数"""
    salt = "static_salt_v1"
    return hashlib.sha256((salt + password).encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    """验证密码"""
    return hash_password(password) == password_hash


def init_db() -> None:
    """初始化数据库"""
    ensure_dirs()
    conn = get_db()
    cur = conn.cursor()
    cur.executescript(
        """
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS project_members (
            user_id INTEGER NOT NULL,
            project_id INTEGER NOT NULL,
            role TEXT NOT NULL DEFAULT 'member',
            PRIMARY KEY (user_id, project_id)
        );

        CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            unique_id TEXT UNIQUE NOT NULL,
            project_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            stored_path TEXT NOT NULL,
            mime_type TEXT,
            size_bytes INTEGER,
            uploaded_by INTEGER,
            uploaded_at INTEGER NOT NULL,
            category TEXT
        );

        CREATE TABLE IF NOT EXISTS shares (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER NOT NULL,
            token TEXT UNIQUE NOT NULL,
            expire_at INTEGER,
            max_downloads INTEGER,
            download_count INTEGER NOT NULL DEFAULT 0,
            created_by INTEGER,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS download_stats (
            file_id INTEGER PRIMARY KEY,
            download_count INTEGER DEFAULT 0,
            last_download_at INTEGER,
            FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
        );

        -- 添加项目密码表
        CREATE TABLE IF NOT EXISTS project_passwords (
            project_id INTEGER PRIMARY KEY,
            password_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
        );
        
        -- 添加文件夹表
        CREATE TABLE IF NOT EXISTS folders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            parent_id INTEGER,
            created_at INTEGER NOT NULL,
            created_by INTEGER NOT NULL,
            FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
            FOREIGN KEY (parent_id) REFERENCES folders (id) ON DELETE CASCADE
        );
        """
    )

    # 检查并添加 folder_id 列到 files 表
    try:
        cur.execute("ALTER TABLE files ADD COLUMN folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL")
    except sqlite3.OperationalError as e:
        # 列可能已经存在，忽略错误
        if "duplicate column name" not in str(e).lower():
            raise e

    conn.commit()

    # 初始化默认用户和项目
    cur.execute("SELECT COUNT(1) FROM users")
    if cur.fetchone()[0] == 0:
        now = int(time.time())
        default_username = os.getenv("ADMIN_USERNAME", "admin")
        default_password = os.getenv("ADMIN_PASSWORD", "admin123")
        cur.execute(
            "INSERT INTO users(username, password_hash, created_at) VALUES (?,?,?)",
            (default_username, hash_password(default_password), now),
        )
        conn.commit()

    cur.execute("SELECT COUNT(1) FROM projects")
    if cur.fetchone()[0] == 0:
        now = int(time.time())
        cur.execute(
            "INSERT INTO projects(name, created_at) VALUES (?,?)",
            ("default", now),
        )
        conn.commit()

    conn.close()
