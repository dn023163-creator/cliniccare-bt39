const STORAGE_KEY = 'cliniccare_appointments';

function getAppointments() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveAppointments(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function getTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function generateBookingCode(dateStr) {
    const random4Digits = Math.floor(1000 + Math.random() * 9000);
    const [year, month, day] = dateStr.split('-');
    return `CC-${random4Digits}-${day}${month}${year}`;
}

function formatDisplayDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
}

document.addEventListener('DOMContentLoaded', () => {
    const examDateInput = document.getElementById('exam-date');
    examDateInput.setAttribute('min', getTodayString());

    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.portal-section');

    function switchTab(targetId) {
        navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.target === targetId));
        sections.forEach(sec => sec.classList.toggle('active', sec.id === targetId));
        if (targetId === 'admin-portal') renderAppointments();
    }

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.target));
    });

    const bookingForm = document.getElementById('booking-form');
    const modal = document.getElementById('success-modal');
    const modalCodeEl = document.getElementById('modal-booking-code');

    function setError(inputId, errId, message) {
        const input = document.getElementById(inputId);
        const err = document.getElementById(errId);
        if (message) {
            input.classList.add('invalid');
            err.textContent = message;
            return false;
        }
        input.classList.remove('invalid');
        err.textContent = '';
        return true;
    }

    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('patient-name').value.trim();
        const phone = document.getElementById('patient-phone').value.trim();
        const email = document.getElementById('patient-email').value.trim();
        const department = document.getElementById('department').value;
        const examDate = document.getElementById('exam-date').value;
        const timeSlot = document.getElementById('time-slot').value;
        const symptoms = document.getElementById('symptoms').value.trim();

        const vnPhoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        let isValid = true;
        if (!name) isValid = setError('patient-name', 'err-name', 'Vui lòng nhập họ tên bệnh nhân.') && isValid;
        else setError('patient-name', 'err-name', '');

        if (!phone) isValid = setError('patient-phone', 'err-phone', 'Vui lòng nhập số điện thoại.') && isValid;
        else if (!vnPhoneRegex.test(phone)) isValid = setError('patient-phone', 'err-phone', 'SĐT phải gồm 10 chữ số hợp lệ tại Việt Nam (bắt đầu bằng 0).') && isValid;
        else setError('patient-phone', 'err-phone', '');

        if (!email) isValid = setError('patient-email', 'err-email', 'Vui lòng nhập địa chỉ email.') && isValid;
        else if (!emailRegex.test(email)) isValid = setError('patient-email', 'err-email', 'Email không đúng định dạng.') && isValid;
        else setError('patient-email', 'err-email', '');

        if (!department) isValid = setError('department', 'err-dept', 'Vui lòng chọn khoa khám.') && isValid;
        else setError('department', 'err-dept', '');

        if (!examDate) isValid = setError('exam-date', 'err-date', 'Vui lòng chọn ngày khám.') && isValid;
        else if (examDate < getTodayString()) isValid = setError('exam-date', 'err-date', 'Không được chọn ngày trong quá khứ.') && isValid;
        else setError('exam-date', 'err-date', '');

        if (!timeSlot) isValid = setError('time-slot', 'err-time', 'Vui lòng chọn khung giờ khám.') && isValid;
        else setError('time-slot', 'err-time', '');

        if (!symptoms) isValid = setError('symptoms', 'err-symptoms', 'Vui lòng nhập triệu chứng bệnh.') && isValid;
        else setError('symptoms', 'err-symptoms', '');

        if (!isValid) return;

        const bookingCode = generateBookingCode(examDate);
        const appointments = getAppointments();
        appointments.unshift({
            id: bookingCode,
            name,
            phone,
            email,
            department,
            examDate,
            timeSlot,
            symptoms,
            status: 'Chờ xác nhận',
            createdAt: Date.now()
        });
        saveAppointments(appointments);

        modalCodeEl.textContent = bookingCode;
        modal.classList.remove('hidden');
        bookingForm.reset();
    });

    document.getElementById('btn-close-modal').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('btn-view-list').addEventListener('click', () => {
        modal.classList.add('hidden');
        switchTab('admin-portal');
    });

    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    searchInput.addEventListener('input', renderAppointments);
    sortSelect.addEventListener('change', renderAppointments);

    function renderAppointments() {
        const tbody = document.getElementById('appointment-tbody');
        const emptyState = document.getElementById('empty-state');
        const totalCount = document.getElementById('total-count');

        let list = getAppointments();
        totalCount.textContent = list.length;

        const keyword = searchInput.value.trim().toLowerCase();
        if (keyword) {
            list = list.filter(item => item.id.toLowerCase().includes(keyword) || item.phone.includes(keyword));
        }

        if (sortSelect.value === 'asc') list.sort((a, b) => a.examDate.localeCompare(b.examDate));
        else if (sortSelect.value === 'desc') list.sort((a, b) => b.examDate.localeCompare(a.examDate));

        tbody.innerHTML = '';
        if (list.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }
        emptyState.classList.add('hidden');

        list.forEach(item => {
            const tr = document.createElement('tr');
            let statusClass = 'status-pending';
            if (item.status === 'Đã xác nhận') statusClass = 'status-confirmed';
            if (item.status === 'Đã hủy') statusClass = 'status-cancelled';

            const isPending = item.status === 'Chờ xác nhận';
            tr.innerHTML = `
                <td><span class="code-tag">${item.id}</span></td>
                <td><strong>${item.name}</strong><br><small style="color:#64748b">${item.symptoms}</small></td>
                <td>${item.phone}</td>
                <td>${item.department}</td>
                <td>${formatDisplayDate(item.examDate)}<br><small>${item.timeSlot}</small></td>
                <td><span class="status-badge ${statusClass}">${item.status}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="btn-sm btn-confirm" data-id="${item.id}" data-status="Đã xác nhận" ${!isPending ? 'disabled' : ''}>Xác nhận</button>
                        <button class="btn-sm btn-cancel" data-id="${item.id}" data-status="Đã hủy" ${!isPending ? 'disabled' : ''}>Hủy</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.action-btns button').forEach(btn => {
            btn.addEventListener('click', () => {
                const listUpdated = getAppointments();
                const idx = listUpdated.findIndex(x => x.id === btn.dataset.id);
                if (idx !== -1) {
                    listUpdated[idx].status = btn.dataset.status;
                    saveAppointments(listUpdated);
                    renderAppointments();
                }
            });
        });
    }
});
