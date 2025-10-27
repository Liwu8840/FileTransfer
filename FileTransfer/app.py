from __future__ import annotations
import re
import os
import sqlite3
import secrets
import time
import hashlib
import zipfile
from io import BytesIO

from flask import (
    Flask,
    request,
    session,
    redirect,
    url_for,
    render_template,
    send_from_directory,
    abort,
    jsonify,
)

from werkzeug.utils import secure_filename
from fileteansfer.config import (
    BASE_DIR,
    DATA_DIR,
    UPLOADS_DIR,
    DB_PATH,
    get_db,
    init_db,
    ensure_dirs,
    hash_password,
    verify_password
)

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(16))


def session_check() -> bool:
    return bool(session.get("user_id"))


def login_required():
    if not session_check():
        return redirect(url_for("login"))
    return None


# Flask 3.x 移除了 before_first_request；在应用上下文中初始化数据库
with app.app_context():
    init_db()


def custom_secure_filename(filename):
    """
    自定义安全文件名处理，保留中文字符
    """
    # 分离文件名和扩展名
    name, ext = os.path.splitext(filename)

    # 保留中文、字母、数字和部分安全符号
    # 移除可能危险的字符
    safe_name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', name)

    # 限制长度
    if len(safe_name) > 200:
        safe_name = safe_name[:200]

    return safe_name + ext


@app.route("/")
def index():
    if not session_check():
        return redirect(url_for("login"))
    return render_template("index.html")


@app.route("/api/projects", methods=["GET"])
def get_projects():
    """获取项目列表"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    conn = get_db()
    cur = conn.cursor()

    # 获取所有项目
    cur.execute("SELECT id, name FROM projects ORDER BY name")

    projects = [{"id": row["id"], "name": row["name"]} for row in cur.fetchall()]
    return jsonify(projects)


@app.route("/api/projects/<int:project_id>", methods=["GET"])
def get_project_detail(project_id: int):
    """获取项目详情，包括所有文件和文件夹"""
    try:
        if not session_check():
            return jsonify({"error": "未登录"}), 401

        conn = get_db()
        cur = conn.cursor()

        # 获取项目中的所有文件（不区分文件夹）
        cur.execute(
            """SELECT id, unique_id, filename, size_bytes, uploaded_at, category, folder_id 
               FROM files 
               WHERE project_id = ? 
               ORDER BY folder_id NULLS FIRST, uploaded_at DESC""",
            (project_id,)
        )

        files = []
        for row in cur.fetchall():
            # 获取下载次数
            cur.execute(
                "SELECT download_count FROM download_stats WHERE file_id = ?",
                (row["id"],)
            )
            download_count_result = cur.fetchone()
            download_count = download_count_result["download_count"] if download_count_result else 0

            files.append({
                "id": row["unique_id"],
                "name": row["filename"],
                "size": format_file_size(row["size_bytes"]),
                "upload_time": format_timestamp(row["uploaded_at"]),
                "type": row["category"],
                "folder_id": row["folder_id"],
                "download_count": download_count  # 添加下载次数字段
            })

        # 获取项目中的所有文件夹
        cur.execute(
            "SELECT id, name, parent_id, created_at FROM folders WHERE project_id = ? ORDER BY name",
            (project_id,)
        )

        folders = [{
            "id": row["id"],
            "name": row["name"],
            "parent_id": row["parent_id"],
            "created_at": row["created_at"]
        } for row in cur.fetchall()]

        return jsonify({
            "folders": folders,
            "files": files
        })
    except Exception as e:
        # 添加详细的错误日志
        print(f"Error in get_project_detail: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500



@app.route("/api/projects/<int:project_id>/folders/<int:folder_id>/files", methods=["GET"])
def get_folder_files(project_id, folder_id):
    """获取文件夹中的文件列表"""
    try:
        if not session_check():
            return jsonify({"error": "未登录"}), 401

        conn = get_db()
        cur = conn.cursor()

        # 验证文件夹是否存在且属于该项目
        cur.execute(
            "SELECT id FROM folders WHERE id = ? AND project_id = ?",
            (folder_id, project_id)
        )
        if not cur.fetchone():
            return jsonify({"error": "文件夹不存在"}), 404

        # 获取文件夹中的所有文件
        cur.execute(
            """SELECT id, unique_id, filename, size_bytes, uploaded_at, category 
               FROM files 
               WHERE project_id = ? AND folder_id = ? 
               ORDER BY uploaded_at DESC""",
            (project_id, folder_id)
        )

        files = []
        for row in cur.fetchall():
            # 获取下载次数 - 修复查询逻辑
            cur.execute(
                "SELECT download_count FROM download_stats WHERE file_id = ?",
                (row["id"],)
            )
            download_count_result = cur.fetchone()
            download_count = download_count_result["download_count"] if download_count_result else 0

            files.append({
                "id": row["unique_id"],
                "name": row["filename"],
                "size": format_file_size(row["size_bytes"]),
                "upload_time": format_timestamp(row["uploaded_at"]),
                "type": row["category"],
                "download_count": download_count
            })

        return jsonify({"files": files})
    except Exception as e:
        return jsonify({"error": str(e)}), 500



@app.route("/api/files/delete", methods=["POST"])
def delete_files():
    """批量删除文件"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    data = request.get_json()
    file_ids = data.get("fileIds", [])
    project_id = data.get("projectId")

    if not file_ids or not project_id:
        return jsonify({"error": "缺少必要参数"}), 400

    conn = get_db()
    cur = conn.cursor()

    try:
        deleted_count = 0
        for file_id in file_ids:
            # 查找文件信息
            cur.execute(
                "SELECT filename, folder_id, stored_path FROM files WHERE unique_id = ? AND project_id = ?",
                (file_id, project_id)
            )
            file_row = cur.fetchone()

            if file_row:
                # 删除文件系统中的文件
                file_path = os.path.join(UPLOADS_DIR, file_row["stored_path"])
                if os.path.exists(file_path):
                    os.remove(file_path)

                # 删除数据库记录
                cur.execute(
                    "DELETE FROM files WHERE unique_id = ? AND project_id = ?",
                    (file_id, project_id)
                )

                # 删除下载统计记录
                cur.execute(
                    "DELETE FROM download_stats WHERE file_id = (SELECT id FROM files WHERE unique_id = ?)",
                    (file_id,)
                )

                deleted_count += 1

        conn.commit()
        return jsonify({"success": True, "deleted_count": deleted_count})
    except Exception as e:
        conn.rollback()
        return jsonify({"error": f"删除文件时发生错误: {str(e)}"}), 500


def format_file_size(size_bytes: int) -> str:
    """格式化文件大小"""
    if size_bytes < 1024:
        return f"{size_bytes}B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f}KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f}MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.1f}GB"


def format_timestamp(timestamp: int) -> str:
    """格式化时间戳"""
    return time.strftime("%Y-%m-%d %H:%M", time.localtime(timestamp))


# 在 app.py 中添加密码处理函数
def hash_project_password(password: str) -> str:
    """项目密码哈希函数"""
    salt = "project_salt_v1"
    return hashlib.sha256((salt + password).encode()).hexdigest()


# 修改 create_project 函数
@app.route("/projects/create", methods=["POST"])
def create_project():
    """创建项目"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    name = request.form.get("name", "").strip()
    password = request.form.get("password", "").strip()

    if not name:
        return jsonify({"error": "项目名称不能为空"}), 400

    if not password:
        return jsonify({"error": "项目密码不能为空"}), 400

    conn = get_db()
    cur = conn.cursor()
    now = int(time.time())
    try:
        cur.execute("INSERT INTO projects(name, created_at) VALUES (?,?)", (name, now))
        project_id = cur.lastrowid
        cur.execute(
            "INSERT INTO project_members(user_id, project_id, role) VALUES (?,?,?)",
            (session["user_id"], project_id, "owner"),
        )
        # 保存项目密码
        password_hash = hash_project_password(password)
        cur.execute(
            "INSERT INTO project_passwords(project_id, password_hash, created_at) VALUES (?,?,?)",
            (project_id, password_hash, now)
        )
        conn.commit()

        return jsonify({"success": True, "project_id": project_id})
    except sqlite3.IntegrityError:
        return jsonify({"error": "项目名称已存在"}), 400


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        conn = get_db()
        cur = conn.cursor()
        cur.execute("SELECT id, password_hash FROM users WHERE username = ?", (username,))
        row = cur.fetchone()
        if row and verify_password(password, row["password_hash"]):
            session["user_id"] = row["id"]
            session["username"] = username
            return redirect(url_for("index"))
        return render_template("login.html", error="用户名或密码错误")
    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        if not username or not password:
            return render_template("register.html", error="用户名和密码不能为空")
        conn = get_db()
        cur = conn.cursor()
        try:
            now = int(time.time())
            cur.execute(
                "INSERT INTO users(username, password_hash, created_at) VALUES (?,?,?)",
                (username, hash_password(password), now),
            )
            conn.commit()
        except sqlite3.IntegrityError:
            return render_template("register.html", error="用户名已存在")
        cur.execute("SELECT id FROM users WHERE username = ?", (username,))
        row = cur.fetchone()
        session["user_id"] = row["id"]
        session["username"] = username
        return redirect(url_for("index"))
    return render_template("register.html")


@app.route("/api/projects/<int:project_id>/folders/<int:folder_id>/upload", methods=["POST"])
def upload_files_to_folder(project_id, folder_id):
    """上传文件到指定文件夹"""
    try:
        if not session_check():
            return jsonify({"error": "未登录"}), 401

        # 验证文件夹是否存在
        conn = get_db()
        cur = conn.cursor()
        cur.execute(
            "SELECT id FROM folders WHERE id = ? AND project_id = ?",
            (folder_id, project_id)
        )
        if not cur.fetchone():
            return jsonify({"error": "文件夹不存在"}), 404

        # 处理上传的文件
        uploaded_files = request.files.getlist("files")
        if not uploaded_files:
            return jsonify({"error": "没有文件被上传"}), 400

        uploaded_count = 0
        failed_files = []

        for file in uploaded_files:
            if file and file.filename:
                filename = custom_secure_filename(file.filename)
                if filename:
                    try:
                        # 生成唯一ID
                        unique_id = secrets.token_hex(4).upper()

                        # 确保项目上传目录存在
                        project_upload_dir = os.path.join(UPLOADS_DIR, str(project_id))
                        folder_path = os.path.join(project_upload_dir, str(folder_id))
                        os.makedirs(folder_path, exist_ok=True)

                        # 保存文件
                        file_path = os.path.join(folder_path, filename)
                        file.save(file_path)

                        # 获取文件信息
                        file_size = os.path.getsize(file_path)
                        file_category = get_file_category(filename)

                        # 保存到数据库
                        now = int(time.time())
                        cur.execute(
                            """INSERT INTO files 
                               (unique_id, project_id, folder_id, filename, stored_path, size_bytes, uploaded_at, category, uploaded_by) 
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                            (unique_id, project_id, folder_id, filename,
                             os.path.join(str(project_id), str(folder_id), filename),
                             file_size, now, file_category, session["user_id"])
                        )
                        uploaded_count += 1
                    except Exception as e:
                        failed_files.append({
                            "filename": filename,
                            "error": str(e)
                        })

        conn.commit()

        if failed_files:
            return jsonify({
                "uploaded_count": uploaded_count,
                "failed_files": failed_files
            }), 206  # Partial Content
        else:
            return jsonify({
                "uploaded_count": uploaded_count
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


def get_file_category(filename: str) -> str:
    """根据文件扩展名确定文件类别"""
    extension = os.path.splitext(filename)[1].lower()
    categories = {
        '.pdf': '文档',
        '.doc': '文档',
        '.docx': '文档',
        '.txt': '文档',
        '.xls': '表格',
        '.xlsx': '表格',
        '.ppt': '演示文稿',
        '.pptx': '演示文稿',
        '.jpg': '图片',
        '.jpeg': '图片',
        '.png': '图片',
        '.gif': '图片',
        '.bmp': '图片',
        '.zip': '压缩包',
        '.rar': '压缩包',
        '.7z': '压缩包'
    }
    return categories.get(extension, '其他')


# 修复 app.py 中的 preview_file 函数
@app.route("/api/projects/<int:project_id>/files/<string:file_id>/preview")
def preview_file(project_id: int, file_id: str):
    """预览文件"""
    if not session_check():
        return abort(401)

    conn = get_db()
    cur = conn.cursor()

    # 查找文件（根据unique_id查找真实的文件名）
    cur.execute(
        "SELECT filename, folder_id FROM files WHERE project_id = ? AND unique_id = ?",
        (project_id, file_id)
    )
    row = cur.fetchone()
    if not row:
        return abort(404)

    filename = row["filename"]
    folder_id = row["folder_id"]

    # 根据是否有文件夹ID构建文件路径
    if folder_id:
        file_path = os.path.join(UPLOADS_DIR, str(project_id), str(folder_id), filename)
    else:
        file_path = os.path.join(UPLOADS_DIR, str(project_id), filename)

    if not os.path.exists(file_path):
        return abort(404)

    # 更新下载统计
    now = int(time.time())
    cur.execute(
        """INSERT OR REPLACE INTO download_stats 
           (file_id, download_count, last_download_at) 
           VALUES (
               (SELECT id FROM files WHERE project_id = ? AND unique_id = ?),
               COALESCE((SELECT download_count FROM download_stats WHERE file_id = 
                   (SELECT id FROM files WHERE project_id = ? AND unique_id = ?)) + 1, 1),
               ?
           )""",
        (project_id, file_id, project_id, file_id, now)
    )
    conn.commit()

    # 根据是否有文件夹ID构建发送目录路径
    if folder_id:
        return send_from_directory(
            os.path.join(UPLOADS_DIR, str(project_id), str(folder_id)),
            filename,
            as_attachment=False  # 在浏览器中打开而不是下载
        )
    else:
        return send_from_directory(
            os.path.join(UPLOADS_DIR, str(project_id)),
            filename,
            as_attachment=False  # 在浏览器中打开而不是下载
        )



@app.route("/api/projects/<int:project_id>/files/<string:file_id>/download")
def download_file(project_id: int, file_id: str):
    """下载文件"""
    if not session_check():
        return abort(401)

    conn = get_db()
    cur = conn.cursor()
    # 查找文件
    cur.execute(
        "SELECT filename, folder_id FROM files WHERE project_id = ? AND unique_id = ?",
        (project_id, file_id)
    )
    row = cur.fetchone()
    if not row:
        return abort(404)

    filename = row["filename"]
    folder_id = row["folder_id"]

    # 根据是否有文件夹ID构建文件路径
    if folder_id:
        file_path = os.path.join(UPLOADS_DIR, str(project_id), str(folder_id), filename)
    else:
        file_path = os.path.join(UPLOADS_DIR, str(project_id), filename)

    if not os.path.exists(file_path):
        return abort(404)

    # 更新下载统计
    now = int(time.time())
    cur.execute(
        """INSERT OR REPLACE INTO download_stats 
           (file_id, download_count, last_download_at) 
           VALUES (
               (SELECT id FROM files WHERE project_id = ? AND unique_id = ?),
               COALESCE((SELECT download_count FROM download_stats WHERE file_id = 
                   (SELECT id FROM files WHERE project_id = ? AND unique_id = ?)) + 1, 1),
               ?
           )""",
        (project_id, file_id, project_id, file_id, now)
    )
    conn.commit()

    # 根据是否有文件夹ID构建发送目录路径
    if folder_id:
        return send_from_directory(
            os.path.join(UPLOADS_DIR, str(project_id), str(folder_id)),
            filename,
            as_attachment=True  # 强制下载
        )
    else:
        return send_from_directory(
            os.path.join(UPLOADS_DIR, str(project_id)),
            filename,
            as_attachment=True  # 强制下载
        )



@app.route("/api/projects/<int:project_id>/delete", methods=["POST"])
def delete_project(project_id: int):
    """删除项目"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    # 检查用户是否是项目所有者
    conn = get_db()
    cur = conn.cursor()
    # 验证密码
    data = request.get_json()
    password = data.get("password", "")
    if not password:
        return jsonify({"error": "请输入密码"}), 400

    # 获取项目密码哈希
    cur.execute(
        "SELECT password_hash FROM project_passwords WHERE project_id = ?",
        (project_id,)
    )
    password_row = cur.fetchone()
    if not password_row or not verify_project_password(password, password_row["password_hash"]):
        return jsonify({"error": "密码错误"}), 403

    try:
        # 删除项目相关文件
        project_dir = os.path.join(UPLOADS_DIR, str(project_id))
        if os.path.exists(project_dir):
            import shutil
            shutil.rmtree(project_dir)

        # 删除数据库中的相关记录
        cur.execute("DELETE FROM download_stats WHERE file_id IN (SELECT id FROM files WHERE project_id = ?)",
                    (project_id,))
        cur.execute("DELETE FROM files WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM project_passwords WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM project_members WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        conn.commit()

        return jsonify({"success": True})
    except Exception as e:
        conn.rollback()
        return jsonify({"error": f"删除项目时发生错误: {str(e)}"}), 500


@app.route("/download/<string:file_id>")
def download_file_by_id(file_id):
    """通过文件ID下载文件（全局访问接口）"""
    conn = get_db()
    cur = conn.cursor()

    # 根据unique_id查找文件（移除用户权限检查）
    cur.execute(
        """SELECT project_id, filename FROM files 
           WHERE unique_id = ?""",
        (file_id,)
    )
    row = cur.fetchone()
    if not row:
        # 返回文件未找到的错误页面
        return render_template("error.html",
                               error="文件未找到",
                               message="找不到ID为 {} 的文件，请检查文件ID是否正确。".format(file_id)), 404

    project_id = row["project_id"]
    filename = row["filename"]
    file_path = os.path.join(UPLOADS_DIR, str(project_id), filename)

    if not os.path.exists(file_path):
        # 返回文件不存在的错误页面
        return render_template("error.html",
                               error="文件不存在",
                               message="文件 {} 在服务器上不存在，可能已被删除。".format(filename)), 404

    # 更新下载统计
    now = int(time.time())
    cur.execute(
        """INSERT OR REPLACE INTO download_stats 
           (file_id, download_count, last_download_at) 
           VALUES (
               (SELECT id FROM files WHERE unique_id = ?),
               COALESCE((SELECT download_count FROM download_stats WHERE file_id = 
                   (SELECT id FROM files WHERE unique_id = ?)) + 1, 1),
               ?
           )""",
        (file_id, file_id, now)
    )
    conn.commit()

    return send_from_directory(
        os.path.join(UPLOADS_DIR, str(project_id)),
        filename,
        as_attachment=True
    )


@app.route("/api/projects/<int:project_id>/folders", methods=["POST"])
def create_folder(project_id):
    """创建文件夹"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    folder_name = request.json.get("name", "").strip()
    parent_id = request.json.get("parent_id")  # 可选的父文件夹ID

    if not folder_name:
        return jsonify({"error": "文件夹名称不能为空"}), 400

    conn = get_db()
    cur = conn.cursor()

    try:
        now = int(time.time())
        cur.execute(
            "INSERT INTO folders (project_id, name, parent_id, created_at, created_by) VALUES (?, ?, ?, ?, ?)",
            (project_id, folder_name, parent_id, now, session["user_id"])
        )
        conn.commit()
        folder_id = cur.lastrowid

        return jsonify({
            "success": True,
            "folder_id": folder_id,
            "name": folder_name
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/projects/<int:project_id>/folders/<int:folder_id>", methods=["DELETE"])
def delete_folder(project_id, folder_id):
    """删除文件夹（递归删除文件夹内所有内容）"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    conn = get_db()
    cur = conn.cursor()

    try:
        # 删除文件夹内的所有文件
        cur.execute(
            "DELETE FROM files WHERE project_id = ? AND folder_id = ?",
            (project_id, folder_id)
        )

        # 删除文件夹本身
        cur.execute(
            "DELETE FROM folders WHERE id = ? AND project_id = ?",
            (folder_id, project_id)
        )

        conn.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/projects/<int:project_id>/folders", methods=["GET"])
def get_folders(project_id):
    """获取项目中的文件夹列表"""
    if not session_check():
        return jsonify({"error": "未登录"}), 401

    conn = get_db()
    cur = conn.cursor()

    cur.execute(
        "SELECT id, name, parent_id, created_at FROM folders WHERE project_id = ? ORDER BY name",
        (project_id,)
    )

    folders = [{
        "id": row["id"],
        "name": row["name"],
        "parent_id": row["parent_id"],
        "created_at": row["created_at"]
    } for row in cur.fetchall()]

    return jsonify(folders)


@app.route("/api/upload", methods=["POST"])
def upload_files():
    """上传文件到项目根目录"""
    try:
        if not session_check():
            return jsonify({"error": "未登录"}), 401

        project_id = request.form.get("project_id", type=int)
        if not project_id:
            return jsonify({"error": "缺少项目ID"}), 400

        # 处理上传的文件
        uploaded_files = request.files.getlist("files")
        if not uploaded_files:
            return jsonify({"error": "没有文件被上传"}), 400

        uploaded_count = 0
        failed_files = []

        for file in uploaded_files:
            if file and file.filename:
                filename = custom_secure_filename(file.filename)
                if filename:
                    try:
                        # 生成唯一ID
                        unique_id = secrets.token_hex(4).upper()

                        # 确保项目上传目录存在
                        project_upload_dir = os.path.join(UPLOADS_DIR, str(project_id))
                        os.makedirs(project_upload_dir, exist_ok=True)

                        # 保存文件
                        file_path = os.path.join(project_upload_dir, filename)
                        file.save(file_path)

                        # 获取文件信息
                        file_size = os.path.getsize(file_path)
                        file_category = get_file_category(filename)

                        # 保存到数据库
                        now = int(time.time())
                        conn = get_db()
                        cur = conn.cursor()
                        cur.execute(
                            """INSERT INTO files 
                               (unique_id, project_id, filename, stored_path, size_bytes, uploaded_at, category, uploaded_by) 
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                            (unique_id, project_id, filename,
                             os.path.join(str(project_id), filename),
                             file_size, now, file_category, session["user_id"])
                        )
                        conn.commit()
                        uploaded_count += 1
                    except Exception as e:
                        failed_files.append({
                            "filename": filename,
                            "error": str(e)
                        })

        if failed_files:
            return jsonify({
                "uploaded_count": uploaded_count,
                "failed_files": failed_files
            }), 206  # Partial Content
        else:
            return jsonify({
                "uploaded_count": uploaded_count
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# 添加文件夹打包下载路由
@app.route("/api/projects/<int:project_id>/folders/<int:folder_id>/download", methods=["GET"])
def download_folder(project_id: int, folder_id: int):
    """打包下载整个文件夹"""
    if not session_check():
        return abort(401)

    conn = get_db()
    cur = conn.cursor()

    # 验证文件夹是否存在且属于该项目
    cur.execute(
        "SELECT name FROM folders WHERE id = ? AND project_id = ?",
        (folder_id, project_id)
    )
    folder_row = cur.fetchone()
    if not folder_row:
        return abort(404)

    folder_name = folder_row["name"]

    # 获取文件夹中的所有文件
    cur.execute(
        "SELECT unique_id, filename FROM files WHERE project_id = ? AND folder_id = ?",
        (project_id, folder_id)
    )
    files = cur.fetchall()

    if not files:
        # 如果文件夹为空，返回空的zip文件
        empty_zip_buffer = BytesIO()
        with zipfile.ZipFile(empty_zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            pass  # 创建空的zip文件
        empty_zip_buffer.seek(0)

        zip_filename = f"{folder_name}.zip"
        return send_from_directory(
            directory=os.path.dirname(__file__) or ".",
            path="",
            as_attachment=True,
            download_name=zip_filename
        )

    # 创建内存中的zip文件
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        for file_row in files:
            filename = file_row["filename"]
            unique_id = file_row["unique_id"]

            # 构建文件路径
            file_path = os.path.join(UPLOADS_DIR, str(project_id), str(folder_id), filename)

            # 检查文件是否存在
            if os.path.exists(file_path):
                # 添加文件到zip中
                zip_file.write(file_path, filename)

    # 将指针移到开始位置
    zip_buffer.seek(0)

    # 构造下载文件名
    zip_filename = f"{folder_name}.zip"

    # 创建响应
    from flask import Response
    return Response(
        zip_buffer.getvalue(),
        mimetype='application/zip',
        headers={'Content-Disposition': f'attachment; filename={zip_filename}'}
    )

def verify_project_password(password: str, password_hash: str) -> bool:
    """验证项目密码"""
    salt = "project_salt_v1"
    expected_hash = hashlib.sha256((salt + password).encode()).hexdigest()
    return expected_hash == password_hash


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
