const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const getComplaints = async () => {
    const response = await fetch(`${API_BASE_URL}/complaints`);
    return response.json();
};

export const createComplaint = async (data) => {
    const response = await fetch(`${API_BASE_URL}/complaints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return response.json();
};

export const resolveComplaint = async (id) => {
    const response = await fetch(`${API_BASE_URL}/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' }),
    });
    return response.json();
};

export const getSchemes = async () => {
    const response = await fetch(`${API_BASE_URL}/schemes`);
    return response.json();
};

export const createScheme = async (data) => {
    const response = await fetch(`${API_BASE_URL}/schemes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return response.json();
};

export const deleteScheme = async (id) => {
    await fetch(`${API_BASE_URL}/schemes/${id}`, { method: 'DELETE' });
};

export const sendSMS = async (data) => {
    const response = await fetch(`${API_BASE_URL}/send-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return response.json();
};

export const workerLogin = async (phoneNumber) => {
    const response = await fetch(`${API_BASE_URL}/auth/worker`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
    });
    return response.json();
};

export const adminLogin = async (adminId, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId, password }),
    });
    if (!response.ok) throw new Error('Invalid credentials');
    return response.json();
};

export const updateProfile = async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/auth/user/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return response.json();
};
