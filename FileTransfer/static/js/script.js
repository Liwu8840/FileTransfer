document.addEventListener("DOMContentLoaded", () => {
    // 显示当前时间
        function updateTime() {
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');
            const timeString = `${hours}:${minutes}:${seconds}`;
            document.getElementById('current-time').textContent = timeString;
        }

    // 每秒更新时间
    updateTime();
    setInterval(updateTime, 1000);

    // 小猫相关元素
    const catIcon = document.getElementById('cat-icon');
    const modal = document.getElementById('id-modal');
    const closeBtn = document.querySelector('.close');
    const downloadBtn = document.getElementById('download-btn');
    const fileIdInput = document.getElementById('file-id');

    // 初始状态：cat_1
    let currentCatState = 'cat_1';

    // 点击小猫显示弹窗并切换到 cat_2
    catIcon.addEventListener('click', () => {
        if (currentCatState === 'cat_1') {
            catIcon.src = '/static/images/cat_2.png';
            currentCatState = 'cat_2';
        }
        modal.style.display = 'block';
    });

    // 关闭弹窗
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
        // 恢复为 cat_1
        if (currentCatState !== 'cat_1') {
            catIcon.src = '/static/images/cat_1.png';
            currentCatState = 'cat_1';
        }
    });

    // 点击弹窗外部关闭
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
            if (currentCatState !== 'cat_1') {
                catIcon.src = '/static/images/cat_1.png';
                currentCatState = 'cat_1';
            }
        }
    });

    // 下载按钮事件
    downloadBtn.addEventListener('click', () => {
        const fileId = fileIdInput.value.trim();
        if (fileId) {
            // 小猫跳跃动画
            catIcon.classList.add('jump');
            setTimeout(() => {
                catIcon.classList.remove('jump');
            }, 600);

            // 切换到 cat_3
            catIcon.src = '/static/images/cat_3.png';
            currentCatState = 'cat_3';

            // 关闭弹窗
            modal.style.display = 'none';

            // 触发下载（使用XMLHttpRequest处理错误）
            const downloadUrl = `/download/${fileId}`;

            const xhr = new XMLHttpRequest();
            xhr.open('GET', downloadUrl);
            xhr.responseType = 'blob';

            xhr.onload = function() {
                if (xhr.status === 200) {
                    // 下载成功
                    const blob = xhr.response;
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = fileId; // 或从响应头获取文件名
                    link.click();
                    URL.revokeObjectURL(link.href);
                } else if (xhr.status === 404) {
                    // 文件未找到
                    alert('文件未找到，请检查文件ID是否正确');
                } else {
                    // 其他错误
                    alert('下载失败，请稍后重试');
                }

                // 恢复小猫状态
                setTimeout(() => {
                    catIcon.src = '/static/images/cat_1.png';
                    currentCatState = 'cat_1';
                }, 1000);
            };

            xhr.onerror = function() {
                alert('下载失败，请检查网络连接');
                // 恢复小猫状态
                setTimeout(() => {
                    catIcon.src = '/static/images/cat_1.png';
                    currentCatState = 'cat_1';
                }, 1000);
            };

            xhr.send();

            // 清空输入框
            fileIdInput.value = '';
        } else {
            alert('请输入文件ID');
        }
    });

    // 回车键触发下载
    fileIdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            downloadBtn.click();
        }
    });
});
