let currentTasks = [];
let currentActiveTask = null;
let stagedTaskIds = new Set();
let groupMode = 'Date';
let currentView = 'dashboard-view';

const defaultTypes = ["General", "Work", "Personal", "Health", "Finance"];
const defaultDates = ["Undated", "Today", "Tomorrow", "Next Week", "This Month", "Next Month", "This Year", "Next Years"];

document.addEventListener("DOMContentLoaded", function() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.body.classList.add('dark-mode');
    }
    populateDateDropdownOptions();
    initCustomDropdowns();
});

function populateDateDropdownOptions() {
    const daySelect = document.getElementById('date-day');
    const yearSelect = document.getElementById('date-year');
    
    if(!daySelect || !yearSelect) return;

    for (let i = 1; i <= 31; i++) {
        let val = String(i).padStart(2, '0');
        let opt = new Object(document.createElement('option'));
        opt.value = val; opt.text = val;
        daySelect.appendChild(opt);
    }

    const currentYear = new Date().getFullYear();
    for (let i = currentYear; i <= currentYear + 10; i++) {
        let opt = new Object(document.createElement('option'));
        opt.value = String(i); opt.text = String(i);
        yearSelect.appendChild(opt);
    }
}

function initCustomDropdowns() {
    const nativeSelects = document.querySelectorAll('select:not(.flatpickr-monthDropdown-months)');

    nativeSelects.forEach(select => {
        if (select.nextElementSibling && select.nextElementSibling.classList.contains('custom-select-wrapper')) {
            return;
        }

        const wrapper = document.createElement('div');
        wrapper.className = 'custom-select-wrapper';
        if (select.id) wrapper.dataset.targetId = select.id;

        const trigger = document.createElement('div');
        trigger.className = 'custom-select-trigger';
        
        const activeOption = select.querySelector('option[selected]') || select.options[0];
        trigger.innerHTML = `<span>${activeOption ? activeOption.text : ''}</span><i class="fa-solid fa-chevron-down"></i>`;

        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'custom-options';

        Array.from(select.options).forEach(option => {
            const customOpt = document.createElement('div');
            customOpt.className = 'custom-option';
            customOpt.dataset.value = option.value;
            customOpt.innerText = option.text;

            if (option.value === select.value) {
                customOpt.classList.add('selected');
            }

            customOpt.addEventListener('click', function(e) {
                e.stopPropagation();
                
                optionsContainer.querySelectorAll('.custom-option').forEach(opt => opt.classList.remove('selected'));
                customOpt.classList.add('selected');
                
                select.value = customOpt.dataset.value;
                trigger.querySelector('span').innerText = customOpt.innerText;
                wrapper.classList.remove('open');

                select.dispatchEvent(new Event('change'));
            });

            optionsContainer.appendChild(customOpt);
        });

        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsContainer);
        
        select.parentNode.insertBefore(wrapper, select.nextSibling);

        trigger.addEventListener('click', function(e) {
            e.stopPropagation();
            document.querySelectorAll('.custom-select-wrapper').forEach(w => {
                if (w !== wrapper) w.classList.remove('open');
            });
            wrapper.classList.toggle('open');
        });
    });

    document.addEventListener('click', function() {
        document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
    });
}

function updateCustomDropdownValue(selectId, value) {
    const select = document.getElementById(selectId);
    if (!select) return;
    
    select.value = value;
    const wrapper = select.nextElementSibling;
    if (wrapper && wrapper.classList.contains('custom-select-wrapper')) {
        const trigger = wrapper.querySelector('.custom-select-trigger span');
        const nativeOption = Array.from(select.options).find(opt => String(opt.value) === String(value));
        
        if (trigger && nativeOption) {
            trigger.innerText = nativeOption.text;
        }

        const options = wrapper.querySelectorAll('.custom-option');
        options.forEach(opt => {
            if (String(opt.dataset.value) === String(value)) {
                opt.classList.add('selected');
            } else {
                opt.classList.remove('selected');
            }
        });
    }
}

function switchView(viewId) {
    currentView = viewId;
    
    document.getElementById('dashboard-view').style.display = 'none';
    document.getElementById('todo-view').style.display = 'none';
    document.getElementById(viewId).style.display = 'block';

    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    if(viewId === 'dashboard-view') document.getElementById('nav-dashboard').classList.add('active');
    if(viewId === 'todo-view') document.getElementById('nav-todo').classList.add('active');

    if(viewId === 'dashboard-view') renderDashboardView();
    if(viewId === 'todo-view') renderTodoListView();
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    const toggleBtn = document.querySelector('.theme-toggle');
    if (isDark) {
        toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i> Light Mode';
    } else {
        toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i> Dark Mode';
    }
}

function openModalForCreate() {
    currentActiveTask = null;
    document.getElementById('modalTitle').innerText = "Create New Task";
    document.getElementById('editTaskId').value = "";
    clearInputs();
    document.getElementById('taskModal').style.display = 'flex';
}

function openModalForEdit(task) {
    currentActiveTask = task;
    document.getElementById('modalTitle').innerText = "Edit Task Details";
    document.getElementById('editTaskId').value = task.id;
    
    document.getElementById('title').value = task.title;
    document.getElementById('desc').value = task.description || "";
    
    updateCustomDropdownValue('type', task.type || 'general');
    updateCustomDropdownValue('priority', task.priority || '0');
    updateCustomDropdownValue('recurrence', task.recurrence || 'none');
    
    if (task.date) {
        const parts = task.date.split('-'); 
        updateCustomDropdownValue('date-year', parts[0]);
        updateCustomDropdownValue('date-month', parts[1]);
        updateCustomDropdownValue('date-day', parts[2]);
    } else {
        setToCurrentDayDefault();
    }
    
    document.getElementById('order').value = task.task_order || "";
    document.getElementById('taskModal').style.display = 'flex';
}

function clearInputs() {
    document.getElementById('title').value = '';
    document.getElementById('desc').value = '';
    document.getElementById('order').value = '';
    
    updateCustomDropdownValue('type', 'general');
    updateCustomDropdownValue('priority', '0');
    updateCustomDropdownValue('recurrence', 'none');
    setToCurrentDayDefault();
    
    document.getElementById('editTaskId').value = '';
}

function setToCurrentDayDefault() {
    const now = new Date();
    const currentY = String(now.getFullYear());
    const currentM = String(now.getMonth() + 1).padStart(2, '0');
    const currentD = String(now.getDate()).padStart(2, '0');

    updateCustomDropdownValue('date-year', currentY);
    updateCustomDropdownValue('date-month', currentM);
    updateCustomDropdownValue('date-day', currentD);
}

function closeModal() {
    document.getElementById('taskModal').style.display = 'none';
    clearInputs();
}

async function fetchTasks() {
    const res = await fetch('/api/tasks');
    currentTasks = await res.json();
    calculateDashboardMetrics();
    
    if (currentView === 'dashboard-view') renderDashboardView();
    if (currentView === 'todo-view') renderTodoListView();
}

function calculateDashboardMetrics() {
    document.getElementById('total-todos-count').innerText = currentTasks.length;

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysUntilSunday = 7 - todayMidnight.getDay();
    const nextSundayEnd = new Date(todayMidnight);
    nextSundayEnd.setDate(todayMidnight.getDate() + daysUntilSunday);
    nextSundayEnd.setHours(23, 59, 59, 999);

    let weekCount = 0;
    currentTasks.forEach(task => {
        if (task.date) {
            const parts = task.date.split('-');
            const taskDate = new Date(parts[0], parts[1] - 1, parts[2]);
            if (taskDate >= todayMidnight && taskDate <= nextSundayEnd) weekCount++;
        }
    });
    document.getElementById('week-todos-count').innerText = weekCount;
}

function getDateBucket(dateString) {
    if (!dateString) return "Undated";
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const parts = dateString.split('-');
    const taskDate = new Date(parts[0], parts[1] - 1, parts[2]);

    const diffTime = taskDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays < 0) return "Undated"; 
    
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (7 - today.getDay()));
    const endOfNextWeek = new Date(endOfWeek);
    endOfNextWeek.setDate(endOfWeek.getDate() + 7);

    if (taskDate > endOfWeek && taskDate <= endOfNextWeek) return "Next Week";

    if (taskDate.getFullYear() === today.getFullYear()) {
        if (taskDate.getMonth() === today.getMonth()) {
            if (diffDays > 1) return "This Month";
        }
        if (taskDate.getMonth() === today.getMonth() + 1) return "Next Month";
        return "This Year";
    }
    if (taskDate.getFullYear() > today.getFullYear()) return "Next Years";
    return "Undated"; 
}

function getRelativeDueText(dateString) {
    if (!dateString) return "None";
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const parts = dateString.split('-');
    const taskDate = new Date(parts[0], parts[1] - 1, parts[2]);

    const diffTime = taskDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "Overdue";
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
    if (taskDate.getFullYear() > today.getFullYear()) return "Within the next years";
    if (taskDate.getFullYear() === today.getFullYear()) {
        return taskDate.getMonth() === today.getMonth() ? "Due this month" : "Due this year";
    }
    return dateString;
}

function calculateNextDate(dateString, recurrenceType) {
    let baseDate;
    
    if (!dateString) {
        const now = new Date();
        baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else {
        const parts = dateString.split('-');
        baseDate = new Date(parts[0], parts[1] - 1, parts[2]);
    }

    if (recurrenceType === 'daily') {
        baseDate.setDate(baseDate.getDate() + 1);
    } else if (recurrenceType === 'weekly') {
        baseDate.setDate(baseDate.getDate() + 7);
    } else if (recurrenceType === 'monthly') {
        const expectedMonth = (baseDate.getMonth() + 1) % 12;
        baseDate.setMonth(baseDate.getMonth() + 1);
        
        if (baseDate.getMonth() !== expectedMonth) {
            baseDate.setDate(0); 
        }
    }

    const y = baseDate.getFullYear();
    const m = String(baseDate.getMonth() + 1).padStart(2, '0');
    const d = String(baseDate.getDate()).padStart(2, '0');
    
    return `${y}-${m}-${d}`;
}

function openModalForInfo(task) {
    currentActiveTask = task;
    
    document.getElementById('infoTitle').innerText = task.title;
    document.getElementById('infoDesc').innerText = task.description || "No description provided.";
    
    const statusText = (task.status && task.status === 'completed') ? 'Completed' : 'Pending';
    document.getElementById('infoStatus').innerText = statusText;
    
    document.getElementById('infoType').innerText = task.type ? task.type.charAt(0).toUpperCase() + task.type.slice(1) : "General";
    document.getElementById('infoDate').innerText = task.date ? task.date : "Undated";
    document.getElementById('infoRecurrence').innerText = task.recurrence ? task.recurrence.charAt(0).toUpperCase() + task.recurrence.slice(1) : "None";
    document.getElementById('infoOrder').innerText = task.task_order || "0";
    
    const badge = document.getElementById('infoBadge');
    if (task.priority == 3) { badge.innerText = "URGENT"; badge.className = "task-badge badge-prio-3"; }
    else if (task.priority == 2) { badge.innerText = "À FAIRE"; badge.className = "task-badge badge-prio-2"; }
    else if (task.priority == 1) { badge.innerText = "LOW"; badge.className = "task-badge badge-prio-1"; }
    else { badge.innerText = "LOWEST"; badge.className = "task-badge badge-prio-0"; }
    
    document.getElementById('infoModal').style.display = 'flex';
}

function closeInfoModal() {
    document.getElementById('infoModal').style.display = 'none';
    currentActiveTask = null;
}

function openEditFromInfo() {
    if (currentActiveTask) {
        document.getElementById('infoModal').style.display = 'none';
        openModalForEdit(currentActiveTask);
    }
}

function deleteTaskFromInfo() {
    if (!currentActiveTask) return;
    document.getElementById('confirmModal').style.display = 'flex';
}

function closeConfirmModal() {
    document.getElementById('confirmModal').style.display = 'none';
}

async function executeDeletion() {
    if (!currentActiveTask) return;
    
    await fetch(`/api/tasks/${currentActiveTask.id}`, { method: 'DELETE' });
    
    closeConfirmModal();
    closeInfoModal();
    fetchTasks();
}

function createTaskCardNode(task) {
    const card = document.createElement('div');
    card.className = `task-card prio-${task.priority || 0}`;
    
    const isCompleted = task.status === 'completed';
    const taskIdStr = String(task.id);
    const isStaged = stagedTaskIds.has(taskIdStr);

    if (isCompleted && !isStaged) card.classList.add('completed');
    if (!isCompleted && isStaged) card.classList.add('staged');
    if (isCompleted && isStaged) card.classList.add('staged-revert');
    
    card.onclick = (e) => {
        if (e.target.classList.contains('task-checkbox')) {
            toggleStageTask(taskIdStr);
        } else {
            openModalForInfo(task);
        }
    };

    let badgeText = "LOWEST";
    if (task.priority == 3) badgeText = "URGENT";
    else if (task.priority == 2) badgeText = "À FAIRE";
    else if (task.priority == 1) badgeText = "LOW";

    let checkedClass = '';
    if ((isCompleted && !isStaged) || (!isCompleted && isStaged)) {
        checkedClass = 'checked';
    }

    card.innerHTML = `
        <div class="task-checkbox ${checkedClass}" title="Toggle Completion Status"></div>
        <div class="task-info-content">
            <strong>${task.title}</strong>
            <div class="task-badge">${badgeText}</div>
        </div>
    `;
    return card;
}

function toggleStageTask(idStr) {
    if (stagedTaskIds.has(idStr)) {
        stagedTaskIds.delete(idStr);
    } else {
        stagedTaskIds.add(idStr);
    }
    updateTopActionBar();
    
    if (currentView === 'dashboard-view') renderDashboardView();
    if (currentView === 'todo-view') renderTodoListView();
}

function updateTopActionBar() {
    const cancelBtn = document.getElementById('cancel-changes-btn');
    const saveBtn = document.getElementById('save-changes-btn');
    const countDisplay = document.getElementById('staged-count-display');
    
    if (!cancelBtn || !saveBtn) return;
    
    if (stagedTaskIds.size > 0) {
        cancelBtn.disabled = false;
        saveBtn.disabled = false;
        countDisplay.style.display = 'flex';
        countDisplay.innerText = `${stagedTaskIds.size} task(s) changed`;
    } else {
        cancelBtn.disabled = true;
        saveBtn.disabled = true;
        countDisplay.style.display = 'none';
    }
}

function cancelCompletions() {
    stagedTaskIds.clear();
    updateTopActionBar();
    
    if (currentView === 'dashboard-view') renderDashboardView();
    if (currentView === 'todo-view') renderTodoListView();
}

async function confirmCompletions() {
    const idsToProcess = Array.from(stagedTaskIds);
    
    for (let id of idsToProcess) {
        const task = currentTasks.find(t => String(t.id) === String(id));
        if (task) {
            const isCompletingNow = task.status !== 'completed';
            const newStatus = isCompletingNow ? 'completed' : 'pending';
            const payload = { ...task, status: newStatus };
            
            await fetch(`/api/tasks/${id}`, { 
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (isCompletingNow && task.recurrence && task.recurrence !== 'none') {
                const nextDateStr = calculateNextDate(task.date, task.recurrence);
                
                const recurringPayload = {
                    title: task.title,
                    description: task.description,
                    type: task.type,
                    date: nextDateStr,
                    priority: task.priority,
                    recurrence: task.recurrence,
                    task_order: task.task_order || 0,
                    status: 'pending'
                };

                await fetch('/api/tasks', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(recurringPayload)
                });
            }
        }
    }
    
    stagedTaskIds.clear();
    updateTopActionBar();
    fetchTasks();
}

async function saveTask() {
    const title = document.getElementById('title').value;
    if (!title) return;

    const editId = document.getElementById('editTaskId').value;
    
    const yearVal = document.getElementById('date-year').value;
    const monthVal = document.getElementById('date-month').value;
    const dayVal = document.getElementById('date-day').value;
    const combinedDateString = `${yearVal}-${monthVal}-${dayVal}`;

    const payload = {
        title: title,
        description: document.getElementById('desc').value,
        type: document.getElementById('type').value,
        date: combinedDateString,
        priority: document.getElementById('priority').value,
        recurrence: document.getElementById('recurrence').value,
        task_order: document.getElementById('order').value || 0
    };

    if (editId) {
        const existingTask = currentTasks.find(t => String(t.id) === String(editId));
        payload.status = (existingTask && existingTask.status) ? existingTask.status : 'pending';
        
        await fetch(`/api/tasks/${editId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } else {
        payload.status = 'pending';
        await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    }

    closeModal();
    closeInfoModal();
    fetchTasks();
}

function renderDashboardView() {
    const list = document.getElementById('dashboard-tasks-list');
    list.innerHTML = '';
    document.getElementById('todo-count').innerText = currentTasks.length;

    if (currentTasks.length === 0) {
        list.innerHTML = '<p style="color: var(--text-muted); font-style: italic; padding: 10px;">No tasks on dashboard.</p>';
        return;
    }

    const grouped = {};
    currentTasks.forEach(task => {
        let key = groupMode === 'Date' ? getDateBucket(task.date) : (task.type ? task.type.charAt(0).toUpperCase() + task.type.slice(1) : "Uncategorized");
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(task);
    });

    const keysToRender = groupMode === 'Date' ? defaultDates.filter(d => grouped[d] && grouped[d].length > 0) : Object.keys(grouped);

    keysToRender.forEach(groupName => {
        const tasks = grouped[groupName] || [];
        const folderSection = document.createElement('div');
        folderSection.className = 'folder-section';

        const header = document.createElement('div');
        header.className = 'folder-header';
        header.innerHTML = `<span>${groupName} (${tasks.length})</span> <span class="arrow">▼</span>`;
        
        const folderContent = document.createElement('div');
        folderContent.className = 'folder-content';

        header.onclick = () => {
            folderContent.classList.toggle('collapsed');
            const arrow = header.querySelector('.arrow');
            arrow.innerText = folderContent.classList.contains('collapsed') ? '▶' : '▼';
        };

        tasks.forEach(task => folderContent.appendChild(createTaskCardNode(task)));

        folderSection.appendChild(header);
        folderSection.appendChild(folderContent);
        list.appendChild(folderSection);
    });
}

function renderTodoListView() {
    const list = document.getElementById('dedicated-tasks-list');
    list.innerHTML = '';

    const typeFilter = document.getElementById('filter-type').value;
    const prioFilter = document.getElementById('filter-prio').value;
    const sortOrder = document.getElementById('sort-order').value;

    let filteredTasks = currentTasks.filter(task => {
        const matchesType = (typeFilter === 'all') || (task.type === typeFilter);
        const matchesPrio = (prioFilter === 'all') || (String(task.priority) === String(prioFilter));
        return matchesType && matchesPrio;
    });

    filteredTasks.sort((a, b) => {
        if (sortOrder === 'date_asc') {
            const dateA = a.date ? new Date(a.date) : new Date(8640000000000000);
            const dateB = b.date ? new Date(b.date) : new Date(8640000000000000);
            return dateA - dateB;
        } else if (sortOrder === 'prio_desc') {
            return (b.priority || 0) - (a.priority || 0);
        } else if (sortOrder === 'order_asc') {
            return (a.task_order || 0) - (b.task_order || 0);
        }
    });

    if (filteredTasks.length === 0) {
        list.innerHTML = '<p style="color: var(--text-muted); font-style: italic; padding: 10px;">No tasks match these filters.</p>';
        return;
    }

    filteredTasks.forEach(task => {
        list.appendChild(createTaskCardNode(task));
    });
}

fetchTasks();