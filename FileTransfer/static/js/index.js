// 在 index.js 开头添加一个工具函数
function ensureFileInputExists() {
    let fileInput = document.getElementById('file-input');

    if (!fileInput) {
        // 查找原始的文件输入框位置
        const originalDropArea = document.getElementById('drop-area');
        if (originalDropArea) {
            fileInput = originalDropArea.querySelector('#file-input');
        }

        // 如果还是找不到，创建一个新的
        if (!fileInput) {
            fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.id = 'file-input';
            fileInput.multiple = true;
            fileInput.style.display = 'none';

            // 添加到页面主体中
            document.body.appendChild(fileInput);

            // 重新绑定事件处理器
            fileInput.addEventListener('change', handleFileInputChange);
        }
    }

    return fileInput;
}

// 提取文件输入变化处理逻辑为独立函数
function handleFileInputChange(e) {
    const files = e.target.files;
    const folderId = e.target.dataset.folderId;
    const activeProjectLink = document.querySelector('#project-list a.active');
    const projectId = activeProjectLink?.dataset.projectId;

    if (folderId && projectId) {
        uploadFilesToFolder(files, projectId, folderId);
        delete e.target.dataset.folderId;
    } else {
        uploadFiles(files);
    }
}

// 确保原始文件输入框有正确的事件监听器
document.addEventListener('DOMContentLoaded', function() {
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
        // 移除所有已有的事件监听器
        const newFileInput = fileInput.cloneNode(true);
        fileInput.parentNode.replaceChild(newFileInput, fileInput);
        // 重新绑定事件
        newFileInput.addEventListener('change', handleFileInputChange);
    }
});

// 处理拖拽上传
const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('file-input');

dropArea.addEventListener('click', () => {
  fileInput.click();
});

dropArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropArea.classList.add('dragover');
});

dropArea.addEventListener('dragleave', () => {
  dropArea.classList.remove('dragover');
});

dropArea.addEventListener('drop', (e) => {
  e.preventDefault();
  dropArea.classList.remove('dragover');

  const files = e.dataTransfer.files;
  uploadFiles(files);
});

// 修改文件输入框的 change 事件监听器
fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    // 检查是否有目标文件夹
    const folderId = e.target.dataset.folderId;
    const activeProjectLink = document.querySelector('#project-list a.active');
    const projectId = activeProjectLink?.dataset.projectId;

    if (folderId && projectId) {
        // 上传到指定文件夹
        uploadFilesToFolder(files, projectId, folderId);
        // 清除文件夹ID数据
        delete e.target.dataset.folderId;
    } else {
        // 上传到项目根目录
        uploadFiles(files);
    }
});

// 创建项目函数
function createProject() {
  // 创建悬浮窗容器
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'create-project-modal';

  // 生成随机密码的函数
  function generatePassword(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  modal.innerHTML = `
    <div class="modal-content">
      <span class="close">&times;</span>
      <h2>创建新项目</h2>
      <form id="create-project-form">
        <div class="form-group">
          <label for="project-name">项目名称:</label>
          <input type="text" id="project-name" required placeholder="请输入项目名称">
        </div>
        <div class="form-group">
          <label for="project-password">项目密码:</label>
          <div class="password-input-container">
            <input type="text" id="project-password" required placeholder="请输入8位字母数字组合密码" minlength="8">
            <button type="button" id="generate-password" title="生成随机密码">🎲</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" id="cancel-create">取消</button>
          <button type="submit">创建项目</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  // 获取元素引用
  const closeModal = modal.querySelector('.close');
  const cancelBtn = modal.querySelector('#cancel-create');
  const form = modal.querySelector('#create-project-form');
  const passwordInput = modal.querySelector('#project-password');
  const generateBtn = modal.querySelector('#generate-password');

  // 关闭模态框函数
  function closeCreateProjectModal() {
    document.body.removeChild(modal);
  }

  // 事件监听器
  closeModal.addEventListener('click', closeCreateProjectModal);
  cancelBtn.addEventListener('click', closeCreateProjectModal);

  // 点击模态框外部关闭
  window.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeCreateProjectModal();
    }
  });

  // 生成随机密码
  generateBtn.addEventListener('click', () => {
    const randomPassword = generatePassword();
    passwordInput.value = randomPassword;
  });

  // 表单提交处理
  form.addEventListener('submit', function(e) {
    e.preventDefault();

    const projectName = document.getElementById('project-name').value.trim();
    const projectPassword = document.getElementById('project-password').value;

    // 验证输入
    if (!projectName) {
      alert('项目名称不能为空！');
      return;
    }

    if (!projectPassword) {
      alert('项目密码不能为空！');
      return;
    }

    // 发送创建项目请求到后端
    const formData = new FormData();
    formData.append('name', projectName);
    formData.append('password', projectPassword);

    fetch('/projects/create', {
      method: 'POST',
      body: formData
    })
    .then(response => response.json())
    .then(data => {
      if (data.error) {
        alert(`创建失败: ${data.error}`);
      } else {
        alert(`项目 "${projectName}" 创建成功！`);
        closeCreateProjectModal();
        // 重新加载项目列表
        loadProjects();
      }
    })
    .catch(error => {
      console.error('Error:', error);
      alert('创建项目时发生错误');
    });
  });
}

// 添加加载状态提示
function showLoading() {
  const loading = document.createElement('div');
  loading.innerHTML = '<p>🌀 加载中...</p>';
  loading.style.textAlign = 'center';
  loading.style.padding = '1rem';
  return loading;
}

function hideLoading(element) {
  if (element && element.parentNode) {
    element.parentNode.removeChild(element);
  }
}

// 加载项目列表
function loadProjects() {
  const projectList = document.getElementById('project-list');
  projectList.innerHTML = '';

  // 显示加载状态
  const loading = showLoading();
  projectList.appendChild(loading);

  // 从后端获取真实项目数据
  fetch('/api/projects')
    .then(response => response.json())
    .then(projects => {
      hideLoading(loading);

      if (projects.error) {
        projectList.innerHTML = `<p>❌ 加载失败: ${projects.error}</p>`;
        return;
      }

      projects.forEach(project => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#';
        link.setAttribute('data-project-id', project.id);
        link.textContent = `📁 ${project.name}`;

        // 绑定点击事件，传递项目名称和点击的元素
        link.addEventListener('click', function(e) {
          e.preventDefault();
          loadProject(project.name, this);
        });

        li.appendChild(link);
        projectList.appendChild(li);
      });

      // 设置第一个项目为活动状态并自动加载
      if (projectList.firstChild) {
        const firstLink = projectList.firstChild.querySelector('a');
        firstLink.classList.add('active');
        // 自动加载第一个项目
        loadProject(firstLink.textContent.replace('📁 ', ''), firstLink);
      }
    })
    .catch(error => {
      hideLoading(loading);
      console.error('Load projects error:', error);
      projectList.innerHTML = '<p>❌ 加载项目列表时发生错误</p>';
    });
}

// 定义事件处理函数，避免重复定义
function handleCategoryClick(event) {
    // 更新活动按钮
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    // 获取选中的分类
    const category = event.target.getAttribute('data-category');

    // 获取当前活动的项目信息
    const activeLink = document.querySelector('#project-list a.active');
    const projectId = activeLink?.dataset.projectId;
    const projectName = activeLink?.textContent.replace('📁 ', '');

    if (!projectId) {
        console.error('项目ID未找到');
        return;
    }

    // 从已有的数据中获取文件分类信息，而不是重新获取
    const fileContainer = document.getElementById('file-container');
    const categoryStats = fileContainer.querySelector('.file-categories');

    // 重新构建fileCategories对象
    const fileCategories = {};
    const allFiles = []; // 这里需要从现有DOM中提取文件数据

    // 由于我们无法直接从DOM中提取原始数据，我们重新获取项目数据
    fetch(`/api/projects/${projectId}`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error('加载项目失败:', data.error);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            const allFiles = data.files || [];

            // 分类文件
            allFiles.forEach(file => {
                const fileCategory = file.type || '其他';
                if (!fileCategories[fileCategory]) {
                    fileCategories[fileCategory] = [];
                }
                fileCategories[fileCategory].push(file);
            });

            // 显示对应分类的文件
            // 找到displayFilesByCategory函数并调用它
            const displayFunction = fileContainer.querySelector('.button-container') ?
                () => {} : // 如果已经存在按钮容器，则不需要重新创建
                displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles);

            // 为了确保能调用到displayFilesByCategory，我们需要重新组织代码结构
        })
        .catch(error => {
            console.error('加载项目数据时出错:', error);
        });
}

// 将 displayFilesByCategory 函数移到 loadProject 函数外部
function displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles) {
    const fileContainer = document.getElementById('file-container');
    // 缓存常用的查询结果
    const existingElements = {
        table: fileContainer.querySelector('table'),
        searchInput: fileContainer.querySelector('input[type="text"]'),
        buttonContainer: fileContainer.querySelector('.button-container'),
        pagination: fileContainer.querySelector('.pagination')
    };

    // 批量移除元素
    Object.values(existingElements).forEach(element => {
        if (element && element.parentNode) {
            element.parentNode.removeChild(element);
        }
    });

    // 移除之前的文件列表和相关元素
    const existingTable = fileContainer.querySelector('table');
    const existingSearchInput = fileContainer.querySelector('input[type="text"]');
    const existingButtonContainer = fileContainer.querySelector('.button-container');
    const existingPagination = fileContainer.querySelector('.pagination');

    if (existingTable) existingTable.remove();
    if (existingSearchInput) existingSearchInput.remove();
    if (existingButtonContainer) existingButtonContainer.remove();
    if (existingPagination) existingPagination.remove();

    let filesToShow = [];
    if (category === 'all') {
        filesToShow = allFiles;
    } else {
        filesToShow = fileCategories[category] || [];
    }

    if (filesToShow.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 分页参数
    const itemsPerPage = 10;
    let currentPage = 1;
    const totalPages = Math.ceil(filesToShow.length / itemsPerPage);

    // 创建搜索框
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = '🔍 搜索文件...';
    fileContainer.appendChild(searchInput);

    // 显示文件表格的函数
    function renderFileTable(page) {
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, filesToShow.length);
        const pageFiles = filesToShow.slice(startIndex, endIndex);

        // 如果已存在表格，先移除
        const existingTable = fileContainer.querySelector('table');
        if (existingTable) existingTable.remove();

        const table = document.createElement('table');
        table.innerHTML = `  <thead>
            <tr>
              <th><input type="checkbox" id="select-all"></th>
              <th>文件名</th>
              <th>ID</th>
              <th>上传时间</th>
              <th>下载次数</th>
              <th>大小</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${pageFiles.map((file, index) => `      <tr>
                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                <td>📄 ${file.name}</td>
                <td>${file.id}</td>
                <td>${file.upload_time}</td>
                <td>${file.download_count}</td>
                <td>${file.size}</td>
                <td>
                  <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                  <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                  <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                </td>
              </tr>
            `).join('')}  </tbody>`;
        fileContainer.appendChild(table);

        // 添加全选功能
        const selectAllCheckbox = document.getElementById('select-all');
        const fileCheckboxes = document.querySelectorAll('.file-checkbox');

        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                fileCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
            });
        }

        // 文件复选框事件处理
        fileCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                const batchDeleteBtn = document.getElementById('batch-delete-btn');
                if (batchDeleteBtn) {
                    batchDeleteBtn.disabled = !anyChecked;
                }

                if (!this.checked) {
                    selectAllCheckbox.checked = false;
                } else {
                    const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                    selectAllCheckbox.checked = allChecked;
                }
            });
        });
    }

    // 创建分页控件的函数
    function renderPagination(currentPage, totalPages) {
        // 移除现有的分页控件
        const existingPagination = fileContainer.querySelector('.pagination');
        if (existingPagination) existingPagination.remove();

        if (totalPages <= 1) return;

        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'pagination';

        // 上一页按钮
        if (currentPage > 1) {
            const prevButton = document.createElement('button');
            prevButton.textContent = '上一页';
            prevButton.addEventListener('click', () => {
                renderFileTable(currentPage - 1);
                renderPagination(currentPage - 1, totalPages);
            });
            paginationContainer.appendChild(prevButton);
        }

        // 页码按钮
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.textContent = i;
            if (i === currentPage) {
                pageButton.classList.add('active');
            }
            pageButton.addEventListener('click', () => {
                renderFileTable(i);
                renderPagination(i, totalPages);
            });
            paginationContainer.appendChild(pageButton);
        }

        // 下一页按钮
        if (currentPage < totalPages) {
            const nextButton = document.createElement('button');
            nextButton.textContent = '下一页';
            nextButton.addEventListener('click', () => {
                renderFileTable(currentPage + 1);
                renderPagination(currentPage + 1, totalPages);
            });
            paginationContainer.appendChild(nextButton);
        }

        fileContainer.appendChild(paginationContainer);
    }

    // 初始渲染
    renderFileTable(currentPage);
    renderPagination(currentPage, totalPages);

    // 添加搜索功能
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        // 重新筛选文件
        const filteredFiles = filesToShow.filter(file =>
            file.name.toLowerCase().includes(searchTerm)
        );

        // 重新计算分页
        const filteredTotalPages = Math.ceil(filteredFiles.length / itemsPerPage);
        currentPage = 1;

        // 重新渲染
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, filteredFiles.length);
        const pageFiles = filteredFiles.slice(startIndex, endIndex);

        // 更新表格
        const tbody = fileContainer.querySelector('tbody');
        if (tbody) {
            tbody.innerHTML = pageFiles.map((file, index) => `
              <tr>
                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                <td>📄 ${file.name}</td>
                <td>${file.id}</td>
                <td>${file.upload_time}</td>
                <td>${file.download_count}</td>
                <td>${file.size}</td>
                <td>
                  <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                  <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                </td>
              </tr>
            `).join('');
        }

        // 重新渲染分页
        renderPagination(currentPage, filteredTotalPages);

        // 重新绑定事件
        const selectAllCheckbox = document.getElementById('select-all');
        const fileCheckboxes = document.querySelectorAll('.file-checkbox');

        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                fileCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
            });
        }

        fileCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                const batchDeleteBtn = document.getElementById('batch-delete-btn');
                if (batchDeleteBtn) {
                    batchDeleteBtn.disabled = !anyChecked;
                }

                if (!this.checked) {
                    selectAllCheckbox.checked = false;
                } else {
                    const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                    selectAllCheckbox.checked = allChecked;
                }
            });
        });
    });

    // 创建按钮容器
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'button-container';

    // 分别创建按钮（避免使用innerHTML，直接创建元素）
    const batchDeleteBtn = document.createElement('button');
    batchDeleteBtn.id = 'batch-delete-btn';
    batchDeleteBtn.textContent = '🗑️ 批量删除';
    batchDeleteBtn.disabled = true;

    const deleteProjectBtn = document.createElement('button');
    deleteProjectBtn.className = 'delete-project-btn';
    deleteProjectBtn.textContent = '🗑️ 删除项目';

    // 添加到容器
    buttonContainer.appendChild(batchDeleteBtn);
    buttonContainer.appendChild(deleteProjectBtn);
    fileContainer.appendChild(buttonContainer);

    // 批量删除按钮事件
    batchDeleteBtn.addEventListener('click', function() {
        const selectedFiles = Array.from(document.querySelectorAll('.file-checkbox:checked'))
            .map(checkbox => checkbox.dataset.fileId);

        if (selectedFiles.length === 0) {
            alert('请先选择要删除的文件');
            return;
        }

        const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
        if (confirmDelete) {
            // 这里应该调用后端API删除文件
            // 暂时用alert提示
            alert(`已选择删除 ${selectedFiles.length} 个文件，实际删除功能需要后端支持`);
        }
    });

    // 删除项目按钮事件
    deleteProjectBtn.addEventListener('click', function() {
        const password = prompt('请输入密码以确认删除整个项目:');
        if (password !== null) {
            // 调用后端API验证密码并删除项目
            fetch(`/api/projects/${projectId}/delete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ password: password })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert(`项目 "${projectName}" 已成功删除！`);
                    // 刷新项目列表
                    loadProjects();
                    // 清空内容区域
                    document.getElementById('directory-container').innerHTML = '';
                    document.getElementById('file-container').innerHTML = '';
                } else {
                    alert(`删除失败: ${data.error}`);
                }
            })
            .catch(error => {
                console.error('Delete error:', error);
                alert('删除过程中发生错误');
            });
        }
    });
}

// 修改 handleCategoryClick 函数
function handleCategoryClick(event) {
    // 更新活动按钮
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    // 获取选中的分类
    const category = event.target.getAttribute('data-category');

    // 获取当前活动的项目信息
    const activeLink = document.querySelector('#project-list a.active');
    const projectId = activeLink?.dataset.projectId;
    const projectName = activeLink?.textContent.replace('📁 ', '');

    if (!projectId) {
        console.error('项目ID未找到');
        return;
    }

    // 重新加载项目数据以获取文件分类信息
    fetch(`/api/projects/${projectId}`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error('加载项目失败:', data.error);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            const allFiles = data.files || [];

            // 分类文件
            allFiles.forEach(file => {
                const fileCategory = file.type || '其他';
                if (!fileCategories[fileCategory]) {
                    fileCategories[fileCategory] = [];
                }
                fileCategories[fileCategory].push(file);
            });

            // 显示对应分类的文件
            displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles);
        })
        .catch(error => {
            console.error('加载项目数据时出错:', error);
        });
}


function loadProject(projectName, clickedElement) {
    // 如果提供了clickedElement，则更新活动项目状态
    if (clickedElement) {
        document.querySelectorAll('#project-list a').forEach(a => {
          a.classList.remove('active');
        });
        clickedElement.classList.add('active');
    }

  // 从活动元素获取项目ID
  const activeElement = clickedElement || document.querySelector('#project-list a.active');
  const projectId = activeElement?.dataset.projectId;

  if (!projectId) {
    console.error('项目ID未找到');
    return;
  }

  const directoryContainer = document.getElementById('directory-container');
  const fileContainer = document.getElementById('file-container');

  // 清空容器
  directoryContainer.innerHTML = '';
  fileContainer.innerHTML = '';

  // 显示加载状态
  const loading = showLoading();
  fileContainer.appendChild(loading);

  // 从后端获取项目详情
  fetch(`/api/projects/${projectId}`)
    .then(response => response.json())
    .then(data => {
      hideLoading(loading);

      if (data.error) {
        fileContainer.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
        return;
      }

      // 显示目录结构（包括文件夹）
      directoryContainer.innerHTML = ''; // 清空目录容器

      // 创建"创建文件夹"按钮并放置在目录结构标题旁边
      const directoryHeader = document.getElementById('directory-header');
      if (directoryHeader) {
           // 清除之前可能添加的按钮
           const existingBtn = directoryHeader.querySelector('.create-folder-btn');
           if (existingBtn) {
               existingBtn.remove();
           }

           // 创建新的创建文件夹按钮
           const createFolderBtn = document.createElement('button');
           createFolderBtn.className = 'create-folder-btn';
           createFolderBtn.textContent = '📁 创建文件夹';
           createFolderBtn.addEventListener('click', (e) => {
               e.stopPropagation();
               createFolder(projectId);
           });

           // 将按钮添加到标题中
           directoryHeader.appendChild(createFolderBtn);
       }

      // 加载并显示文件夹
      loadFoldersInDirectory(projectId, directoryContainer, data.folders || []);

      // 按类型组织文件
      const fileCategories = {};
      const allFiles = data.files || [];

      // 分类文件
      allFiles.forEach(file => {
        const category = file.type || '其他';
        if (!fileCategories[category]) {
          fileCategories[category] = [];
        }
        fileCategories[category].push(file);
      });

      // 显示文件分类统计
      const categoryStats = document.createElement('div');
      categoryStats.className = 'file-categories';

      // 计算各类别文件数量
      const totalFiles = allFiles.length;
      const categoryCounts = {};
      Object.keys(fileCategories).forEach(cat => {
        categoryCounts[cat] = fileCategories[cat].length;
      });

      let categoryButtonsHtml = `<div class="category-buttons">
        <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

      Object.keys(fileCategories).forEach(cat => {
        categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
      });

      categoryButtonsHtml += '</div>';
      categoryStats.innerHTML = categoryButtonsHtml;
      fileContainer.appendChild(categoryStats);

      // 移除之前的事件监听器，避免重复绑定
      const existingCategoryButtons = document.querySelectorAll('.category-btn');
       existingCategoryButtons.forEach(btn => {
           btn.removeEventListener('click', handleCategoryClick);
       });

       // 添加新的事件监听器
       document.querySelectorAll('.category-btn').forEach(btn => {
           btn.addEventListener('click', handleCategoryClick);
       });

      // 显示所有文件的函数
      function displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles) {
        const fileContainer = document.getElementById('file-container');
        // 缓存常用的查询结果
        const existingElements = {
            table: fileContainer.querySelector('table'),
            searchInput: fileContainer.querySelector('input[type="text"]'),
            buttonContainer: fileContainer.querySelector('.button-container'),
            pagination: fileContainer.querySelector('.pagination')
        };

        // 批量移除元素
        Object.values(existingElements).forEach(element => {
            if (element && element.parentNode) {
                element.parentNode.removeChild(element);
            }
        });
        // 移除之前的文件列表和相关元素
        const existingTable = fileContainer.querySelector('table');
        const existingSearchInput = fileContainer.querySelector('input[type="text"]');
        const existingButtonContainer = fileContainer.querySelector('.button-container');
        const existingPagination = fileContainer.querySelector('.pagination');

        if (existingTable) existingTable.remove();
        if (existingSearchInput) existingSearchInput.remove();
        if (existingButtonContainer) existingButtonContainer.remove();
        if (existingPagination) existingPagination.remove();

        let filesToShow = [];
        if (category === 'all') {
            filesToShow = allFiles;
        } else {
            filesToShow = fileCategories[category] || [];
        }

        if (filesToShow.length === 0) {
            fileContainer.innerHTML += '<p>暂无文件</p>';
            return;
        }

        // 分页参数
        const itemsPerPage = 10;
        let currentPage = 1;
        const totalPages = Math.ceil(filesToShow.length / itemsPerPage);

        // 创建搜索框
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = '🔍 搜索文件...';
        fileContainer.appendChild(searchInput);

        // 显示文件表格的函数
        function renderFileTable(page) {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filesToShow.length);
            const pageFiles = filesToShow.slice(startIndex, endIndex);

            // 如果已存在表格，先移除
            const existingTable = fileContainer.querySelector('table');
            if (existingTable) existingTable.remove();
             // 使用DocumentFragment减少重排次数
            const fragment = document.createDocumentFragment();
            const table = document.createElement('table');
            table.innerHTML = `
              <thead>
                <tr>
                  <th><input type="checkbox" id="select-all"></th>
                  <th>文件名</th>
                  <th>ID</th>
                  <th>上传时间</th>
                  <th>下载次数</th>
                  <th>大小</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${pageFiles.map((file, index) => `
                  <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                      <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                      <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            `;
            fileContainer.appendChild(table);

            // 添加全选功能
            const selectAllCheckbox = document.getElementById('select-all');
            const fileCheckboxes = document.querySelectorAll('.file-checkbox');

            if (selectAllCheckbox) {
                selectAllCheckbox.addEventListener('change', function() {
                    fileCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                });
            }

            // 文件复选框事件处理
            fileCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                    const batchDeleteBtn = document.getElementById('batch-delete-btn');
                    if (batchDeleteBtn) {
                        batchDeleteBtn.disabled = !anyChecked;
                    }

                    if (!this.checked) {
                        selectAllCheckbox.checked = false;
                    } else {
                        const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                        selectAllCheckbox.checked = allChecked;
                    }
                });
            });
        }

        // 创建分页控件的函数
        function renderPagination(currentPage, totalPages) {
            // 移除现有的分页控件
            const existingPagination = fileContainer.querySelector('.pagination');
            if (existingPagination) existingPagination.remove();

            if (totalPages <= 1) return;

            const paginationContainer = document.createElement('div');
            paginationContainer.className = 'pagination';

            // 上一页按钮
            if (currentPage > 1) {
                const prevButton = document.createElement('button');
                prevButton.textContent = '上一页';
                prevButton.addEventListener('click', () => {
                    renderFileTable(currentPage - 1);
                    renderPagination(currentPage - 1, totalPages);
                });
                paginationContainer.appendChild(prevButton);
            }

            // 页码按钮
            const startPage = Math.max(1, currentPage - 2);
            const endPage = Math.min(totalPages, currentPage + 2);

            for (let i = startPage; i <= endPage; i++) {
                const pageButton = document.createElement('button');
                pageButton.textContent = i;
                if (i === currentPage) {
                    pageButton.classList.add('active');
                }
                pageButton.addEventListener('click', () => {
                    renderFileTable(i);
                    renderPagination(i, totalPages);
                });
                paginationContainer.appendChild(pageButton);
            }

            // 下一页按钮
            if (currentPage < totalPages) {
                const nextButton = document.createElement('button');
                nextButton.textContent = '下一页';
                nextButton.addEventListener('click', () => {
                    renderFileTable(currentPage + 1);
                    renderPagination(currentPage + 1, totalPages);
                });
                paginationContainer.appendChild(nextButton);
            }

            fileContainer.appendChild(paginationContainer);
        }

        // 初始渲染
        renderFileTable(currentPage);
        renderPagination(currentPage, totalPages);

        // 添加搜索功能
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            // 重新筛选文件
            const filteredFiles = filesToShow.filter(file =>
                file.name.toLowerCase().includes(searchTerm)
            );

            // 重新计算分页
            const filteredTotalPages = Math.ceil(filteredFiles.length / itemsPerPage);
            currentPage = 1;

            // 重新渲染
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filteredFiles.length);
            const pageFiles = filteredFiles.slice(startIndex, endIndex);

            // 更新表格
            const tbody = fileContainer.querySelector('tbody');
            if (tbody) {
                tbody.innerHTML = pageFiles.map((file, index) => `
                  <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                      <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                      <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                    </td>
                  </tr>
                `).join('');
            }

            // 重新渲染分页
            renderPagination(currentPage, filteredTotalPages);

            // 重新绑定事件
            const selectAllCheckbox = document.getElementById('select-all');
            const fileCheckboxes = document.querySelectorAll('.file-checkbox');

            if (selectAllCheckbox) {
                selectAllCheckbox.addEventListener('change', function() {
                    fileCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                });
            }

            fileCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                    const batchDeleteBtn = document.getElementById('batch-delete-btn');
                    if (batchDeleteBtn) {
                        batchDeleteBtn.disabled = !anyChecked;
                    }

                    if (!this.checked) {
                        selectAllCheckbox.checked = false;
                    } else {
                        const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                        selectAllCheckbox.checked = allChecked;
                    }
                });
            });
        });

        // 创建按钮容器
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'button-container';

        // 分别创建按钮（避免使用innerHTML，直接创建元素）
        const batchDeleteBtn = document.createElement('button');
        batchDeleteBtn.id = 'batch-delete-btn';
        batchDeleteBtn.textContent = '🗑️ 批量删除';
        batchDeleteBtn.disabled = true;

        const deleteProjectBtn = document.createElement('button');
        deleteProjectBtn.className = 'delete-project-btn';
        deleteProjectBtn.textContent = '🗑️ 删除项目';

        // 添加到容器
        buttonContainer.appendChild(batchDeleteBtn);
        buttonContainer.appendChild(deleteProjectBtn);
        fileContainer.appendChild(buttonContainer);

        // 批量删除按钮事件
        batchDeleteBtn.addEventListener('click', function() {
            const selectedFiles = Array.from(document.querySelectorAll('.file-checkbox:checked'))
                .map(checkbox => checkbox.dataset.fileId);

            if (selectedFiles.length === 0) {
                alert('请先选择要删除的文件');
                return;
            }

            const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
            if (confirmDelete) {
                // 调用后端API删除文件
                fetch('/api/files/delete', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        fileIds: selectedFiles,
                        projectId: projectId
                    })
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert(`成功删除 ${selectedFiles.length} 个文件`);
                        // 重新加载项目内容
                        const activeLink = document.querySelector('#project-list a.active');
                        if (activeLink) {
                            loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                        }
                    } else {
                        alert(`删除失败: ${data.error}`);
                    }
                })
                .catch(error => {
                    console.error('Delete error:', error);
                    alert('删除过程中发生错误');
                });
            }
        });


        // 删除项目按钮事件
        deleteProjectBtn.addEventListener('click', function() {
            const password = prompt('请输入密码以确认删除整个项目:');
            if (password !== null) {
                // 调用后端API验证密码并删除项目
                fetch(`/api/projects/${projectId}/delete`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ password: password })
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert(`项目 "${projectName}" 已成功删除！`);
                        // 刷新项目列表
                        loadProjects();
                        // 清空内容区域
                        document.getElementById('directory-container').innerHTML = '';
                        document.getElementById('file-container').innerHTML = '';
                    } else {
                        alert(`删除失败: ${data.error}`);
                    }
                })
                .catch(error => {
                    console.error('Delete error:', error);
                    alert('删除过程中发生错误');
                });
            }
        });
      }

      // 确保初始显示所有文件
      displayFilesByCategory('all', fileCategories, projectId, projectName, allFiles);
    })
    .catch(error => {
      hideLoading(loading);
      console.error('Load project error:', error);
      fileContainer.innerHTML = '<p>❌ 加载项目时发生错误</p>';
    });
}



// 创建文件夹功能
function createFolder(projectId) {
    const folderName = prompt('请输入文件夹名称:');
    if (folderName) {
        fetch(`/api/projects/${projectId}/folders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: folderName })
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(`创建失败: ${data.error}`);
            } else {
                alert(`文件夹 "${folderName}" 创建成功！`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('创建文件夹时发生错误');
        });
    }
}

// 修改上传文件函数，支持上传到文件夹
function uploadFilesToFolder(files, projectId, folderId) {
    if (files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
    }

    const dropArea = document.getElementById('drop-area');
    dropArea.innerHTML = `<p>📤 正在上传 ${files.length} 个文件到文件夹...</p>`;

    fetch(`/api/projects/${projectId}/folders/${folderId}/upload`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            dropArea.innerHTML = `<p>❌ 上传失败: ${data.error}</p>`;
        } else {
            dropArea.innerHTML = `<p>✅ 成功上传 ${data.uploaded_count} 个文件到文件夹！</p>`;
            // 重新加载项目内容
            const activeLink = document.querySelector('#project-list a.active');
            if (activeLink) {
                loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
            }
        }
        setTimeout(() => {
            dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
        }, 3000);
    })
    .catch(error => {
        console.error('Upload error:', error);
        dropArea.innerHTML = '<p>❌ 上传过程中发生错误</p>';
        setTimeout(() => {
            dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
        }, 3000);
    });
}

// 预览文件函数 - 改进版
function previewFile(fileId, filename) {
  // 获取当前活动的项目ID
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  const projectId = activeProjectLink.dataset.projectId;
  if (!projectId) {
    alert('无法确定项目ID');
    return;
  }

  // 构建预览URL
  const previewUrl = `/api/projects/${projectId}/files/${fileId}/preview`;

  // 对于图片文件，可以直接在新窗口打开
  const extension = filename.split('.').pop().toLowerCase();
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp'];

  if (imageExtensions.includes(extension)) {
    window.open(previewUrl, '_blank');
  } else {
    // 对于其他文件类型，显示信息提示
    alert(`文件 "${filename}" 可以预览，将打开新窗口。\n注意：某些文件类型可能需要特定软件才能查看。`);
    window.open(previewUrl, '_blank');
  }
}

// 添加单个文件删除函数
function deleteFile(fileId, filename) {
    const confirmDelete = confirm(`确定要删除文件 "${filename}" 吗？`);
    if (confirmDelete) {
        // 获取当前活动的项目ID
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (!activeProjectLink) {
            alert('请先选择一个项目');
            return;
        }

        const projectId = activeProjectLink.dataset.projectId;
        if (!projectId) {
            alert('无法确定项目ID');
            return;
        }

        // 调用后端API删除文件
        fetch('/api/files/delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fileIds: [fileId],
                projectId: projectId
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert(`文件 "${filename}" 删除成功`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            } else {
                alert(`删除失败: ${data.error}`);
            }
        })
        .catch(error => {
            console.error('Delete error:', error);
            alert('删除过程中发生错误');
        });
    }
}

// 下载文件函数 - 改进版
function downloadFile(fileId, filename) {
  // 获取当前活动的项目ID
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  const projectId = activeProjectLink.dataset.projectId;
  if (!projectId) {
    alert('无法确定项目ID');
    return;
  }

  // 构建下载URL
  const downloadUrl = `/api/projects/${projectId}/files/${fileId}/download`;

  // 创建隐藏的下载链接并触发点击
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 上传文件函数
function uploadFiles(files) {
  if (files.length === 0) return;

  // 获取当前活动的项目ID（需要从页面状态中获取）
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  // 从链接文本中提取项目ID（假设存储在data属性中）
  const projectId = activeProjectLink.dataset.projectId;
  console.log("Uploading to project ID:", projectId); // 调试信息
  if (!projectId) {
    alert('无法确定项目ID，请重新选择项目');
    return;
  }

  // 创建FormData对象
  const formData = new FormData();
  formData.append('project_id', projectId);

  // 添加所有文件到FormData
  for (let i = 0; i < files.length; i++) {
    formData.append('files', files[i]);
  }

  // 显示上传进度
  const dropArea = document.getElementById('drop-area');
  dropArea.innerHTML = `<p>📤 正在上传 ${files.length} 个文件...</p>`;

  // 发送到后端
  fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    .then(response => {
      console.log("Response status:", response.status); // 调试信息
      // 处理206状态码 (Partial Content)
      if (response.status === 206) {
        return response.json().then(data => {
          return { ...data, partial: true };
        });
      }
      return response.json();
    })
    .then(data => {
      if (data.error) {
        dropArea.innerHTML = `<p>❌ 上传失败: ${data.error}</p>`;
      } else if (data.partial) {
        // 部分成功的情况
        let errorMsg = '';
        if (data.failed_files && data.failed_files.length > 0) {
          errorMsg = '\n失败文件:\n' + data.failed_files.map(f => `${f.filename}: ${f.error}`).join('\n');
        }
        dropArea.innerHTML = `<p>⚠️ 部分上传成功: 成功${data.uploaded_count}个，${data.failed_files ? data.failed_files.length : 0}个失败 ${errorMsg}</p>`;
        // 仍然重新加载项目内容
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (activeProjectLink) {
          loadProject(activeProjectLink.textContent.trim());
        }
      } else {
        dropArea.innerHTML = `<p>✅ 成功上传 ${data.uploaded_count} 个文件！</p>`;
        // 重新加载当前项目内容以显示新文件
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (activeProjectLink) {
          loadProject(activeProjectLink.textContent.trim());
        }
      }
      // 重置显示
      setTimeout(() => {
        dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
      }, 5000);
    })
    .catch(error => {
      console.error('Upload error:', error);
      dropArea.innerHTML = '<p>❌ 上传过程中发生错误</p>';
      setTimeout(() => {
        dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
      }, 3000);
    });
}

// 添加删除文件夹函数
function deleteFolder(projectId, folderId, folderName) {
    const confirmDelete = confirm(`确定要删除文件夹 "${folderName}" 吗？这将删除文件夹内的所有文件。`);
    if (confirmDelete) {
        fetch(`/api/projects/${projectId}/folders/${folderId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(`删除失败: ${data.error}`);
            } else {
                alert(`文件夹 "${folderName}" 删除成功！`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('删除文件夹时发生错误');
        });
    }
}


// 修改 loadFoldersInDirectory 函数中的文件夹HTML结构
function loadFoldersInDirectory(projectId, directoryContainer, foldersData) {
    // 清空目录容器
    directoryContainer.innerHTML = '';

    // 如果没有文件夹数据，直接返回
    if (!foldersData || foldersData.length === 0) {
        directoryContainer.innerHTML = '<p>暂无文件夹</p>';
        return;
    }

    // 为每个文件夹创建目录项
    foldersData.forEach(folder => {
        const folderElement = document.createElement('div');
        folderElement.className = 'directory-item';
        folderElement.innerHTML = `
            <div class="folder-header">
                <span class="folder-name">📁 ${folder.name}</span>
                <div class="folder-actions">
                    <button class="download-folder-btn" data-folder-id="${folder.id}" title="下载文件夹">📦</button>
                    <button class="delete-folder-btn" data-folder-id="${folder.id}">🗑️</button>
                </div>
            </div>
            <div class="folder-content" style="display: none;">
                <div class="folder-drop-area" data-folder-id="${folder.id}">
                    <p>拖拽文件到此处上传到文件夹</p>
                </div>
                <div class="folder-files-container" id="folder-files-${folder.id}">
                    <!-- 文件列表将动态加载 -->
                </div>
            </div>
        `;
        directoryContainer.appendChild(folderElement);

        // 添加文件夹点击事件
        const folderHeader = folderElement.querySelector('.folder-header');
        const folderContent = folderElement.querySelector('.folder-content');
        const folderNameSpan = folderElement.querySelector('.folder-name');

        // 使用一个唯一的事件处理函数，避免重复绑定
        const folderHeaderClickHandler = (e) => {
            e.stopPropagation();
            if (e.target.classList.contains('download-folder-btn') ||
                e.target.classList.contains('delete-folder-btn')) {
                return;
            }

            if (folderContent.style.display === 'none') {
                folderContent.style.display = 'block';
                folderNameSpan.innerHTML = `📂 ${folder.name}`;
                const folderFilesContainer = folderElement.querySelector(`#folder-files-${folder.id}`);
                if (folderFilesContainer) {
                    loadFolderFiles(projectId, folder.id, folderFilesContainer);
                }
            } else {
                folderContent.style.display = 'none';
                folderNameSpan.innerHTML = `📁 ${folder.name}`;
            }
        };

        // 先移除可能存在的旧事件监听器，再添加新的
        folderHeader.removeEventListener('click', folderHeaderClickHandler);
        folderHeader.addEventListener('click', folderHeaderClickHandler);

        // 添加拖拽事件
        const folderDropArea = folderElement.querySelector('.folder-drop-area');

        // 文件夹拖拽区域点击事件处理函数
        const folderDropAreaClickHandler = () => {
            const fileInput = ensureFileInputExists();
            fileInput.dataset.folderId = folder.id;
            fileInput.click();
        };

        // 先移除可能存在的旧事件监听器，再添加新的
        folderDropArea.removeEventListener('click', folderDropAreaClickHandler);
        folderDropArea.addEventListener('click', folderDropAreaClickHandler);

        folderDropArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            folderDropArea.classList.add('dragover');
        });

        folderDropArea.addEventListener('dragleave', () => {
            folderDropArea.classList.remove('dragover');
        });

        folderDropArea.addEventListener('drop', (e) => {
            e.preventDefault();
            folderDropArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            uploadFilesToFolder(files, projectId, folder.id);
        });

        // 添加下载和删除按钮事件
        const downloadBtn = folderElement.querySelector('.download-folder-btn');
        downloadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadFolder(projectId, folder.id, folder.name);
        });

        const deleteBtn = folderElement.querySelector('.delete-folder-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteFolder(projectId, folder.id, folder.name);
        });
    });
}



// 添加加载文件夹内容的函数
function loadFolderContents(projectId, folderId, folderName) {
    const fileContainer = document.getElementById('file-container');
    fileContainer.innerHTML = '';

    // 显示加载状态
    const loading = showLoading();
    fileContainer.appendChild(loading);

    // 从后端获取文件夹中的文件
    fetch(`/api/projects/${projectId}?folder_id=${folderId}`)
        .then(response => response.json())
        .then(data => {
            hideLoading(loading);

            if (data.error) {
                fileContainer.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
                return;
            }

            // 显示文件夹标题
            const folderTitle = document.createElement('h2');
            folderTitle.textContent = `📁 ${folderName}`;
            fileContainer.appendChild(folderTitle);

            // 显示返回上级目录按钮
            const backButton = document.createElement('button');
            backButton.textContent = '🔙 返回项目根目录';
            backButton.style.marginBottom = '1rem';
            backButton.addEventListener('click', () => {
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            });
            fileContainer.appendChild(backButton);

            // 显示文件列表
            displayFolderFiles(data.files, projectId, folderId);
        })
        .catch(error => {
            hideLoading(loading);
            console.error('Load folder contents error:', error);
            fileContainer.innerHTML = '<p>❌ 加载文件夹内容时发生错误</p>';
        });
}

// 添加显示文件夹文件的函数（修改版）
function displayFolderFiles(files, projectId, folderId) {
    const fileContainer = document.getElementById('file-container');

    if (files.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 按类型组织文件
    const fileCategories = {};
    files.forEach(file => {
        const category = file.type || '其他';
        if (!fileCategories[category]) {
            fileCategories[category] = [];
        }
        fileCategories[category].push(file);
    });

    // 显示文件分类统计
    const categoryStats = document.createElement('div');
    categoryStats.className = 'file-categories';

    // 计算各类别文件数量
    const totalFiles = files.length;
    const categoryCounts = {};
    Object.keys(fileCategories).forEach(cat => {
        categoryCounts[cat] = fileCategories[cat].length;
    });

    let categoryButtonsHtml = `<div class="category-buttons">
        <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

    Object.keys(fileCategories).forEach(cat => {
        categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
    });

    categoryButtonsHtml += '</div>';
    categoryStats.innerHTML = categoryButtonsHtml;
    fileContainer.appendChild(categoryStats);

    // 添加分类按钮事件监听
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // 更新活动按钮
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            // 获取选中的分类
            const category = this.getAttribute('data-category');

            // 显示对应分类的文件
            displayFilesByCategoryInFolder(category, fileCategories, projectId, folderId, files);
        });
    });

    // 显示所有文件
    displayFilesByCategoryInFolder('all', fileCategories, projectId, folderId, files);
}

// 修改 displayFilesByCategoryInFolder 函数，添加分页功能
function displayFilesByCategoryInFolder(category, fileCategories, projectId, folderId, files) {
    const fileContainer = document.getElementById('file-container');

    // 移除所有已存在的文件列表相关元素
    const elementsToRemove = [
        'table',
        'input[type="text"]',
        '.pagination',
        '.button-container'
    ];

    elementsToRemove.forEach(selector => {
        const elements = fileContainer.querySelectorAll(selector);
        elements.forEach(el => el.remove());
    });

    let filesToShow = [];
    if (category === 'all') {
        filesToShow = files;
    } else {
        filesToShow = fileCategories[category] || [];
    }

    if (filesToShow.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 创建搜索框
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = '🔍 搜索文件...';
    fileContainer.appendChild(searchInput);

    // 添加搜索事件监听
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        const filteredFiles = filesToShow.filter(file =>
            file.name.toLowerCase().includes(searchTerm)
        );

        // 渲染过滤后的文件
        renderFileTable(filteredFiles);
    });

    // 初始渲染所有文件
    renderFileTable(filesToShow);
}

// 添加单独的文件表格渲染函数
function renderFileTable(files) {
    const fileContainer = document.getElementById('file-container');

    // 移除现有的表格
    const existingTable = fileContainer.querySelector('table');
    if (existingTable) existingTable.remove();

    // 创建新的表格
    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th><input type="checkbox" id="select-all"></th>
                <th>文件名</th>
                <th>ID</th>
                <th>上传时间</th>
                <th>下载次数</th>
                <th>大小</th>
                <th>操作</th>
            </tr>
        </thead>
        <tbody>
            ${files.map((file, index) => `
                <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                        <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                        <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                        <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;

    fileContainer.appendChild(table);

    // 添加全选功能
    const selectAllCheckbox = document.getElementById('select-all');
    const fileCheckboxes = document.querySelectorAll('.file-checkbox');

    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function() {
            fileCheckboxes.forEach(checkbox => {
                checkbox.checked = this.checked;
            });
        });
    }

    // 文件复选框事件处理
    fileCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
            const batchDeleteBtn = document.getElementById('batch-delete-btn');
            if (batchDeleteBtn) {
                batchDeleteBtn.disabled = !anyChecked;
            }

            if (!this.checked) {
                selectAllCheckbox.checked = false;
            } else {
                const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                selectAllCheckbox.checked = allChecked;
            }
        });
    });
}


// 修改 loadFolderFiles 函数中的 displayFiles 方法
function loadFolderFiles(projectId, folderId, container) {
    // 清除容器中的现有内容
    container.innerHTML = '<p>🌀 加载中...</p>';

    fetch(`/api/projects/${projectId}/folders/${folderId}/files`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
                return;
            }// 在 index.js 开头添加一个工具函数
function ensureFileInputExists() {
    let fileInput = document.getElementById('file-input');

    if (!fileInput) {
        // 查找原始的文件输入框位置
        const originalDropArea = document.getElementById('drop-area');
        if (originalDropArea) {
            fileInput = originalDropArea.querySelector('#file-input');
        }

        // 如果还是找不到，创建一个新的
        if (!fileInput) {
            fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.id = 'file-input';
            fileInput.multiple = true;
            fileInput.style.display = 'none';

            // 添加到页面主体中
            document.body.appendChild(fileInput);

            // 重新绑定事件处理器
            fileInput.addEventListener('change', handleFileInputChange);
        }
    }

    return fileInput;
}

// 提取文件输入变化处理逻辑为独立函数
function handleFileInputChange(e) {
    const files = e.target.files;
    const folderId = e.target.dataset.folderId;
    const activeProjectLink = document.querySelector('#project-list a.active');
    const projectId = activeProjectLink?.dataset.projectId;

    if (folderId && projectId) {
        uploadFilesToFolder(files, projectId, folderId);
        delete e.target.dataset.folderId;
    } else {
        uploadFiles(files);
    }
}

// 确保原始文件输入框有正确的事件监听器
document.addEventListener('DOMContentLoaded', function() {
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
        // 移除所有已有的事件监听器
        const newFileInput = fileInput.cloneNode(true);
        fileInput.parentNode.replaceChild(newFileInput, fileInput);
        // 重新绑定事件
        newFileInput.addEventListener('change', handleFileInputChange);
    }
});

// 处理拖拽上传
const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('file-input');

dropArea.addEventListener('click', () => {
  fileInput.click();
});

dropArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropArea.classList.add('dragover');
});

dropArea.addEventListener('dragleave', () => {
  dropArea.classList.remove('dragover');
});

dropArea.addEventListener('drop', (e) => {
  e.preventDefault();
  dropArea.classList.remove('dragover');

  const files = e.dataTransfer.files;
  uploadFiles(files);
});

// 修改文件输入框的 change 事件监听器
fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    // 检查是否有目标文件夹
    const folderId = e.target.dataset.folderId;
    const activeProjectLink = document.querySelector('#project-list a.active');
    const projectId = activeProjectLink?.dataset.projectId;

    if (folderId && projectId) {
        // 上传到指定文件夹
        uploadFilesToFolder(files, projectId, folderId);
        // 清除文件夹ID数据
        delete e.target.dataset.folderId;
    } else {
        // 上传到项目根目录
        uploadFiles(files);
    }
});

// 创建项目函数
function createProject() {
  // 创建悬浮窗容器
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'create-project-modal';

  // 生成随机密码的函数
  function generatePassword(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  modal.innerHTML = `
    <div class="modal-content">
      <span class="close">&times;</span>
      <h2>创建新项目</h2>
      <form id="create-project-form">
        <div class="form-group">
          <label for="project-name">项目名称:</label>
          <input type="text" id="project-name" required placeholder="请输入项目名称">
        </div>
        <div class="form-group">
          <label for="project-password">项目密码:</label>
          <div class="password-input-container">
            <input type="text" id="project-password" required placeholder="请输入8位字母数字组合密码" minlength="8">
            <button type="button" id="generate-password" title="生成随机密码">🎲</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" id="cancel-create">取消</button>
          <button type="submit">创建项目</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  // 获取元素引用
  const closeModal = modal.querySelector('.close');
  const cancelBtn = modal.querySelector('#cancel-create');
  const form = modal.querySelector('#create-project-form');
  const passwordInput = modal.querySelector('#project-password');
  const generateBtn = modal.querySelector('#generate-password');

  // 关闭模态框函数
  function closeCreateProjectModal() {
    document.body.removeChild(modal);
  }

  // 事件监听器
  closeModal.addEventListener('click', closeCreateProjectModal);
  cancelBtn.addEventListener('click', closeCreateProjectModal);

  // 点击模态框外部关闭
  window.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeCreateProjectModal();
    }
  });

  // 生成随机密码
  generateBtn.addEventListener('click', () => {
    const randomPassword = generatePassword();
    passwordInput.value = randomPassword;
  });

  // 表单提交处理
  form.addEventListener('submit', function(e) {
    e.preventDefault();

    const projectName = document.getElementById('project-name').value.trim();
    const projectPassword = document.getElementById('project-password').value;

    // 验证输入
    if (!projectName) {
      alert('项目名称不能为空！');
      return;
    }

    if (!projectPassword) {
      alert('项目密码不能为空！');
      return;
    }

    // 发送创建项目请求到后端
    const formData = new FormData();
    formData.append('name', projectName);
    formData.append('password', projectPassword);

    fetch('/projects/create', {
      method: 'POST',
      body: formData
    })
    .then(response => response.json())
    .then(data => {
      if (data.error) {
        alert(`创建失败: ${data.error}`);
      } else {
        alert(`项目 "${projectName}" 创建成功！`);
        closeCreateProjectModal();
        // 重新加载项目列表
        loadProjects();
      }
    })
    .catch(error => {
      console.error('Error:', error);
      alert('创建项目时发生错误');
    });
  });
}

// 添加加载状态提示
function showLoading() {
  const loading = document.createElement('div');
  loading.innerHTML = '<p>🌀 加载中...</p>';
  loading.style.textAlign = 'center';
  loading.style.padding = '1rem';
  return loading;
}

function hideLoading(element) {
  if (element && element.parentNode) {
    element.parentNode.removeChild(element);
  }
}

// 加载项目列表
function loadProjects() {
  const projectList = document.getElementById('project-list');
  projectList.innerHTML = '';

  // 显示加载状态
  const loading = showLoading();
  projectList.appendChild(loading);

  // 从后端获取真实项目数据
  fetch('/api/projects')
    .then(response => response.json())
    .then(projects => {
      hideLoading(loading);

      if (projects.error) {
        projectList.innerHTML = `<p>❌ 加载失败: ${projects.error}</p>`;
        return;
      }

      projects.forEach(project => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#';
        link.setAttribute('data-project-id', project.id);
        link.textContent = `📁 ${project.name}`;

        // 绑定点击事件，传递项目名称和点击的元素
        link.addEventListener('click', function(e) {
          e.preventDefault();
          loadProject(project.name, this);
        });

        li.appendChild(link);
        projectList.appendChild(li);
      });

      // 设置第一个项目为活动状态并自动加载
      if (projectList.firstChild) {
        const firstLink = projectList.firstChild.querySelector('a');
        firstLink.classList.add('active');
        // 自动加载第一个项目
        loadProject(firstLink.textContent.replace('📁 ', ''), firstLink);
      }
    })
    .catch(error => {
      hideLoading(loading);
      console.error('Load projects error:', error);
      projectList.innerHTML = '<p>❌ 加载项目列表时发生错误</p>';
    });
}

// 定义事件处理函数，避免重复定义
function handleCategoryClick(event) {
    // 更新活动按钮
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    // 获取选中的分类
    const category = event.target.getAttribute('data-category');

    // 获取当前活动的项目信息
    const activeLink = document.querySelector('#project-list a.active');
    const projectId = activeLink?.dataset.projectId;
    const projectName = activeLink?.textContent.replace('📁 ', '');

    if (!projectId) {
        console.error('项目ID未找到');
        return;
    }

    // 从已有的数据中获取文件分类信息，而不是重新获取
    const fileContainer = document.getElementById('file-container');
    const categoryStats = fileContainer.querySelector('.file-categories');

    // 重新构建fileCategories对象
    const fileCategories = {};
    const allFiles = []; // 这里需要从现有DOM中提取文件数据

    // 由于我们无法直接从DOM中提取原始数据，我们重新获取项目数据
    fetch(`/api/projects/${projectId}`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error('加载项目失败:', data.error);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            const allFiles = data.files || [];

            // 分类文件
            allFiles.forEach(file => {
                const fileCategory = file.type || '其他';
                if (!fileCategories[fileCategory]) {
                    fileCategories[fileCategory] = [];
                }
                fileCategories[fileCategory].push(file);
            });

            // 显示对应分类的文件
            // 找到displayFilesByCategory函数并调用它
            const displayFunction = fileContainer.querySelector('.button-container') ?
                () => {} : // 如果已经存在按钮容器，则不需要重新创建
                displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles);

            // 为了确保能调用到displayFilesByCategory，我们需要重新组织代码结构
        })
        .catch(error => {
            console.error('加载项目数据时出错:', error);
        });
}

// 将 displayFilesByCategory 函数移到 loadProject 函数外部
function displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles) {
    const fileContainer = document.getElementById('file-container');
    // 缓存常用的查询结果
    const existingElements = {
        table: fileContainer.querySelector('table'),
        searchInput: fileContainer.querySelector('input[type="text"]'),
        buttonContainer: fileContainer.querySelector('.button-container'),
        pagination: fileContainer.querySelector('.pagination')
    };

    // 批量移除元素
    Object.values(existingElements).forEach(element => {
        if (element && element.parentNode) {
            element.parentNode.removeChild(element);
        }
    });

    // 移除之前的文件列表和相关元素
    const existingTable = fileContainer.querySelector('table');
    const existingSearchInput = fileContainer.querySelector('input[type="text"]');
    const existingButtonContainer = fileContainer.querySelector('.button-container');
    const existingPagination = fileContainer.querySelector('.pagination');

    if (existingTable) existingTable.remove();
    if (existingSearchInput) existingSearchInput.remove();
    if (existingButtonContainer) existingButtonContainer.remove();
    if (existingPagination) existingPagination.remove();

    let filesToShow = [];
    if (category === 'all') {
        filesToShow = allFiles;
    } else {
        filesToShow = fileCategories[category] || [];
    }

    if (filesToShow.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 分页参数
    const itemsPerPage = 10;
    let currentPage = 1;
    const totalPages = Math.ceil(filesToShow.length / itemsPerPage);

    // 创建搜索框
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = '🔍 搜索文件...';
    fileContainer.appendChild(searchInput);

    // 显示文件表格的函数
    function renderFileTable(page) {
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, filesToShow.length);
        const pageFiles = filesToShow.slice(startIndex, endIndex);

        // 如果已存在表格，先移除
        const existingTable = fileContainer.querySelector('table');
        if (existingTable) existingTable.remove();

        const table = document.createElement('table');
        table.innerHTML = `  <thead>
            <tr>
              <th><input type="checkbox" id="select-all"></th>
              <th>文件名</th>
              <th>ID</th>
              <th>上传时间</th>
              <th>下载次数</th>
              <th>大小</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${pageFiles.map((file, index) => `      <tr>
                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                <td>📄 ${file.name}</td>
                <td>${file.id}</td>
                <td>${file.upload_time}</td>
                <td>${file.download_count}</td>
                <td>${file.size}</td>
                <td>
                  <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                  <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                  <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                </td>
              </tr>
            `).join('')}  </tbody>`;
        fileContainer.appendChild(table);

        // 添加全选功能
        const selectAllCheckbox = document.getElementById('select-all');
        const fileCheckboxes = document.querySelectorAll('.file-checkbox');

        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                fileCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
            });
        }

        // 文件复选框事件处理
        fileCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                const batchDeleteBtn = document.getElementById('batch-delete-btn');
                if (batchDeleteBtn) {
                    batchDeleteBtn.disabled = !anyChecked;
                }

                if (!this.checked) {
                    selectAllCheckbox.checked = false;
                } else {
                    const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                    selectAllCheckbox.checked = allChecked;
                }
            });
        });
    }

    // 创建分页控件的函数
    function renderPagination(currentPage, totalPages) {
        // 移除现有的分页控件
        const existingPagination = fileContainer.querySelector('.pagination');
        if (existingPagination) existingPagination.remove();

        if (totalPages <= 1) return;

        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'pagination';

        // 上一页按钮
        if (currentPage > 1) {
            const prevButton = document.createElement('button');
            prevButton.textContent = '上一页';
            prevButton.addEventListener('click', () => {
                renderFileTable(currentPage - 1);
                renderPagination(currentPage - 1, totalPages);
            });
            paginationContainer.appendChild(prevButton);
        }

        // 页码按钮
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.textContent = i;
            if (i === currentPage) {
                pageButton.classList.add('active');
            }
            pageButton.addEventListener('click', () => {
                renderFileTable(i);
                renderPagination(i, totalPages);
            });
            paginationContainer.appendChild(pageButton);
        }

        // 下一页按钮
        if (currentPage < totalPages) {
            const nextButton = document.createElement('button');
            nextButton.textContent = '下一页';
            nextButton.addEventListener('click', () => {
                renderFileTable(currentPage + 1);
                renderPagination(currentPage + 1, totalPages);
            });
            paginationContainer.appendChild(nextButton);
        }

        fileContainer.appendChild(paginationContainer);
    }

    // 初始渲染
    renderFileTable(currentPage);
    renderPagination(currentPage, totalPages);

    // 添加搜索功能
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        // 重新筛选文件
        const filteredFiles = filesToShow.filter(file =>
            file.name.toLowerCase().includes(searchTerm)
        );

        // 重新计算分页
        const filteredTotalPages = Math.ceil(filteredFiles.length / itemsPerPage);
        currentPage = 1;

        // 重新渲染
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, filteredFiles.length);
        const pageFiles = filteredFiles.slice(startIndex, endIndex);

        // 更新表格
        const tbody = fileContainer.querySelector('tbody');
        if (tbody) {
            tbody.innerHTML = pageFiles.map((file, index) => `
              <tr>
                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                <td>📄 ${file.name}</td>
                <td>${file.id}</td>
                <td>${file.upload_time}</td>
                <td>${file.download_count}</td>
                <td>${file.size}</td>
                <td>
                  <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                  <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                </td>
              </tr>
            `).join('');
        }

        // 重新渲染分页
        renderPagination(currentPage, filteredTotalPages);

        // 重新绑定事件
        const selectAllCheckbox = document.getElementById('select-all');
        const fileCheckboxes = document.querySelectorAll('.file-checkbox');

        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', function() {
                fileCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                });
            });
        }

        fileCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                const batchDeleteBtn = document.getElementById('batch-delete-btn');
                if (batchDeleteBtn) {
                    batchDeleteBtn.disabled = !anyChecked;
                }

                if (!this.checked) {
                    selectAllCheckbox.checked = false;
                } else {
                    const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                    selectAllCheckbox.checked = allChecked;
                }
            });
        });
    });

    // 创建按钮容器
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'button-container';

    // 分别创建按钮（避免使用innerHTML，直接创建元素）
    const batchDeleteBtn = document.createElement('button');
    batchDeleteBtn.id = 'batch-delete-btn';
    batchDeleteBtn.textContent = '🗑️ 批量删除';
    batchDeleteBtn.disabled = true;

    const deleteProjectBtn = document.createElement('button');
    deleteProjectBtn.className = 'delete-project-btn';
    deleteProjectBtn.textContent = '🗑️ 删除项目';

    // 添加到容器
    buttonContainer.appendChild(batchDeleteBtn);
    buttonContainer.appendChild(deleteProjectBtn);
    fileContainer.appendChild(buttonContainer);

    // 批量删除按钮事件
    batchDeleteBtn.addEventListener('click', function() {
        const selectedFiles = Array.from(document.querySelectorAll('.file-checkbox:checked'))
            .map(checkbox => checkbox.dataset.fileId);

        if (selectedFiles.length === 0) {
            alert('请先选择要删除的文件');
            return;
        }

        const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
        if (confirmDelete) {
            // 这里应该调用后端API删除文件
            // 暂时用alert提示
            alert(`已选择删除 ${selectedFiles.length} 个文件，实际删除功能需要后端支持`);
        }
    });

    // 删除项目按钮事件
    deleteProjectBtn.addEventListener('click', function() {
        const password = prompt('请输入密码以确认删除整个项目:');
        if (password !== null) {
            // 调用后端API验证密码并删除项目
            fetch(`/api/projects/${projectId}/delete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ password: password })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert(`项目 "${projectName}" 已成功删除！`);
                    // 刷新项目列表
                    loadProjects();
                    // 清空内容区域
                    document.getElementById('directory-container').innerHTML = '';
                    document.getElementById('file-container').innerHTML = '';
                } else {
                    alert(`删除失败: ${data.error}`);
                }
            })
            .catch(error => {
                console.error('Delete error:', error);
                alert('删除过程中发生错误');
            });
        }
    });
}

// 修改 handleCategoryClick 函数
function handleCategoryClick(event) {
    // 更新活动按钮
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    // 获取选中的分类
    const category = event.target.getAttribute('data-category');

    // 获取当前活动的项目信息
    const activeLink = document.querySelector('#project-list a.active');
    const projectId = activeLink?.dataset.projectId;
    const projectName = activeLink?.textContent.replace('📁 ', '');

    if (!projectId) {
        console.error('项目ID未找到');
        return;
    }

    // 重新加载项目数据以获取文件分类信息
    fetch(`/api/projects/${projectId}`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error('加载项目失败:', data.error);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            const allFiles = data.files || [];

            // 分类文件
            allFiles.forEach(file => {
                const fileCategory = file.type || '其他';
                if (!fileCategories[fileCategory]) {
                    fileCategories[fileCategory] = [];
                }
                fileCategories[fileCategory].push(file);
            });

            // 显示对应分类的文件
            displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles);
        })
        .catch(error => {
            console.error('加载项目数据时出错:', error);
        });
}


function loadProject(projectName, clickedElement) {
    // 如果提供了clickedElement，则更新活动项目状态
    if (clickedElement) {
        document.querySelectorAll('#project-list a').forEach(a => {
          a.classList.remove('active');
        });
        clickedElement.classList.add('active');
    }

  // 从活动元素获取项目ID
  const activeElement = clickedElement || document.querySelector('#project-list a.active');
  const projectId = activeElement?.dataset.projectId;

  if (!projectId) {
    console.error('项目ID未找到');
    return;
  }

  const directoryContainer = document.getElementById('directory-container');
  const fileContainer = document.getElementById('file-container');

  // 清空容器
  directoryContainer.innerHTML = '';
  fileContainer.innerHTML = '';

  // 显示加载状态
  const loading = showLoading();
  fileContainer.appendChild(loading);

  // 从后端获取项目详情
  fetch(`/api/projects/${projectId}`)
    .then(response => response.json())
    .then(data => {
      hideLoading(loading);

      if (data.error) {
        fileContainer.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
        return;
      }

      // 显示目录结构（包括文件夹）
      directoryContainer.innerHTML = ''; // 清空目录容器

      // 创建"创建文件夹"按钮并放置在目录结构标题旁边
      const directoryHeader = document.getElementById('directory-header');
      if (directoryHeader) {
           // 清除之前可能添加的按钮
           const existingBtn = directoryHeader.querySelector('.create-folder-btn');
           if (existingBtn) {
               existingBtn.remove();
           }

           // 创建新的创建文件夹按钮
           const createFolderBtn = document.createElement('button');
           createFolderBtn.className = 'create-folder-btn';
           createFolderBtn.textContent = '📁 创建文件夹';
           createFolderBtn.addEventListener('click', (e) => {
               e.stopPropagation();
               createFolder(projectId);
           });

           // 将按钮添加到标题中
           directoryHeader.appendChild(createFolderBtn);
       }

      // 加载并显示文件夹
      loadFoldersInDirectory(projectId, directoryContainer, data.folders || []);

      // 按类型组织文件
      const fileCategories = {};
      const allFiles = data.files || [];

      // 分类文件
      allFiles.forEach(file => {
        const category = file.type || '其他';
        if (!fileCategories[category]) {
          fileCategories[category] = [];
        }
        fileCategories[category].push(file);
      });

      // 显示文件分类统计
      const categoryStats = document.createElement('div');
      categoryStats.className = 'file-categories';

      // 计算各类别文件数量
      const totalFiles = allFiles.length;
      const categoryCounts = {};
      Object.keys(fileCategories).forEach(cat => {
        categoryCounts[cat] = fileCategories[cat].length;
      });

      let categoryButtonsHtml = `<div class="category-buttons">
        <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

      Object.keys(fileCategories).forEach(cat => {
        categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
      });

      categoryButtonsHtml += '</div>';
      categoryStats.innerHTML = categoryButtonsHtml;
      fileContainer.appendChild(categoryStats);

      // 移除之前的事件监听器，避免重复绑定
      const existingCategoryButtons = document.querySelectorAll('.category-btn');
       existingCategoryButtons.forEach(btn => {
           btn.removeEventListener('click', handleCategoryClick);
       });

       // 添加新的事件监听器
       document.querySelectorAll('.category-btn').forEach(btn => {
           btn.addEventListener('click', handleCategoryClick);
       });

      // 显示所有文件的函数
      function displayFilesByCategory(category, fileCategories, projectId, projectName, allFiles) {
        const fileContainer = document.getElementById('file-container');
        // 缓存常用的查询结果
        const existingElements = {
            table: fileContainer.querySelector('table'),
            searchInput: fileContainer.querySelector('input[type="text"]'),
            buttonContainer: fileContainer.querySelector('.button-container'),
            pagination: fileContainer.querySelector('.pagination')
        };

        // 批量移除元素
        Object.values(existingElements).forEach(element => {
            if (element && element.parentNode) {
                element.parentNode.removeChild(element);
            }
        });
        // 移除之前的文件列表和相关元素
        const existingTable = fileContainer.querySelector('table');
        const existingSearchInput = fileContainer.querySelector('input[type="text"]');
        const existingButtonContainer = fileContainer.querySelector('.button-container');
        const existingPagination = fileContainer.querySelector('.pagination');

        if (existingTable) existingTable.remove();
        if (existingSearchInput) existingSearchInput.remove();
        if (existingButtonContainer) existingButtonContainer.remove();
        if (existingPagination) existingPagination.remove();

        let filesToShow = [];
        if (category === 'all') {
            filesToShow = allFiles;
        } else {
            filesToShow = fileCategories[category] || [];
        }

        if (filesToShow.length === 0) {
            fileContainer.innerHTML += '<p>暂无文件</p>';
            return;
        }

        // 分页参数
        const itemsPerPage = 10;
        let currentPage = 1;
        const totalPages = Math.ceil(filesToShow.length / itemsPerPage);

        // 创建搜索框
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = '🔍 搜索文件...';
        fileContainer.appendChild(searchInput);

        // 显示文件表格的函数
        function renderFileTable(page) {
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filesToShow.length);
            const pageFiles = filesToShow.slice(startIndex, endIndex);

            // 如果已存在表格，先移除
            const existingTable = fileContainer.querySelector('table');
            if (existingTable) existingTable.remove();
             // 使用DocumentFragment减少重排次数
            const fragment = document.createDocumentFragment();
            const table = document.createElement('table');
            table.innerHTML = `
              <thead>
                <tr>
                  <th><input type="checkbox" id="select-all"></th>
                  <th>文件名</th>
                  <th>ID</th>
                  <th>上传时间</th>
                  <th>下载次数</th>
                  <th>大小</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${pageFiles.map((file, index) => `
                  <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                      <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                      <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            `;
            fileContainer.appendChild(table);

            // 添加全选功能
            const selectAllCheckbox = document.getElementById('select-all');
            const fileCheckboxes = document.querySelectorAll('.file-checkbox');

            if (selectAllCheckbox) {
                selectAllCheckbox.addEventListener('change', function() {
                    fileCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                });
            }

            // 文件复选框事件处理
            fileCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                    const batchDeleteBtn = document.getElementById('batch-delete-btn');
                    if (batchDeleteBtn) {
                        batchDeleteBtn.disabled = !anyChecked;
                    }

                    if (!this.checked) {
                        selectAllCheckbox.checked = false;
                    } else {
                        const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                        selectAllCheckbox.checked = allChecked;
                    }
                });
            });
        }

        // 创建分页控件的函数
        function renderPagination(currentPage, totalPages) {
            // 移除现有的分页控件
            const existingPagination = fileContainer.querySelector('.pagination');
            if (existingPagination) existingPagination.remove();

            if (totalPages <= 1) return;

            const paginationContainer = document.createElement('div');
            paginationContainer.className = 'pagination';

            // 上一页按钮
            if (currentPage > 1) {
                const prevButton = document.createElement('button');
                prevButton.textContent = '上一页';
                prevButton.addEventListener('click', () => {
                    renderFileTable(currentPage - 1);
                    renderPagination(currentPage - 1, totalPages);
                });
                paginationContainer.appendChild(prevButton);
            }

            // 页码按钮
            const startPage = Math.max(1, currentPage - 2);
            const endPage = Math.min(totalPages, currentPage + 2);

            for (let i = startPage; i <= endPage; i++) {
                const pageButton = document.createElement('button');
                pageButton.textContent = i;
                if (i === currentPage) {
                    pageButton.classList.add('active');
                }
                pageButton.addEventListener('click', () => {
                    renderFileTable(i);
                    renderPagination(i, totalPages);
                });
                paginationContainer.appendChild(pageButton);
            }

            // 下一页按钮
            if (currentPage < totalPages) {
                const nextButton = document.createElement('button');
                nextButton.textContent = '下一页';
                nextButton.addEventListener('click', () => {
                    renderFileTable(currentPage + 1);
                    renderPagination(currentPage + 1, totalPages);
                });
                paginationContainer.appendChild(nextButton);
            }

            fileContainer.appendChild(paginationContainer);
        }

        // 初始渲染
        renderFileTable(currentPage);
        renderPagination(currentPage, totalPages);

        // 添加搜索功能
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            // 重新筛选文件
            const filteredFiles = filesToShow.filter(file =>
                file.name.toLowerCase().includes(searchTerm)
            );

            // 重新计算分页
            const filteredTotalPages = Math.ceil(filteredFiles.length / itemsPerPage);
            currentPage = 1;

            // 重新渲染
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = Math.min(startIndex + itemsPerPage, filteredFiles.length);
            const pageFiles = filteredFiles.slice(startIndex, endIndex);

            // 更新表格
            const tbody = fileContainer.querySelector('tbody');
            if (tbody) {
                tbody.innerHTML = pageFiles.map((file, index) => `
                  <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                      <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                      <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                    </td>
                  </tr>
                `).join('');
            }

            // 重新渲染分页
            renderPagination(currentPage, filteredTotalPages);

            // 重新绑定事件
            const selectAllCheckbox = document.getElementById('select-all');
            const fileCheckboxes = document.querySelectorAll('.file-checkbox');

            if (selectAllCheckbox) {
                selectAllCheckbox.addEventListener('change', function() {
                    fileCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                });
            }

            fileCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                    const batchDeleteBtn = document.getElementById('batch-delete-btn');
                    if (batchDeleteBtn) {
                        batchDeleteBtn.disabled = !anyChecked;
                    }

                    if (!this.checked) {
                        selectAllCheckbox.checked = false;
                    } else {
                        const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                        selectAllCheckbox.checked = allChecked;
                    }
                });
            });
        });

        // 创建按钮容器
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'button-container';

        // 分别创建按钮（避免使用innerHTML，直接创建元素）
        const batchDeleteBtn = document.createElement('button');
        batchDeleteBtn.id = 'batch-delete-btn';
        batchDeleteBtn.textContent = '🗑️ 批量删除';
        batchDeleteBtn.disabled = true;

        const deleteProjectBtn = document.createElement('button');
        deleteProjectBtn.className = 'delete-project-btn';
        deleteProjectBtn.textContent = '🗑️ 删除项目';

        // 添加到容器
        buttonContainer.appendChild(batchDeleteBtn);
        buttonContainer.appendChild(deleteProjectBtn);
        fileContainer.appendChild(buttonContainer);

        // 批量删除按钮事件
        batchDeleteBtn.addEventListener('click', function() {
            const selectedFiles = Array.from(document.querySelectorAll('.file-checkbox:checked'))
                .map(checkbox => checkbox.dataset.fileId);

            if (selectedFiles.length === 0) {
                alert('请先选择要删除的文件');
                return;
            }

            const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
            if (confirmDelete) {
                // 调用后端API删除文件
                fetch('/api/files/delete', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        fileIds: selectedFiles,
                        projectId: projectId
                    })
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert(`成功删除 ${selectedFiles.length} 个文件`);
                        // 重新加载项目内容
                        const activeLink = document.querySelector('#project-list a.active');
                        if (activeLink) {
                            loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                        }
                    } else {
                        alert(`删除失败: ${data.error}`);
                    }
                })
                .catch(error => {
                    console.error('Delete error:', error);
                    alert('删除过程中发生错误');
                });
            }
        });


        // 删除项目按钮事件
        deleteProjectBtn.addEventListener('click', function() {
            const password = prompt('请输入密码以确认删除整个项目:');
            if (password !== null) {
                // 调用后端API验证密码并删除项目
                fetch(`/api/projects/${projectId}/delete`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ password: password })
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert(`项目 "${projectName}" 已成功删除！`);
                        // 刷新项目列表
                        loadProjects();
                        // 清空内容区域
                        document.getElementById('directory-container').innerHTML = '';
                        document.getElementById('file-container').innerHTML = '';
                    } else {
                        alert(`删除失败: ${data.error}`);
                    }
                })
                .catch(error => {
                    console.error('Delete error:', error);
                    alert('删除过程中发生错误');
                });
            }
        });
      }

      // 确保初始显示所有文件
      displayFilesByCategory('all', fileCategories, projectId, projectName, allFiles);
    })
    .catch(error => {
      hideLoading(loading);
      console.error('Load project error:', error);
      fileContainer.innerHTML = '<p>❌ 加载项目时发生错误</p>';
    });
}



// 创建文件夹功能
function createFolder(projectId) {
    const folderName = prompt('请输入文件夹名称:');
    if (folderName) {
        fetch(`/api/projects/${projectId}/folders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: folderName })
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(`创建失败: ${data.error}`);
            } else {
                alert(`文件夹 "${folderName}" 创建成功！`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('创建文件夹时发生错误');
        });
    }
}

// 修改上传文件函数，支持上传到文件夹
function uploadFilesToFolder(files, projectId, folderId) {
    if (files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
    }

    const dropArea = document.getElementById('drop-area');
    dropArea.innerHTML = `<p>📤 正在上传 ${files.length} 个文件到文件夹...</p>`;

    fetch(`/api/projects/${projectId}/folders/${folderId}/upload`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            dropArea.innerHTML = `<p>❌ 上传失败: ${data.error}</p>`;
        } else {
            dropArea.innerHTML = `<p>✅ 成功上传 ${data.uploaded_count} 个文件到文件夹！</p>`;
            // 重新加载项目内容
            const activeLink = document.querySelector('#project-list a.active');
            if (activeLink) {
                loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
            }
        }
        setTimeout(() => {
            dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
        }, 3000);
    })
    .catch(error => {
        console.error('Upload error:', error);
        dropArea.innerHTML = '<p>❌ 上传过程中发生错误</p>';
        setTimeout(() => {
            dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
        }, 3000);
    });
}

// 预览文件函数 - 改进版
function previewFile(fileId, filename) {
  // 获取当前活动的项目ID
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  const projectId = activeProjectLink.dataset.projectId;
  if (!projectId) {
    alert('无法确定项目ID');
    return;
  }

  // 构建预览URL
  const previewUrl = `/api/projects/${projectId}/files/${fileId}/preview`;

  // 对于图片文件，可以直接在新窗口打开
  const extension = filename.split('.').pop().toLowerCase();
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp'];

  if (imageExtensions.includes(extension)) {
    window.open(previewUrl, '_blank');
  } else {
    // 对于其他文件类型，显示信息提示
    alert(`文件 "${filename}" 可以预览，将打开新窗口。\n注意：某些文件类型可能需要特定软件才能查看。`);
    window.open(previewUrl, '_blank');
  }
}

// 添加单个文件删除函数
function deleteFile(fileId, filename) {
    const confirmDelete = confirm(`确定要删除文件 "${filename}" 吗？`);
    if (confirmDelete) {
        // 获取当前活动的项目ID
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (!activeProjectLink) {
            alert('请先选择一个项目');
            return;
        }

        const projectId = activeProjectLink.dataset.projectId;
        if (!projectId) {
            alert('无法确定项目ID');
            return;
        }

        // 调用后端API删除文件
        fetch('/api/files/delete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fileIds: [fileId],
                projectId: projectId
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert(`文件 "${filename}" 删除成功`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            } else {
                alert(`删除失败: ${data.error}`);
            }
        })
        .catch(error => {
            console.error('Delete error:', error);
            alert('删除过程中发生错误');
        });
    }
}

// 下载文件函数 - 改进版
function downloadFile(fileId, filename) {
  // 获取当前活动的项目ID
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  const projectId = activeProjectLink.dataset.projectId;
  if (!projectId) {
    alert('无法确定项目ID');
    return;
  }

  // 构建下载URL
  const downloadUrl = `/api/projects/${projectId}/files/${fileId}/download`;

  // 创建隐藏的下载链接并触发点击
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 上传文件函数
function uploadFiles(files) {
  if (files.length === 0) return;

  // 获取当前活动的项目ID（需要从页面状态中获取）
  const activeProjectLink = document.querySelector('#project-list a.active');
  if (!activeProjectLink) {
    alert('请先选择一个项目');
    return;
  }

  // 从链接文本中提取项目ID（假设存储在data属性中）
  const projectId = activeProjectLink.dataset.projectId;
  console.log("Uploading to project ID:", projectId); // 调试信息
  if (!projectId) {
    alert('无法确定项目ID，请重新选择项目');
    return;
  }

  // 创建FormData对象
  const formData = new FormData();
  formData.append('project_id', projectId);

  // 添加所有文件到FormData
  for (let i = 0; i < files.length; i++) {
    formData.append('files', files[i]);
  }

  // 显示上传进度
  const dropArea = document.getElementById('drop-area');
  dropArea.innerHTML = `<p>📤 正在上传 ${files.length} 个文件...</p>`;

  // 发送到后端
  fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    .then(response => {
      console.log("Response status:", response.status); // 调试信息
      // 处理206状态码 (Partial Content)
      if (response.status === 206) {
        return response.json().then(data => {
          return { ...data, partial: true };
        });
      }
      return response.json();
    })
    .then(data => {
      if (data.error) {
        dropArea.innerHTML = `<p>❌ 上传失败: ${data.error}</p>`;
      } else if (data.partial) {
        // 部分成功的情况
        let errorMsg = '';
        if (data.failed_files && data.failed_files.length > 0) {
          errorMsg = '\n失败文件:\n' + data.failed_files.map(f => `${f.filename}: ${f.error}`).join('\n');
        }
        dropArea.innerHTML = `<p>⚠️ 部分上传成功: 成功${data.uploaded_count}个，${data.failed_files ? data.failed_files.length : 0}个失败 ${errorMsg}</p>`;
        // 仍然重新加载项目内容
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (activeProjectLink) {
          loadProject(activeProjectLink.textContent.trim());
        }
      } else {
        dropArea.innerHTML = `<p>✅ 成功上传 ${data.uploaded_count} 个文件！</p>`;
        // 重新加载当前项目内容以显示新文件
        const activeProjectLink = document.querySelector('#project-list a.active');
        if (activeProjectLink) {
          loadProject(activeProjectLink.textContent.trim());
        }
      }
      // 重置显示
      setTimeout(() => {
        dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
      }, 5000);
    })
    .catch(error => {
      console.error('Upload error:', error);
      dropArea.innerHTML = '<p>❌ 上传过程中发生错误</p>';
      setTimeout(() => {
        dropArea.innerHTML = '<p>拖拽文件到此处上传</p>';
      }, 3000);
    });
}

// 添加删除文件夹函数
function deleteFolder(projectId, folderId, folderName) {
    const confirmDelete = confirm(`确定要删除文件夹 "${folderName}" 吗？这将删除文件夹内的所有文件。`);
    if (confirmDelete) {
        fetch(`/api/projects/${projectId}/folders/${folderId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(`删除失败: ${data.error}`);
            } else {
                alert(`文件夹 "${folderName}" 删除成功！`);
                // 重新加载项目内容
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('删除文件夹时发生错误');
        });
    }
}


// 修改 loadFoldersInDirectory 函数中的文件夹HTML结构
function loadFoldersInDirectory(projectId, directoryContainer, foldersData) {
    // 清空目录容器
    directoryContainer.innerHTML = '';

    // 如果没有文件夹数据，直接返回
    if (!foldersData || foldersData.length === 0) {
        directoryContainer.innerHTML = '<p>暂无文件夹</p>';
        return;
    }

    // 为每个文件夹创建目录项
    foldersData.forEach(folder => {
        const folderElement = document.createElement('div');
        folderElement.className = 'directory-item';
        folderElement.innerHTML = `
            <div class="folder-header">
                <span class="folder-name">📁 ${folder.name}</span>
                <div class="folder-actions">
                    <button class="download-folder-btn" data-folder-id="${folder.id}" title="下载文件夹">📦</button>
                    <button class="delete-folder-btn" data-folder-id="${folder.id}">🗑️</button>
                </div>
            </div>
            <div class="folder-content" style="display: none;">
                <div class="folder-drop-area" data-folder-id="${folder.id}">
                    <p>拖拽文件到此处上传到文件夹</p>
                </div>
                <div class="folder-files-container" id="folder-files-${folder.id}">
                    <!-- 文件列表将动态加载 -->
                </div>
            </div>
        `;
        directoryContainer.appendChild(folderElement);

        // 添加文件夹点击事件
        const folderHeader = folderElement.querySelector('.folder-header');
        const folderContent = folderElement.querySelector('.folder-content');
        const folderNameSpan = folderElement.querySelector('.folder-name');

        folderHeader.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.target.classList.contains('download-folder-btn') ||
                e.target.classList.contains('delete-folder-btn')) {
                return;
            }

            if (folderContent.style.display === 'none') {
                folderContent.style.display = 'block';
                folderNameSpan.innerHTML = `📂 ${folder.name}`;
                const folderFilesContainer = folderElement.querySelector(`#folder-files-${folder.id}`);
                if (folderFilesContainer) {
                    loadFolderFiles(projectId, folder.id, folderFilesContainer);
                }
            } else {
                folderContent.style.display = 'none';
                folderNameSpan.innerHTML = `📁 ${folder.name}`;
            }
        });

        // 添加拖拽事件
        const folderDropArea = folderElement.querySelector('.folder-drop-area');
        folderDropArea.addEventListener('click', () => {
            const fileInput = ensureFileInputExists();
            fileInput.dataset.folderId = folder.id;
            fileInput.click();
        });

        folderDropArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            folderDropArea.classList.add('dragover');
        });

        folderDropArea.addEventListener('dragleave', () => {
            folderDropArea.classList.remove('dragover');
        });

        folderDropArea.addEventListener('drop', (e) => {
            e.preventDefault();
            folderDropArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            uploadFilesToFolder(files, projectId, folder.id);
        });

        // 添加下载和删除按钮事件
        const downloadBtn = folderElement.querySelector('.download-folder-btn');
        downloadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadFolder(projectId, folder.id, folder.name);
        });

        const deleteBtn = folderElement.querySelector('.delete-folder-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteFolder(projectId, folder.id, folder.name);
        });
    });
}



// 添加加载文件夹内容的函数
function loadFolderContents(projectId, folderId, folderName) {
    const fileContainer = document.getElementById('file-container');
    fileContainer.innerHTML = '';

    // 显示加载状态
    const loading = showLoading();
    fileContainer.appendChild(loading);

    // 从后端获取文件夹中的文件
    fetch(`/api/projects/${projectId}?folder_id=${folderId}`)
        .then(response => response.json())
        .then(data => {
            hideLoading(loading);

            if (data.error) {
                fileContainer.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
                return;
            }

            // 显示文件夹标题
            const folderTitle = document.createElement('h2');
            folderTitle.textContent = `📁 ${folderName}`;
            fileContainer.appendChild(folderTitle);

            // 显示返回上级目录按钮
            const backButton = document.createElement('button');
            backButton.textContent = '🔙 返回项目根目录';
            backButton.style.marginBottom = '1rem';
            backButton.addEventListener('click', () => {
                const activeLink = document.querySelector('#project-list a.active');
                if (activeLink) {
                    loadProject(activeLink.textContent.replace('📁 ', ''), activeLink);
                }
            });
            fileContainer.appendChild(backButton);

            // 显示文件列表
            displayFolderFiles(data.files, projectId, folderId);
        })
        .catch(error => {
            hideLoading(loading);
            console.error('Load folder contents error:', error);
            fileContainer.innerHTML = '<p>❌ 加载文件夹内容时发生错误</p>';
        });
}

// 添加显示文件夹文件的函数（修改版）
function displayFolderFiles(files, projectId, folderId) {
    const fileContainer = document.getElementById('file-container');

    if (files.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 按类型组织文件
    const fileCategories = {};
    files.forEach(file => {
        const category = file.type || '其他';
        if (!fileCategories[category]) {
            fileCategories[category] = [];
        }
        fileCategories[category].push(file);
    });

    // 显示文件分类统计
    const categoryStats = document.createElement('div');
    categoryStats.className = 'file-categories';

    // 计算各类别文件数量
    const totalFiles = files.length;
    const categoryCounts = {};
    Object.keys(fileCategories).forEach(cat => {
        categoryCounts[cat] = fileCategories[cat].length;
    });

    let categoryButtonsHtml = `<div class="category-buttons">
        <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

    Object.keys(fileCategories).forEach(cat => {
        categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
    });

    categoryButtonsHtml += '</div>';
    categoryStats.innerHTML = categoryButtonsHtml;
    fileContainer.appendChild(categoryStats);

    // 添加分类按钮事件监听
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // 更新活动按钮
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            // 获取选中的分类
            const category = this.getAttribute('data-category');

            // 显示对应分类的文件
            displayFilesByCategoryInFolder(category, fileCategories, projectId, folderId, files);
        });
    });

    // 显示所有文件
    displayFilesByCategoryInFolder('all', fileCategories, projectId, folderId, files);
}

// 修改 displayFilesByCategoryInFolder 函数，添加分页功能
function displayFilesByCategoryInFolder(category, fileCategories, projectId, folderId, files) {
    const fileContainer = document.getElementById('file-container');

    // 移除所有已存在的文件列表相关元素
    const elementsToRemove = [
        'table',
        'input[type="text"]',
        '.pagination',
        '.button-container'
    ];

    elementsToRemove.forEach(selector => {
        const elements = fileContainer.querySelectorAll(selector);
        elements.forEach(el => el.remove());
    });

    let filesToShow = [];
    if (category === 'all') {
        filesToShow = files;
    } else {
        filesToShow = fileCategories[category] || [];
    }

    if (filesToShow.length === 0) {
        fileContainer.innerHTML += '<p>暂无文件</p>';
        return;
    }

    // 创建搜索框
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = '🔍 搜索文件...';
    fileContainer.appendChild(searchInput);

    // 添加搜索事件监听
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        const filteredFiles = filesToShow.filter(file =>
            file.name.toLowerCase().includes(searchTerm)
        );

        // 渲染过滤后的文件
        renderFileTable(filteredFiles);
    });

    // 初始渲染所有文件
    renderFileTable(filesToShow);
}

// 添加单独的文件表格渲染函数
function renderFileTable(files) {
    const fileContainer = document.getElementById('file-container');

    // 移除现有的表格
    const existingTable = fileContainer.querySelector('table');
    if (existingTable) existingTable.remove();

    // 创建新的表格
    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th><input type="checkbox" id="select-all"></th>
                <th>文件名</th>
                <th>ID</th>
                <th>上传时间</th>
                <th>下载次数</th>
                <th>大小</th>
                <th>操作</th>
            </tr>
        </thead>
        <tbody>
            ${files.map((file, index) => `
                <tr>
                    <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                    <td>📄 ${file.name}</td>
                    <td>${file.id}</td>
                    <td>${file.upload_time}</td>
                    <td>${file.download_count}</td>
                    <td>${file.size}</td>
                    <td>
                        <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                        <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                        <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;

    fileContainer.appendChild(table);

    // 添加全选功能
    const selectAllCheckbox = document.getElementById('select-all');
    const fileCheckboxes = document.querySelectorAll('.file-checkbox');

    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function() {
            fileCheckboxes.forEach(checkbox => {
                checkbox.checked = this.checked;
            });
        });
    }

    // 文件复选框事件处理
    fileCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
            const batchDeleteBtn = document.getElementById('batch-delete-btn');
            if (batchDeleteBtn) {
                batchDeleteBtn.disabled = !anyChecked;
            }

            if (!this.checked) {
                selectAllCheckbox.checked = false;
            } else {
                const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                selectAllCheckbox.checked = allChecked;
            }
        });
    });
}


// 修改 loadFolderFiles 函数中的 displayFiles 方法
function loadFolderFiles(projectId, folderId, container) {
    // 清除容器中的现有内容
    container.innerHTML = '<p>🌀 加载中...</p>';

    fetch(`/api/projects/${projectId}/folders/${folderId}/files`)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = `<p>❌ 加载失败: ${data.error}</p>`;
                return;
            }

            const files = data.files || [];

            // 创建文件列表容器
            const fileListContainer = document.createElement('div');
            fileListContainer.className = 'folder-file-list';

            if (files.length === 0) {
                fileListContainer.innerHTML = '<p>暂无文件</p>';
                container.innerHTML = '';
                container.appendChild(fileListContainer);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            files.forEach(file => {
                const category = file.type || '其他';
                if (!fileCategories[category]) {
                    fileCategories[category] = [];
                }
                fileCategories[category].push(file);
            });

            // 显示文件分类统计
            const categoryStats = document.createElement('div');
            categoryStats.className = 'file-categories';

            // 计算各类别文件数量
            const totalFiles = files.length;
            const categoryCounts = {};
            Object.keys(fileCategories).forEach(cat => {
                categoryCounts[cat] = fileCategories[cat].length;
            });

            let categoryButtonsHtml = `<div class="category-buttons">
                <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

            Object.keys(fileCategories).forEach(cat => {
                categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
            });

            categoryButtonsHtml += '</div>';
            categoryStats.innerHTML = categoryButtonsHtml;
            fileListContainer.appendChild(categoryStats);

            // 创建搜索框
            const searchInput = document.createElement('input');
            searchInput.type = 'text';
            searchInput.placeholder = '🔍 搜索文件...';
            searchInput.className = 'folder-search-input';
            fileListContainer.appendChild(searchInput);

            // 显示文件表格的函数
            function displayFiles(filesToShow) {
                // 移除之前的文件表格
                const existingTable = fileListContainer.querySelector('.folder-files-table');
                if (existingTable) existingTable.remove();

                // 移除之前可能存在的"暂无文件"提示
                const noFilesMsg = fileListContainer.querySelector('.no-files-message');
                if (noFilesMsg) noFilesMsg.remove();

                // 移除旧的工具栏
                const oldToolbar = fileListContainer.querySelector('.folder-toolbar');
                if (oldToolbar) oldToolbar.remove();

                if (filesToShow.length === 0) {
                    const noFiles = document.createElement('p');
                    noFiles.className = 'no-files-message'; // 添加类名以便识别和清理
                    noFiles.textContent = '暂无文件';
                    fileListContainer.appendChild(noFiles);
                    return;
                }

                const table = document.createElement('table');
                table.className = 'folder-files-table';
                table.innerHTML = `    <thead>
                        <tr>
                            <th><input type="checkbox" id="select-all-folder"> 全选</th>
                            <th>文件名</th>
                            <th>ID</th>
                            <th>上传时间</th>
                            <th>下载次数</th>
                            <th>大小</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filesToShow.map((file, index) => `            <tr>
                                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                                <td>📄 ${file.name}</td>
                                <td>${file.id}</td>
                                <td>${file.upload_time}</td>
                                <td>${file.download_count}</td>
                                <td>${file.size}</td>
                                <td>
                                    <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                                    <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                                    <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                                </td>
                            </tr>
                        `).join('')}    </tbody>`;
                fileListContainer.appendChild(table);

                // 添加全选功能和批量删除按钮
                const toolbar = document.createElement('div');
                toolbar.className = 'folder-toolbar';
                toolbar.innerHTML = `<button id="batch-delete-folder" disabled>🗑️ 批量删除</button>`;
                fileListContainer.appendChild(toolbar);
            }

            // 初始显示所有文件
            let currentFiles = files;
            let displayedFiles = files;
            displayFiles(displayedFiles);

            // 添加分类按钮事件监听
            const categoryButtons = fileListContainer.querySelectorAll('.category-btn');
            categoryButtons.forEach(btn => {
                btn.addEventListener('click', function() {
                    // 更新活动按钮
                    categoryButtons.forEach(b => b.classList.remove('active'));
                    this.classList.add('active');

                    // 获取选中的分类
                    const category = this.getAttribute('data-category');

                    // 显示对应分类的文件
                    if (category === 'all') {
                        currentFiles = files;
                    } else {
                        currentFiles = fileCategories[category] || [];
                    }

                    // 应用当前搜索词
                    const searchTerm = searchInput.value.toLowerCase();
                    displayedFiles = currentFiles.filter(file =>
                        file.name.toLowerCase().includes(searchTerm)
                    );

                    displayFiles(displayedFiles);

                    // 重新绑定事件监听器
                    bindEventListeners();
                });
            });

            // 添加搜索功能 - 修复版本
            searchInput.addEventListener('input', function(e) {
                const searchTerm = e.target.value.toLowerCase();

                // 获取当前选中的分类
                const activeCategoryBtn = fileListContainer.querySelector('.category-btn.active');
                const category = activeCategoryBtn ? activeCategoryBtn.getAttribute('data-category') : 'all';

                // 根据分类筛选文件
                if (category === 'all') {
                    currentFiles = files;
                } else {
                    currentFiles = fileCategories[category] || [];
                }

                // 根据搜索词筛选文件
                displayedFiles = currentFiles.filter(file =>
                    file.name.toLowerCase().includes(searchTerm)
                );

                displayFiles(displayedFiles);

                // 重新绑定事件监听器
                bindEventListeners();
            });

            // 绑定事件监听器的函数
            function bindEventListeners() {
                // 全选功能
                const selectAllFolder = document.getElementById('select-all-folder');
                const fileCheckboxes = fileListContainer.querySelectorAll('.file-checkbox');
                const batchDeleteFolderBtn = document.getElementById('batch-delete-folder');

                if (selectAllFolder && fileCheckboxes.length > 0 && batchDeleteFolderBtn) {
                    // 移除旧的事件监听器（防止重复绑定）
                    const newSelectAll = selectAllFolder.cloneNode(true);
                    selectAllFolder.parentNode.replaceChild(newSelectAll, selectAllFolder);

                    const newBatchDeleteBtn = batchDeleteFolderBtn.cloneNode(true);
                    batchDeleteFolderBtn.parentNode.replaceChild(newBatchDeleteBtn, batchDeleteFolderBtn);

                    newSelectAll.addEventListener('change', function() {
                        fileCheckboxes.forEach(checkbox => {
                            checkbox.checked = this.checked;
                        });
                        newBatchDeleteBtn.disabled = !this.checked;
                    });

                    fileCheckboxes.forEach(checkbox => {
                        checkbox.addEventListener('change', function() {
                            const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                            newBatchDeleteBtn.disabled = !anyChecked;

                            if (!this.checked) {
                                newSelectAll.checked = false;
                            } else {
                                const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                                newSelectAll.checked = allChecked;
                            }
                        });
                    });

                    // 文件夹内批量删除功能
                    newBatchDeleteBtn.addEventListener('click', function() {
                        const selectedFiles = Array.from(fileCheckboxes)
                            .filter(checkbox => checkbox.checked)
                            .map(checkbox => checkbox.dataset.fileId);

                        if (selectedFiles.length === 0) {
                            alert('请先选择要删除的文件');
                            return;
                        }

                        const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
                        if (confirmDelete) {
                            // 调用后端API删除文件
                            fetch('/api/files/delete', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    fileIds: selectedFiles,
                                    projectId: projectId
                                })
                            })
                            .then(response => response.json())
                            .then(data => {
                                if (data.success) {
                                    alert(`成功删除 ${selectedFiles.length} 个文件`);
                                    // 重新加载文件夹内容
                                    loadFolderFiles(projectId, folderId, container);
                                } else {
                                    alert(`删除失败: ${data.error}`);
                                }
                            })
                            .catch(error => {
                                console.error('Delete error:', error);
                                alert('删除过程中发生错误');
                            });
                        }
                    });
                }
            }

            container.innerHTML = '';
            container.appendChild(fileListContainer);

            // 初始绑定事件监听器
            bindEventListeners();
        })
        .catch(error => {
            console.error('Load files error:', error);
            container.innerHTML = '<p>❌ 加载文件失败</p>';
        });
}

// 新增：弹出文件夹内容下拉框
function showFolderDropdown(projectId, folderId, folderName) {
    const dropdown = document.createElement('div');
    dropdown.innerHTML = `
        <div class="dropdown-header">
            <h3>📁 ${folderName}</h3>
            <button class="close-dropdown">&times;</button>
        </div>
        <div class="dropdown-content" id="dropdown-content">
            <!-- 文件列表将动态插入 -->
        </div>
        <div class="dropdown-footer">
            <button class="add-file-btn">📁 添加文件</button>
        </div>
    `;

    // 设置样式
    dropdown.style.position = 'absolute';
    dropdown.style.top = '60px';
    dropdown.style.left = '200px';
    dropdown.style.width = '300px';
    dropdown.style.border = '1px solid #ccc';
    dropdown.style.backgroundColor = '#fff';
    dropdown.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
    dropdown.style.zIndex = '1000';

    document.body.appendChild(dropdown);

    // 关闭按钮事件
    dropdown.querySelector('.close-dropdown').addEventListener('click', () => {
        document.body.removeChild(dropdown);
    });

    // 点击外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === dropdown) {
            document.body.removeChild(dropdown);
        }
    });

    // 加载文件列表
    loadFolderFiles(projectId, folderId, dropdown.querySelector('#dropdown-content'));
}

// 在 index.js 中添加文件夹下载函数
function downloadFolder(projectId, folderId, folderName) {
    // 构建下载URL
    const downloadUrl = `/api/projects/${projectId}/folders/${folderId}/download`;

    // 创建隐藏的下载链接并触发点击
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${folderName}.zip`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 页面加载完成后初始化
window.onload = function() {
  loadProjects();
};


            const files = data.files || [];

            // 创建文件列表容器
            const fileListContainer = document.createElement('div');
            fileListContainer.className = 'folder-file-list';

            if (files.length === 0) {
                fileListContainer.innerHTML = '<p>暂无文件</p>';
                container.innerHTML = '';
                container.appendChild(fileListContainer);
                return;
            }

            // 按类型组织文件
            const fileCategories = {};
            files.forEach(file => {
                const category = file.type || '其他';
                if (!fileCategories[category]) {
                    fileCategories[category] = [];
                }
                fileCategories[category].push(file);
            });

            // 显示文件分类统计
            const categoryStats = document.createElement('div');
            categoryStats.className = 'file-categories';

            // 计算各类别文件数量
            const totalFiles = files.length;
            const categoryCounts = {};
            Object.keys(fileCategories).forEach(cat => {
                categoryCounts[cat] = fileCategories[cat].length;
            });

            let categoryButtonsHtml = `<div class="category-buttons">
                <button class="category-btn active" data-category="all">全部文件 (${totalFiles})</button>`;

            Object.keys(fileCategories).forEach(cat => {
                categoryButtonsHtml += `<button class="category-btn" data-category="${cat}">${cat} (${categoryCounts[cat]})</button>`;
            });

            categoryButtonsHtml += '</div>';
            categoryStats.innerHTML = categoryButtonsHtml;
            fileListContainer.appendChild(categoryStats);

            // 创建搜索框
            const searchInput = document.createElement('input');
            searchInput.type = 'text';
            searchInput.placeholder = '🔍 搜索文件...';
            searchInput.className = 'folder-search-input';
            fileListContainer.appendChild(searchInput);

            // 显示文件表格的函数
            function displayFiles(filesToShow) {
                // 移除之前的文件表格
                const existingTable = fileListContainer.querySelector('.folder-files-table');
                if (existingTable) existingTable.remove();

                // 移除之前可能存在的"暂无文件"提示
                const noFilesMsg = fileListContainer.querySelector('.no-files-message');
                if (noFilesMsg) noFilesMsg.remove();

                // 移除旧的工具栏
                const oldToolbar = fileListContainer.querySelector('.folder-toolbar');
                if (oldToolbar) oldToolbar.remove();

                if (filesToShow.length === 0) {
                    const noFiles = document.createElement('p');
                    noFiles.className = 'no-files-message'; // 添加类名以便识别和清理
                    noFiles.textContent = '暂无文件';
                    fileListContainer.appendChild(noFiles);
                    return;
                }

                const table = document.createElement('table');
                table.className = 'folder-files-table';
                table.innerHTML = `    <thead>
                        <tr>
                            <th><input type="checkbox" id="select-all-folder"> 全选</th>
                            <th>文件名</th>
                            <th>ID</th>
                            <th>上传时间</th>
                            <th>下载次数</th>
                            <th>大小</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filesToShow.map((file, index) => `            <tr>
                                <td><input type="checkbox" class="file-checkbox" data-file-id="${file.id}"></td>
                                <td>📄 ${file.name}</td>
                                <td>${file.id}</td>
                                <td>${file.upload_time}</td>
                                <td>${file.download_count}</td>
                                <td>${file.size}</td>
                                <td>
                                    <a href="#" onclick="previewFile('${file.id}', '${file.name}')" title="预览">👁️</a>
                                    <a href="#" onclick="downloadFile('${file.id}', '${file.name}')" title="下载">⬇️</a>
                                    <a href="#" onclick="deleteFile('${file.id}', '${file.name}')" title="删除">🗑️</a>
                                </td>
                            </tr>
                        `).join('')}    </tbody>`;
                fileListContainer.appendChild(table);

                // 添加全选功能和批量删除按钮
                const toolbar = document.createElement('div');
                toolbar.className = 'folder-toolbar';
                toolbar.innerHTML = `<button id="batch-delete-folder" disabled>🗑️ 批量删除</button>`;
                fileListContainer.appendChild(toolbar);
            }

            // 初始显示所有文件
            let currentFiles = files;
            let displayedFiles = files;
            displayFiles(displayedFiles);

            // 添加分类按钮事件监听
            const categoryButtons = fileListContainer.querySelectorAll('.category-btn');
            categoryButtons.forEach(btn => {
                btn.addEventListener('click', function() {
                    // 更新活动按钮
                    categoryButtons.forEach(b => b.classList.remove('active'));
                    this.classList.add('active');

                    // 获取选中的分类
                    const category = this.getAttribute('data-category');

                    // 显示对应分类的文件
                    if (category === 'all') {
                        currentFiles = files;
                    } else {
                        currentFiles = fileCategories[category] || [];
                    }

                    // 应用当前搜索词
                    const searchTerm = searchInput.value.toLowerCase();
                    displayedFiles = currentFiles.filter(file =>
                        file.name.toLowerCase().includes(searchTerm)
                    );

                    displayFiles(displayedFiles);

                    // 重新绑定事件监听器
                    bindEventListeners();
                });
            });

            // 添加搜索功能 - 修复版本
            searchInput.addEventListener('input', function(e) {
                const searchTerm = e.target.value.toLowerCase();

                // 获取当前选中的分类
                const activeCategoryBtn = fileListContainer.querySelector('.category-btn.active');
                const category = activeCategoryBtn ? activeCategoryBtn.getAttribute('data-category') : 'all';

                // 根据分类筛选文件
                if (category === 'all') {
                    currentFiles = files;
                } else {
                    currentFiles = fileCategories[category] || [];
                }

                // 根据搜索词筛选文件
                displayedFiles = currentFiles.filter(file =>
                    file.name.toLowerCase().includes(searchTerm)
                );

                displayFiles(displayedFiles);

                // 重新绑定事件监听器
                bindEventListeners();
            });

            // 绑定事件监听器的函数
            function bindEventListeners() {
                // 全选功能
                const selectAllFolder = document.getElementById('select-all-folder');
                const fileCheckboxes = fileListContainer.querySelectorAll('.file-checkbox');
                const batchDeleteFolderBtn = document.getElementById('batch-delete-folder');

                if (selectAllFolder && fileCheckboxes.length > 0 && batchDeleteFolderBtn) {
                    // 移除旧的事件监听器（防止重复绑定）
                    const newSelectAll = selectAllFolder.cloneNode(true);
                    selectAllFolder.parentNode.replaceChild(newSelectAll, selectAllFolder);

                    const newBatchDeleteBtn = batchDeleteFolderBtn.cloneNode(true);
                    batchDeleteFolderBtn.parentNode.replaceChild(newBatchDeleteBtn, batchDeleteFolderBtn);

                    newSelectAll.addEventListener('change', function() {
                        fileCheckboxes.forEach(checkbox => {
                            checkbox.checked = this.checked;
                        });
                        newBatchDeleteBtn.disabled = !this.checked;
                    });

                    fileCheckboxes.forEach(checkbox => {
                        checkbox.addEventListener('change', function() {
                            const anyChecked = Array.from(fileCheckboxes).some(cb => cb.checked);
                            newBatchDeleteBtn.disabled = !anyChecked;

                            if (!this.checked) {
                                newSelectAll.checked = false;
                            } else {
                                const allChecked = Array.from(fileCheckboxes).every(cb => cb.checked);
                                newSelectAll.checked = allChecked;
                            }
                        });
                    });

                    // 文件夹内批量删除功能
                    newBatchDeleteBtn.addEventListener('click', function() {
                        const selectedFiles = Array.from(fileCheckboxes)
                            .filter(checkbox => checkbox.checked)
                            .map(checkbox => checkbox.dataset.fileId);

                        if (selectedFiles.length === 0) {
                            alert('请先选择要删除的文件');
                            return;
                        }

                        const confirmDelete = confirm(`确定要删除选中的 ${selectedFiles.length} 个文件吗？`);
                        if (confirmDelete) {
                            // 调用后端API删除文件
                            fetch('/api/files/delete', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    fileIds: selectedFiles,
                                    projectId: projectId
                                })
                            })
                            .then(response => response.json())
                            .then(data => {
                                if (data.success) {
                                    alert(`成功删除 ${selectedFiles.length} 个文件`);
                                    // 重新加载文件夹内容
                                    loadFolderFiles(projectId, folderId, container);
                                } else {
                                    alert(`删除失败: ${data.error}`);
                                }
                            })
                            .catch(error => {
                                console.error('Delete error:', error);
                                alert('删除过程中发生错误');
                            });
                        }
                    });
                }
            }

            container.innerHTML = '';
            container.appendChild(fileListContainer);

            // 初始绑定事件监听器
            bindEventListeners();
        })
        .catch(error => {
            console.error('Load files error:', error);
            container.innerHTML = '<p>❌ 加载文件失败</p>';
        });
}

// 新增：弹出文件夹内容下拉框
function showFolderDropdown(projectId, folderId, folderName) {
    const dropdown = document.createElement('div');
    dropdown.innerHTML = `
        <div class="dropdown-header">
            <h3>📁 ${folderName}</h3>
            <button class="close-dropdown">&times;</button>
        </div>
        <div class="dropdown-content" id="dropdown-content">
            <!-- 文件列表将动态插入 -->
        </div>
        <div class="dropdown-footer">
            <button class="add-file-btn">📁 添加文件</button>
        </div>
    `;

    // 设置样式
    dropdown.style.position = 'absolute';
    dropdown.style.top = '60px';
    dropdown.style.left = '200px';
    dropdown.style.width = '300px';
    dropdown.style.border = '1px solid #ccc';
    dropdown.style.backgroundColor = '#fff';
    dropdown.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
    dropdown.style.zIndex = '1000';

    document.body.appendChild(dropdown);

    // 关闭按钮事件
    dropdown.querySelector('.close-dropdown').addEventListener('click', () => {
        document.body.removeChild(dropdown);
    });

    // 点击外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === dropdown) {
            document.body.removeChild(dropdown);
        }
    });

    // 加载文件列表
    loadFolderFiles(projectId, folderId, dropdown.querySelector('#dropdown-content'));
}

// 在 index.js 中添加文件夹下载函数
function downloadFolder(projectId, folderId, folderName) {
    // 构建下载URL
    const downloadUrl = `/api/projects/${projectId}/folders/${folderId}/download`;

    // 创建隐藏的下载链接并触发点击
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${folderName}.zip`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 页面加载完成后初始化
window.onload = function() {
  loadProjects();
};
