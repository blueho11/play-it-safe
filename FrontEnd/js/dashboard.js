document.addEventListener('DOMContentLoaded', async () => {
    // ===== 1. بيانات اليوزر =====
    const userName = localStorage.getItem('userName') || 'User';
    const userMajor = localStorage.getItem('userMajor') || 'Major';
    const userLevel = localStorage.getItem('userLevel') || 'Level';
    
    document.getElementById('display-username').textContent = userName;
    document.getElementById('display-major').textContent = userMajor;
    document.getElementById('display-level').textContent = userLevel;

    // ===== 2. العناصر =====
    const availableZone = document.getElementById('availableZone');
    const mySubjectsZone = document.getElementById('mySubjectsZone');
    const modal = document.getElementById('addMaterialModal');
    let draggedItem = null;

    // ===== 3. جلب المواد =====
    async function loadMaterials() {
        try {
            const res = await fetch('../../BackEnd/materials/get_materials.php');
            const data = await res.json();
            if (!data.success) return;
            renderAvailable(data.data.available);
            renderMySubjects(data.data.my_subjects);
        } catch (err) {
            console.error(err);
        }
    }

    // ===== 4. رسم المواد المتاحة (Available) =====
    function renderAvailable(materials) {
        availableZone.querySelectorAll('.subject-card').forEach(c => c.remove());
        materials.forEach(m => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.draggable = true;
            card.dataset.materialId = m.material_id;
            card.innerHTML = `
                <i class="fa-solid fa-grip-vertical drag-handle"></i>
                <i class="fa-solid fa-book subject-icon"></i>
                <span>${m.material_name} ${m.course_code ? `(${m.course_code})` : ''}</span>
            `;
            attachDragEvents(card);
            availableZone.appendChild(card);
        });
    }

    // ===== 5. رسم "موادي" (My Subjects) =====
    function renderMySubjects(materials) {
        mySubjectsZone.querySelectorAll('.subject-card, .empty-state').forEach(c => c.remove());
        if (materials.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i><p>Drop Subjects here to add them</p>`;
            mySubjectsZone.appendChild(empty);
            return;
        }
        materials.forEach(m => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.draggable = true;
            card.dataset.materialId = m.material_id;
            card.innerHTML = `
                <i class="fa-solid fa-grip-vertical drag-handle"></i>
                <i class="fa-solid fa-book-open subject-icon"></i>
                <span>${m.material_name} ${m.course_code ? `(${m.course_code})` : ''}</span>
            `;
            attachDragEvents(card);
            card.addEventListener('click', () => {
                localStorage.setItem('selectedSubject', m.material_name);
                localStorage.setItem('selectedMaterialId', m.material_id);
                window.location.href = 'quiz.html';
            });
            mySubjectsZone.appendChild(card);
        });
    }

    // ===== 6. السحب والإفلات =====
    function attachDragEvents(card) {
        card.addEventListener('dragstart', function() { 
            draggedItem = this; 
            setTimeout(() => this.classList.add('dragging'), 0); 
        });
        card.addEventListener('dragend', function() { 
            this.classList.remove('dragging'); 
            draggedItem = null; 
        });
    }

    mySubjectsZone.addEventListener('dragover', (e) => { e.preventDefault(); mySubjectsZone.classList.add('drag-over'); });
    mySubjectsZone.addEventListener('dragleave', () => mySubjectsZone.classList.remove('drag-over'));
    mySubjectsZone.addEventListener('drop', async (e) => {
        e.preventDefault(); mySubjectsZone.classList.remove('drag-over');
        if (!draggedItem) return;
        const materialId = draggedItem.dataset.materialId;
        if (!materialId) return;
        await fetch('../../BackEnd/materials/add_user_material.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ material_id: parseInt(materialId) })
        });
        loadMaterials();
    });

    availableZone.addEventListener('dragover', (e) => { e.preventDefault(); availableZone.classList.add('drag-over'); });
    availableZone.addEventListener('dragleave', () => availableZone.classList.remove('drag-over'));
    availableZone.addEventListener('drop', async (e) => {
        e.preventDefault(); availableZone.classList.remove('drag-over');
        if (!draggedItem) return;
        const materialId = draggedItem.dataset.materialId;
        if (!materialId || availableZone.contains(draggedItem)) return; 
        await fetch('../../BackEnd/materials/remove_user_material.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ material_id: parseInt(materialId) })
        });
        loadMaterials();
    });

    // ==========================================
    // 7. الـ Modal (إضافة مادة)
    // ==========================================
    const modalLevelDropdown = document.getElementById('modalLevelDropdown');
    const modalMaterialBox = document.getElementById('modalMaterialBox');
    const modalMaterialDropdown = document.getElementById('modalMaterialDropdown');

    // دالة مساعدة لفتح/قفل الـ Dropdown
    function setupDropdown(dropdownElement) {
        dropdownElement.addEventListener('click', function(e) {
            // لو داس على الـ input مش هيقفل
            if(e.target.tagName !== 'LI' && e.target.tagName !== 'INPUT') {
                dropdownElement.classList.toggle('open');
            }
        });
    }

    setupDropdown(modalLevelDropdown);
    setupDropdown(modalMaterialDropdown);

    // قفل أي dropdown لما تدوس في أي حتة تانية
    document.addEventListener('click', function(e) {
        if (!modalLevelDropdown.contains(e.target)) modalLevelDropdown.classList.remove('open');
        if (!modalMaterialDropdown.contains(e.target)) modalMaterialDropdown.classList.remove('open');
    });

    // فتح المودال
    document.getElementById('addMaterialBtn').addEventListener('click', () => {
        modal.classList.add('active');
        modalLevelDropdown.querySelector('.selected-text').textContent = 'Select Level';
        modalLevelDropdown.querySelector('.selected-text').classList.remove('has-value');
        modalLevelDropdown.removeAttribute('data-value');
        modalMaterialBox.style.display = 'none';
    });

    // قفل المودال
    document.getElementById('cancelAddMaterial').addEventListener('click', () => {
        modal.classList.remove('active');
    });

    // اختيار الـ Level
    modalLevelDropdown.querySelectorAll('.dropdown-options li').forEach(opt => {
        opt.addEventListener('click', async (e) => {
            e.stopPropagation();
            const levelId = opt.getAttribute('data-id');
            
            modalLevelDropdown.querySelector('.selected-text').textContent = opt.textContent;
            modalLevelDropdown.querySelector('.selected-text').classList.add('has-value');
            modalLevelDropdown.setAttribute('data-value', levelId);
            modalLevelDropdown.classList.remove('open');

            modalMaterialBox.style.display = 'block';
            const materialList = modalMaterialDropdown.querySelector('.dropdown-options');
            const materialText = modalMaterialDropdown.querySelector('.selected-text');
            
            materialText.textContent = 'Loading...';
            materialList.innerHTML = '';

            const userMajorId = localStorage.getItem('userMajorId') || 1; 
            
            try {
                const res = await fetch(`../../BackEnd/admin/get_materials_for_admin.php?major_id=${userMajorId}&level_id=${levelId}`);
                const data = await res.json();

                if (data.success && data.data.materials.length > 0) {
                    materialText.textContent = 'Select Material';
                    data.data.materials.forEach(m => {
                        const li = document.createElement('li');
                        li.textContent = `${m.material_name} ${m.course_code ? `(${m.course_code})` : ''}`;
                        li.setAttribute('data-id', m.material_id);
                        materialList.appendChild(li);

                        li.addEventListener('click', (ev) => {
                            ev.stopPropagation();
                            materialText.textContent = li.textContent;
                            materialText.classList.add('has-value');
                            modalMaterialDropdown.setAttribute('data-value', m.material_id);
                            modalMaterialDropdown.classList.remove('open');
                        });
                    });
                } else {
                    materialText.textContent = 'No materials found';
                }
            } catch (err) {
                console.error(err);
                materialText.textContent = 'Error';
            }
        });
    });

    // زرار الإضافة النهائي
    document.getElementById('confirmAddMaterial').addEventListener('click', async () => {
        const materialId = modalMaterialDropdown.getAttribute('data-value');
        if (!materialId) return alert('Please select a material first.');

        const res = await fetch('../../BackEnd/materials/add_user_material.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ material_id: parseInt(materialId) })
        });
        const data = await res.json();

        if (data.success) {
            modal.classList.remove('active');
            loadMaterials(); 
        } else {
            alert(data.message);
        }
    });

    loadMaterials();
});